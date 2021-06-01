import * as Knex from 'knex'
import TABLES from '../lib/tables'
import { removeForeign } from '../lib/helpers'

const columnSlug = 'template_id'

export async function up(knex: Knex): Promise<any> {
  await knex.raw(
    `ALTER TABLE ${TABLES.PROJECTS} ALTER COLUMN ${columnSlug} TYPE INTEGER USING CAST(nullif(${columnSlug}, '') AS INT)`,
  )
  await knex.schema.table(TABLES.PROJECTS, table => {
    table
      .foreign([columnSlug])
      .references(['id'])
      .inTable(TABLES.PROJECT_TEMPLATES)
      .onDelete('SET NULL')
  })
}

export async function down(knex: Knex): Promise<any> {
  await removeForeign(knex, TABLES.PROJECTS, columnSlug)
  await knex.schema.alterTable(TABLES.PROJECTS, table => {
    table.string(columnSlug).alter()
  })
}
