import * as Knex from 'knex'
import { initBasicModelTable } from '../lib/dbutils'
import TABLES from '../lib/tables'

export async function up(knex: Knex): Promise<any> {
  await knex.schema.createTable(TABLES.FINANCIAL_STATEMENTS, table => {
    initBasicModelTable(table, knex)
    table.string('name', 255)
    table
      .enu('template', ['commercial', 'financial'])
      .defaultTo('industrial')
      .index()
    table
      .string('type')
      .notNullable()
      .index()
    table
      .integer('organizationId')
      .references('id')
      .inTable(TABLES.ORGANIZATIONS)
      .onDelete('CASCADE')
      .index()
  })
  await knex.schema.createTable(TABLES.FINANCIAL_STATEMENT_LINES, table => {
    initBasicModelTable(table, knex)
    table.string('name', 255)
    table.text('description')
    table.string('tag')
    table
      .enu('type', ['category', 'account', 'total'])
      .defaultTo('account')
      .index()
    table
      .integer('parentId')
      .references('id')
      .inTable(TABLES.FINANCIAL_STATEMENT_LINES)
      .onDelete('SET NULL')
      .index()
  })

  await knex.schema.createTable(TABLES.FINANCIAL_STATEMENT_LINE_SEQUENCES, table => {
    initBasicModelTable(table, knex)
    table.integer('sequence').defaultTo(0)
    table
      .integer('financialStatementId')
      .references('id')
      .inTable(TABLES.FINANCIAL_STATEMENTS)
      .onDelete('CASCADE')
    table
      .integer('financialStatementLineId')
      .references('id')
      .inTable(TABLES.FINANCIAL_STATEMENT_LINES)
      .onDelete('CASCADE')
  })

  await knex.schema.createTable(TABLES.FINANCIAL_STATEMENT_FACTS, table => {
    initBasicModelTable(table, knex)
    table.enu('fiscalPeriod', ['month', 'fq', 'fy'])
    table.integer('fiscalYear')
    table.integer('fiscalQuarter')
    table.date('startDate')
    table.date('endDate')
    table.integer('amount')
    table
      .integer('projectId')
      .references('id')
      .inTable(TABLES.PROJECTS)
      .onDelete('CASCADE')
    table
      .integer('entityId')
      .references('id')
      .inTable(TABLES.ENTITIES)
      .onDelete('CASCADE')
    table
      .integer('groupId')
      .references('id')
      .inTable(TABLES.GROUPS)
      .onDelete('CASCADE')
    table
      .integer('flowId')
      .references('id')
      .inTable(TABLES.FLOWS)
      .onDelete('CASCADE')
    table
      .integer('organizationId')
      .references('id')
      .inTable(TABLES.ORGANIZATIONS)
      .onDelete('CASCADE')
      .index()
    table
      .integer('financialStatementLineId')
      .references('id')
      .inTable(TABLES.FINANCIAL_STATEMENT_LINES)
      .onDelete('CASCADE')
  })
}

export async function down(knex: Knex): Promise<any> {
  await knex.schema.dropTableIfExists(TABLES.FINANCIAL_STATEMENT_FACTS)
  await knex.schema.dropTableIfExists(TABLES.FINANCIAL_STATEMENT_LINE_SEQUENCES)
  await knex.schema.dropTableIfExists(TABLES.FINANCIAL_STATEMENT_LINES)
  await knex.schema.dropTableIfExists(TABLES.FINANCIAL_STATEMENTS)
}
