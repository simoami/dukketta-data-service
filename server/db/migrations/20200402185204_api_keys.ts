import * as Knex from 'knex'
import TABLES from '../lib/tables'

export async function up(knex: Knex): Promise<any> {
  await knex.schema.table(TABLES.API_KEYS, table => {
    table.boolean('active').defaultTo(true)
    table.timestamp('expiresAt')
  })
  await knex.schema.alterTable(TABLES.API_KEYS, table => {
    table
      .text('jwtApiKey')
      .notNullable()
      .alter()
    table
      .text('scopes')
      .notNullable()
      .alter()
  })
}

export async function down(knex: Knex): Promise<any> {
  await knex.schema.table(TABLES.API_KEYS, table => table.dropColumn('active'))
  await knex.schema.table(TABLES.API_KEYS, table => table.dropColumn('expiresAt'))
  await knex.schema.alterTable(TABLES.API_KEYS, table => {
    table
      .string('jwtApiKey')
      .notNullable()
      .alter()
    table
      .string('scopes')
      .notNullable()
      .alter()
  })
}
