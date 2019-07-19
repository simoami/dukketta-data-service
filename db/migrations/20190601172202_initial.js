import { initPublicModelTable, initBasicModelTable } from '../lib/helpers'
import TABLES from '../lib/tables'

exports.up = function(knex) {
  return knex.schema
    .createTable(TABLES.USERS, table => {
      initPublicModelTable(table, knex)
      // table.string('username', 64).unique()
      // table.string('email', 128).notNullable()
      // table.unique('email')
      // table.boolean('email_verified').defaultTo(false)
      table.string('first_name').notNullable()
      table.string('last_name').notNullable()
      // table.string('password').notNullable()
      table.string('phone')
      table.boolean('active').defaultsTo(true)
      table.string('title')
      table.enu('language', ['en', 'fr'])
      // table.string('recovery_token');
      table.dateTime('deleted_at')
    })
    .createTable(TABLES.IDENTITIES, table => {
      initBasicModelTable(table, knex)
      table.string('username', 128).unique()
      table
        .string('email', 128)
        .notNullable()
        .unique()
      table.boolean('email_verified').defaultTo(false)
      table.string('password').notNullable()
      table.boolean('phone_verified').defaultTo(false)
      table.string('verification_token')
      // table.string('recovery_token');
      table.timestamp('last_login', { useTz: false })
      table.timestamp('lockout_end', { useTz: false })
      table.boolean('lockout_enabled').defaultsTo(false)
      table.boolean('access_failed_count').defaultsTo(0)
      table
        .uuid('user_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.USERS)
        .onDelete('SET NULL')
        .index()
        .unique()
    })
    .createTable(TABLES.PROJECTS, table => {
      initPublicModelTable(table, knex)
      table.string('name').notNullable()
      table.string('description')
      table.string('start_period', 10).notNullable()
      table
        .enu('currency', ['usd', 'eur'])
        .defaultTo('usd')
        .notNullable()
      table.integer('forecast_years').defaultTo(1)
      table.integer('fiscal_start_month').defaultTo(1)
      table.boolean('public').defaultTo(false)
      table.string('template_id')
      table.dateTime('deleted_at')
      table
        .uuid('user_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.USERS)
        .onDelete('SET NULL')
        .index()
    })
    .createTable(TABLES.ENTITIES, table => {
      initPublicModelTable(table, knex)
      table
        .uuid('project_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.PROJECTS)
        .onDelete('CASCADE')
        .index()
      table.string('name').notNullable()
      table.string('description')
      table
        .uuid('user_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.USERS)
        .onDelete('SET NULL')
        .index()
    })
    .createTable(TABLES.GROUPS, table => {
      initPublicModelTable(table, knex)
      table
        .uuid('project_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.PROJECTS)
        .onDelete('CASCADE')
        .index()
      table
        .uuid('entity_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.ENTITIES)
        .onDelete('CASCADE')
        .index()
      table.string('name').notNullable()
      table.string('description')
      table
        .uuid('user_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.USERS)
        .onDelete('SET NULL')
        .index()
    })
    .createTable(TABLES.FLOWS, table => {
      initPublicModelTable(table, knex)
      table
        .uuid('project_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.PROJECTS)
        .onDelete('CASCADE')
        .index()
      table
        .uuid('entity_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.ENTITIES)
        .onDelete('CASCADE')
        .index()
      table
        .uuid('group_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.GROUPS)
        .onDelete('CASCADE')
        .index()
      table.string('name').notNullable()
      table.string('description')
      table.enu('type', ['inflow', 'outflow', 'loan']).notNullable()
      table.enu('cash_flow', ['operating', 'investing', 'financing']).notNullable()
      table.enu('profit_loss', ['direct', 'indirect', 'taxes', 'dividends', 'none']).notNullable()
      table.enu('profit_loss_subcategory', [
        '',
        'revenue',
        'cogs',
        'sga',
        'unusual-income',
        'unusual-expense',
        'other-income',
        'other-expense',
        'interest-income',
        'interest-expense',
        'taxes-operating',
        'taxes-financing',
        'taxes-investing',
        'dividends',
        'depreciation'
      ])
      table.enu('balance_sheet', ['assets', 'liabilities', 'equity']).notNullable()
      table.enu('balance_sheet_subcategory', [
        '',
        'cash',
        'receivables',
        'prepaid-expenses',
        'accrued-income',
        'inventory',
        'securities',
        'other-assets',
        'accrued-expenses',
        'payables',
        'unearned-income',
        'debt',
        'other-liabilities',
        'retained-earnings',
        'other-equity',
        'funding'
      ])
      table
        .integer('start_period')
        .defaultTo(0)
        .notNullable()
      table
        .boolean('disabled')
        .defaultTo(false)
        .notNullable()
      table.json('pricing')
      table.json('forecast')
      table.json('seasonality')
      table.json('loan_data')
      table.string('source')
      table
        .uuid('user_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.USERS)
        .onDelete('SET NULL')
        .index()
    })
    .createTable(TABLES.PROJECT_TEMPLATES, table => {
      initPublicModelTable(table, knex)
      table.string('name').notNullable()
      table.string('description')
      table.string('start_period', 10).notNullable()
      table.string('currency').notNullable()
      table.boolean('public').defaultTo(false)
      table.text('data')
      table
        .uuid('user_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.USERS)
        .onDelete('SET NULL')
        .index()
    })
}

exports.down = function(knex) {
  return knex.schema
    .dropTableIfExists(TABLES.PROJECT_TEMPLATES)
    .dropTableIfExists(TABLES.FLOWS)
    .dropTableIfExists(TABLES.GROUPS)
    .dropTableIfExists(TABLES.ENTITIES)
    .dropTableIfExists(TABLES.PROJECTS)
    .dropTableIfExists(TABLES.IDENTITIES)
    .dropTableIfExists(TABLES.USERS)
}
