import { initBasicModelTable, initAuditModelTable, initPublicModelTable } from '../lib/helpers'
import TABLES from '../lib/tables'

exports.up = async knex => {
  await knex.schema.createTable(TABLES.PLANS, table => {
    initPublicModelTable(table, knex)
    table.string('name').unique()
    table.integer('duration')
    table.decimal('price', 8, 2)
    table.integer('max_projects')
    table.integer('max_users')
    table.integer('max_forecast_years')
    table.json('features')
  })
  await knex.schema.createTable(TABLES.ORGANIZATIONS, table => {
    initPublicModelTable(table, knex)
    table.string('name').unique()
    table.string('subdomain').unique()
    table.string('logoUrl')
    table.dateTime('currentPeriodEnds')
    table.string('stripeSubscriptionId')
    table.string('stripeCustomerId')
    table.string('apiKey')
    table.boolean('active').defaultsTo(false)
    table.decimal('price', 8, 2).defaultsTo(0)
    table.integer('maxProjects').defaultsTo(0)
    table.integer('maxUsers').defaultsTo(0)
    table.integer('maxForecastYears').defaultsTo(0)
    table.json('features').defaultsTo([])
    table
      .uuid('planId')
      .unsigned()
      .references('id')
      .inTable(TABLES.PLANS)
  })
  await knex.schema.createTable(TABLES.MEMBERSHIPS, table => {
    initBasicModelTable(table, knex)
    table.string('accountEmail')
    table.string('accountPhone')
    // table.string('account_fax')
    table.string('activationKey')
    table.dateTime('deletedAt')
    table.boolean('grantRoleOnNewProjects').defaultsTo(false)
    // table.enu('access', ['READ_ONLY', 'READ_WRITE', 'ADMIN', 'OWNER'])
    table
      .uuid('accountId')
      .references('id')
      .inTable(TABLES.ORGANIZATIONS)
    table
      .uuid('userId')
      .references('id')
      .inTable(TABLES.USERS)
    table
      .integer('roleId')
      .unsigned()
      .references('id')
      .inTable(TABLES.ROLES)
  })
  await knex.schema.table(TABLES.ROLES, table => {
    table
      .uuid('accountId')
      .references('id')
      .inTable(TABLES.ORGANIZATIONS)
  })
  await knex.schema.table(TABLES.PROJECTS, table => {
    table
      .uuid('accountId')
      .references('id')
      .inTable(TABLES.ORGANIZATIONS)
      .onDelete('CASCADE')
  })
  await knex.schema.table(TABLES.PROJECT_TEMPLATES, table => {
    table
      .uuid('accountId')
      .references('id')
      .inTable(TABLES.ORGANIZATIONS)
      .onDelete('CASCADE')
  })
  await knex.schema.table(TABLES.ENTITIES, table => {
    table
      .uuid('accountId')
      .references('id')
      .inTable(TABLES.ORGANIZATIONS)
      .onDelete('CASCADE')
  })
  await knex.schema.table(TABLES.GROUPS, table => {
    table
      .uuid('accountId')
      .references('id')
      .inTable(TABLES.ORGANIZATIONS)
      .onDelete('CASCADE')
  })
  await knex.schema.table(TABLES.FLOWS, table => {
    table
      .uuid('accountId')
      .references('id')
      .inTable(TABLES.ORGANIZATIONS)
      .onDelete('CASCADE')
  })
  await knex.schema.createTable(TABLES.PROJECT_MEMBERSHIPS, table => {
    initBasicModelTable(table, knex)
    table
      .uuid('projectId')
      .references('id')
      .inTable(TABLES.PROJECTS)
      .onDelete('CASCADE')
    table
      .integer('membershipId')
      .unsigned()
      .references('id')
      .inTable(TABLES.MEMBERSHIPS)
      .onDelete('CASCADE')
    table.unique(['projectId', 'membershipId'])
  })
  await knex.schema.createTable(TABLES.PROJECT_MEMBERSHIP_TO_ROLE, table => {
    table
      .integer('projectMembershipId')
      .unsigned()
      .references('id')
      .inTable(TABLES.PROJECT_MEMBERSHIPS)
      .onDelete('CASCADE')
    table
      .integer('roleId')
      .unsigned()
      .references('id')
      .inTable(TABLES.ROLES)
      .onDelete('CASCADE')
    table.unique(['projectMembershipId'])
  })
}

exports.down = async knex => {
  await knex.schema.table(TABLES.FLOWS, table => table.dropColumn('accountId'))
  await knex.schema.table(TABLES.GROUPS, table => table.dropColumn('accountId'))
  await knex.schema.table(TABLES.ENTITIES, table => table.dropColumn('accountId'))
  await knex.schema.table(TABLES.PROJECT_TEMPLATES, table => table.dropColumn('accountId'))
  await knex.schema.table(TABLES.PROJECTS, table => table.dropColumn('accountId'))
  await knex.schema.table(TABLES.ROLES, table => table.dropColumn('accountId'))
  // await knex.schema.dropTableIfExists(TABLES.PROJECT_TO_MEMBERSHIP_ROLES)
  await knex.schema.dropTableIfExists(TABLES.PROJECT_MEMBERSHIP_TO_ROLE)
  await knex.schema.dropTableIfExists(TABLES.PROJECT_MEMBERSHIPS)
  await knex.schema.dropTableIfExists(TABLES.MEMBERSHIPS)
  await knex.schema.dropTableIfExists(TABLES.ORGANIZATIONS)
  await knex.schema.dropTableIfExists(TABLES.PLANS)
}
