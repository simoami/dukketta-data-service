import { initBasicModelTable, initAuditModelTable, removeForeign } from '../lib/helpers'
import TABLES from '../lib/tables'

exports.up = async function(knex) {
  await removeForeign(knex, TABLES.MEMBERSHIPS, 'userId')
  await removeForeign(knex, TABLES.MEMBERSHIPS, 'roleId')
  await removeForeign(knex, TABLES.MEMBERSHIPS, 'accountId')

  await knex.schema.alterTable(TABLES.MEMBERSHIPS, table => {
    table.dropColumn('activationKey')
    table.dropColumn('accountEmail')
    table.dropColumn('accountPhone')
    table
      .uuid('accountId')
      .references('id')
      .inTable(TABLES.ACCOUNTS)
      .onDelete('CASCADE')
      .alter()
    table
      .uuid('userId')
      .references('id')
      .inTable(TABLES.USERS)
      .onDelete('CASCADE')
      .alter()
    table
      .integer('roleId')
      .unsigned()
      .references('id')
      .inTable(TABLES.ROLES)
      .onDelete('SET NULL')
      .alter()
    table
      .boolean('accepted')
      .notNullable()
      .defaultsTo(false)
  })
  await knex.schema.alterTable(TABLES.ACCOUNTS, table => {
    table.dropUnique('name')
    table.string('ipRestrictions')
    table
      .boolean('forceTwoFactor')
      .notNullable()
      .defaultsTo(false)
    table
      .boolean('autoJoinDomain')
      .notNullable()
      .defaultsTo(false)
    table
      .boolean('onlyAllowDomain')
      .notNullable()
      .defaultsTo(false)
  })
  await knex.raw(`ALTER TABLE ${TABLES.USERS} DROP CONSTRAINT IF EXISTS users_language_check;`)
  await knex.schema.createTable(TABLES.API_KEYS, table => {
    initBasicModelTable(table, knex)
    table.string('name', 255)
    table.string('description')
    table.string('jwtApiKey').notNullable()
    table
      .uuid('organizationId')
      .references('id')
      .inTable(TABLES.ACCOUNTS)
      .onDelete('CASCADE')
      .index()
    table.string('ipRestrictions')
    table.string('referrerRestrictions')
    table.string('scopes')
  })
  await knex.schema.createTable(TABLES.APPROVED_LOCATIONS, table => {
    initBasicModelTable(table, knex, true)
    table
      .uuid('userId')
      .references('id')
      .inTable(TABLES.USERS)
      .onDelete('CASCADE')
      .index()
    table.string('subnet', 255)
  })
  await knex.schema.createTable(TABLES.DOMAINS, table => {
    initBasicModelTable(table, knex, true)
    table
      .uuid('organizationId')
      .references('id')
      .inTable(TABLES.ACCOUNTS)
      .onDelete('CASCADE')
      .index()
    table.string('domain', 255).notNullable()
    table.string('verificationCode', 255)
    table
      .boolean('isVerified')
      .defaultTo(false)
      .notNullable()
  })
  await knex.schema.createTable(TABLES.BACKUP_CODES, table => {
    table
      .integer('code')
      .unsigned()
      .primary()
    table
      .uuid('userId')
      .references('id')
      .inTable(TABLES.USERS)
      .onDelete('CASCADE')
      .index()
    table.boolean('used').defaultTo(false)
    initAuditModelTable(table, knex, true)
  })
  await knex.schema.createTable(TABLES.EMAILS, table => {
    initBasicModelTable(table, knex)
    table.string('email').notNullable()
    table.boolean('isVerified').defaultTo(false)
    table
      .uuid('userId')
      .references('id')
      .inTable(TABLES.USERS)
      .onDelete('CASCADE')
      .index()
  })

  const users = await knex(TABLES.USERS)
    .join(TABLES.IDENTITIES, `${TABLES.IDENTITIES}.userId`, '=', `${TABLES.USERS}.id`)
    .select(`${TABLES.USERS}.id`, 'firstName', 'lastName', 'username', 'password', 'email', 'emailVerified', 'lastLogin')

  const organizations = await knex(TABLES.ACCOUNTS).select(`id`, 'subdomain')

  await knex.transaction(async trx => {
    // set accepted to true for all existing users
    await knex(TABLES.MEMBERSHIPS)
      .update({
        accepted: true,
      })
      .transacting(trx)

    // Update username and primary email as the last inserted id
    await trx.schema.table(TABLES.USERS, table => {
      table.string('name')
      table.string('username').unique()
      table.string('password') // .notNullable()
      table.boolean('twoFactorEnabled').defaultsTo(false)
      table.string('twoFactorSecret')
      table.string('profilePicture')
      table.string('countryCode').defaultsTo('us')
      table
        .string('timezone')
        .notNullable()
        .defaultsTo('America/New_York')
      table
        .integer('notificationEmails')
        .unsigned()
        .notNullable()
        .defaultsTo(1)
      table
        .integer('primaryEmail')
        .unsigned()
        .references('id')
        .inTable(TABLES.EMAILS)
        .onDelete('CASCADE')
      table.timestamp('lastLogin')
      table.timestamp('lockoutSince')
      table.integer('accessFailedCount').defaultsTo(0)
      table.string('language').alter()
    })
    await knex(TABLES.USERS).update({ language: 'en-us' })
    users.map(async user => {
      // copy the email and email_verified attributes to new records in the emails table
      const result = await knex(TABLES.EMAILS)
        .insert(
          {
            email: user.email,
            isVerified: user.emailVerified,
            userId: user.id,
          },
          ['id'],
        )
        .transacting(trx)
      const emailId = result[0].id
      // Update username and primary email as the last inserted id
      const name = []
      if (user.firstName) name.push(user.firstName)
      if (user.lastName) name.push(user.lastName)
      await knex(TABLES.USERS)
        .update({
          name: name.join(' '),
          username: user.username,
          password: user.password,
          primaryEmail: emailId,
          lastLogin: user.lastLogin,
        })
        .where('id', user.id)
        .transacting(trx)
    })
    organizations.map(async org => {
      let domain = `${org.subdomain}.com`
      if (domain === 'northwind.example') {
        domain = 'northwind.example'
      }
      await knex(TABLES.DOMAINS)
        .insert({
          domain,
          isVerified: true,
          organizationId: org.id,
        })
        .transacting(trx)
    })

    await knex(TABLES.IDENTITIES).truncate()

    await trx.schema.table(TABLES.USERS, table => {
      table.dropColumn('firstName')
      table.dropColumn('lastName')
    })

    await trx.schema.table(TABLES.IDENTITIES, table => {
      table.dropColumn('username')
      table.dropColumn('password')
      table.dropColumn('email')
      table.dropColumn('email_verified')
      table.dropColumn('phone_verified')
      table.dropColumn('verification_token')
      table.dropColumn('last_login')
      table.dropColumn('lockout_since')
      table.dropColumn('access_failed_count')
      table.string('type').notNullable()
      table.string('identityId').notNullable()
      table.string('loginName').notNullable()
    })
  })
}

