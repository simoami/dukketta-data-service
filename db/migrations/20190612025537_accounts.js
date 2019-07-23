import { initBasicModelTable, initAuditModelTable, initPublicModelTable } from '../lib/helpers'
import TABLES from '../lib/tables'

exports.up = async (knex, Promise) => {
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
  await knex.schema.createTable(TABLES.ACCOUNTS, table => {
    initPublicModelTable(table, knex)
    table.string('name').unique()
    table.string('subdomain').unique()
    table.string('logoUrl')
    table.dateTime('current_period_ends')
    table.string('stripe_subscription_id')
    table.string('stripe_customer_id')
    table.string('api_key')
    table.boolean('active').defaultsTo(false)
    table.decimal('price', 8, 2).defaultsTo(0)
    table.integer('max_projects').defaultsTo(0)
    table.integer('max_users').defaultsTo(0)
    table.integer('max_forecast_years').defaultsTo(0)
    table.json('features').defaultsTo([])
    table
      .uuid('plan_id')
      .unsigned()
      .references('id')
      .inTable(TABLES.PLANS)
  })
  await knex.schema.createTable(TABLES.MEMBERSHIPS, table => {
    initBasicModelTable(table, knex)
    table.string('account_email')
    table.string('account_phone')
    // table.string('account_fax')
    table.string('activation_key')
    table.dateTime('deleted_at')
    table.boolean('grant_role_on_new_projects').defaultsTo(false)
    // table.enu('access', ['READ_ONLY', 'READ_WRITE', 'ADMIN', 'OWNER'])
    table
      .uuid('account_id')
      .references('id')
      .inTable(TABLES.ACCOUNTS)
    table
      .uuid('user_id')
      .references('id')
      .inTable(TABLES.USERS)
    table
      .integer('role_id')
      .unsigned()
      .references('id')
      .inTable(TABLES.ROLES)
  })
  await knex.schema.table(TABLES.ROLES, table => {
    table
      .uuid('account_id')
      .references('id')
      .inTable(TABLES.ACCOUNTS)
  })
  await knex.schema.table(TABLES.PROJECTS, table => {
    table
      .uuid('account_id')
      .references('id')
      .inTable(TABLES.ACCOUNTS)
      .onDelete('CASCADE')
  })
  await knex.schema.table(TABLES.PROJECT_TEMPLATES, table => {
    table
      .uuid('account_id')
      .references('id')
      .inTable(TABLES.ACCOUNTS)
      .onDelete('CASCADE')
  })
  await knex.schema.table(TABLES.ENTITIES, table => {
    table
      .uuid('account_id')
      .references('id')
      .inTable(TABLES.ACCOUNTS)
      .onDelete('CASCADE')
  })
  await knex.schema.table(TABLES.GROUPS, table => {
    table
      .uuid('account_id')
      .references('id')
      .inTable(TABLES.ACCOUNTS)
      .onDelete('CASCADE')
  })
  await knex.schema.table(TABLES.FLOWS, table => {
    table
      .uuid('account_id')
      .references('id')
      .inTable(TABLES.ACCOUNTS)
      .onDelete('CASCADE')
  })
  await knex.schema.createTable(TABLES.PROJECT_MEMBERSHIPS, table => {
    initBasicModelTable(table, knex)
    table
      .uuid('project_id')
      .references('id')
      .inTable(TABLES.PROJECTS)
      .onDelete('CASCADE')
    table
      .integer('membership_id')
      .unsigned()
      .references('id')
      .inTable(TABLES.MEMBERSHIPS)
      .onDelete('CASCADE')
    table.unique(['project_id', 'membership_id'])
  })
  await knex.schema.createTable(TABLES.PROJECT_MEMBERSHIP_TO_ROLE, table => {
    table
      .integer('project_membership_id')
      .unsigned()
      .references('id')
      .inTable(TABLES.PROJECT_MEMBERSHIPS)
      .onDelete('CASCADE')
    table
      .integer('role_id')
      .unsigned()
      .references('id')
      .inTable(TABLES.ROLES)
      .onDelete('CASCADE')
    table.unique(['project_membership_id'])
  })
}

exports.down = async knex => {
  await knex.schema.table(TABLES.FLOWS, table => table.dropColumn('account_id'))
  await knex.schema.table(TABLES.GROUPS, table => table.dropColumn('account_id'))
  await knex.schema.table(TABLES.ENTITIES, table => table.dropColumn('account_id'))
  await knex.schema.table(TABLES.PROJECT_TEMPLATES, table => table.dropColumn('account_id'))
  await knex.schema.table(TABLES.PROJECTS, table => table.dropColumn('account_id'))
  await knex.schema.table(TABLES.ROLES, table => table.dropColumn('account_id'))
  // await knex.schema.dropTableIfExists(TABLES.PROJECT_TO_MEMBERSHIP_ROLES)
  await knex.schema.dropTableIfExists(TABLES.PROJECT_MEMBERSHIP_TO_ROLE)
  await knex.schema.dropTableIfExists(TABLES.PROJECT_MEMBERSHIPS)
  await knex.schema.dropTableIfExists(TABLES.MEMBERSHIPS)
  await knex.schema.dropTableIfExists(TABLES.ACCOUNTS)
  await knex.schema.dropTableIfExists(TABLES.PLANS)
}
