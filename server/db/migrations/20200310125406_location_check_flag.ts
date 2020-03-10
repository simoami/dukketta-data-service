import * as Knex from 'knex'
import TABLES from '../lib/tables'

export async function up(knex: Knex): Promise<any> {
  await knex.schema.table(TABLES.USERS, table => {
    table.boolean('checkLocationOnLogin').defaultTo(false)
  })
}

export async function down(knex: Knex): Promise<any> {
  await knex.schema.table(TABLES.USERS, table => {
    table.dropColumn('checkLocationOnLogin')
  })
}