exports.down = async function(knex) {
  await knex.schema.alterTable(TABLES.MEMBERSHIPS, table => {
    table.string('activationKey') // defaults back to 255
    table.string('accountEmail')
    table.string('accountPhone')
    table.dropColumn('accepted')
  })

  await knex.schema.alterTable(TABLES.ACCOUNTS, table => {
    table.unique('name')
    table.dropColumn('ipRestrictions')
    table.dropColumn('forceTwoFactor')
    table.dropColumn('autoJoinDomain')
    table.dropColumn('onlyAllowDomain')
  })

  await knex.transaction(async trx => {
    await knex.schema.table(TABLES.IDENTITIES, table => {
      table.string('username', 128).unique()
      table.string('password') // .notNullable()
      table.string('email') //.notNullable().unique()
      table.boolean('email_verified').defaultTo(false)
      table.dropColumn('type')
      table.dropColumn('identityId')
      table.dropColumn('loginName')
    })

    await knex.schema.alterTable(TABLES.USERS, table => {
      table.string('firstName')
      table.string('lastName')
    })

    // Move email records back to old tables
    const users = await knex(TABLES.USERS)
      .join(TABLES.EMAILS, function() {
        this.on(`${TABLES.EMAILS}.userId`, '=', `${TABLES.USERS}.id`).on(`${TABLES.EMAILS}.id`, '=', `${TABLES.USERS}.primaryEmail`)
      })
      .select(`${TABLES.USERS}.id`, 'name', 'username', 'password', 'email', 'isVerified')

    users.map(async user => {
      const [firstName, lastName] = user.name.split(' ')
      if (!user.name) throw new Error("User name empty! Shouldn't be")
      await knex(TABLES.USERS)
        .update({
          firstName,
          lastName,
        })
        .where('id', user.id)
        .transacting(trx)
      // copy the email, email_verified and username attributes back to identities table
      await knex(TABLES.IDENTITIES)
        .insert({
          userId: user.id,
          email: user.email,
          emailVerified: user.isVerified,
          username: user.username,
          password: user.password,
        })
        .transacting(trx)
    })

    await knex.schema.table(TABLES.USERS, table => {
      table.dropColumn('name')
      table.dropColumn('username')
      table.dropColumn('password')
      table.dropColumn('twoFactorEnabled')
      table.dropColumn('twoFactorSecret')
      table.dropColumn('profilePicture')
      table.dropColumn('countryCode')
      table.dropColumn('timezone')
      table.dropColumn('notificationEmails')
      table.dropColumn('primaryEmail')
      table.dropColumn('lastLogin')
      table.dropColumn('lockoutSince')
      table.dropColumn('accessFailedCount')
    })

    await knex.schema.alterTable(TABLES.IDENTITIES, table => {
      table.boolean('phone_verified').defaultTo(false)
      table.string('verification_token')
      // table.string('recovery_token');
      table.timestamp('last_login', { useTz: false })
      table.timestamp('lockout_since', { useTz: false })
      table.integer('access_failed_count').defaultsTo(0)
    })

    await knex.schema.dropTableIfExists(TABLES.EMAILS)
    await knex.schema.dropTableIfExists(TABLES.API_KEYS)
    await knex.schema.dropTableIfExists(TABLES.APPROVED_LOCATIONS)
    await knex.schema.dropTableIfExists(TABLES.DOMAINS)
    await knex.schema.dropTableIfExists(TABLES.BACKUP_CODES)
  })
}
