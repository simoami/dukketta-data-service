import { initPublicModelTable, initBasicModelTable } from '../lib/helpers'
import TABLES from '../lib/tables'

exports.up = function (knex) {
  return knex.schema
    .createTable(TABLES.USERS, table => {
      initPublicModelTable(table, knex)
      // table.string('username', 64).unique()
      // table.string('email', 128).notNullable()
      // table.unique('email')
      // table.boolean('email_verified').defaultTo(false)
      table.string('firstName').notNullable()
      table.string('lastName').notNullable()
      // table.string('password').notNullable()
      table.string('phone')
      table.boolean('active').defaultsTo(true)
      table.string('title')
      table.enu('language', ['en', 'fr'])
      // table.string('recovery_token');
      table.dateTime('deletedAt')
    })
    .createTable(TABLES.IDENTITIES, table => {
      initBasicModelTable(table, knex)
      table.string('username', 128).unique()
      table
        .string('email', 128)
        .notNullable()
        .unique()
      table.boolean('emailVerified').defaultTo(false)
      table.string('password').notNullable()
      table.boolean('phoneVerified').defaultTo(false)
      table.string('verificationToken')
      // table.string('recovery_token');
      table.timestamp('lastLogin', { useTz: false })
      table.timestamp('lockoutSince', { useTz: false })
      table.integer('accessFailedCount').defaultsTo(0)
      table
        .uuid('user_id')
        .notNullable()
        .references('id')
        .inTable(TABLES.USERS)
        .onDelete('SET NULL')
        .unique()
    })
    .createTable(TABLES.PROJECTS, table => {
      initPublicModelTable(table, knex)
      table.string('name').notNullable()
      table.string('description')
      table.string('startPeriod', 10).notNullable()
      table
        .enu('currency', ['usd', 'eur'])
        .defaultTo('usd')
        .notNullable()
      table.integer('forecastYears').defaultTo(1)
      table.integer('fiscalStartMonth').defaultTo(1)
      table.boolean('public').defaultTo(false)
      table.string('templateId')
      table.dateTime('deletedAt')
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
      table.enu('cashFlow', ['operating', 'investing', 'financing']).notNullable()
      table.enu('profitLoss', ['direct', 'indirect', 'taxes', 'dividends', 'none']).notNullable()
      table.enu('profitLossSubcategory', [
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
        'depreciation',
      ])
      table.enu('balanceSheet', ['assets', 'liabilities', 'equity']).notNullable()
      table.enu('balanceSheetSubcategory', [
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
        'funding',
      ])
      table
        .integer('startPeriod')
        .defaultTo(0)
        .notNullable()
      table
        .boolean('disabled')
        .defaultTo(false)
        .notNullable()
      table.json('pricing')
      table.json('forecast')
      table.json('seasonality')
      table.json('loanData')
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
      table.string('startPeriod', 10).notNullable()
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

exports.down = function (knex) {
  return knex.schema
    .dropTableIfExists(TABLES.PROJECT_TEMPLATES)
    .dropTableIfExists(TABLES.FLOWS)
    .dropTableIfExists(TABLES.GROUPS)
    .dropTableIfExists(TABLES.ENTITIES)
    .dropTableIfExists(TABLES.PROJECTS)
    .dropTableIfExists(TABLES.IDENTITIES)
    .dropTableIfExists(TABLES.USERS)
}
