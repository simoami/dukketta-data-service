import * as Knex from 'knex'
import TABLES from '../lib/tables'

export async function up(knex: Knex): Promise<any> {
  await knex.schema.table(TABLES.PROJECTS, table => {
    table.enu('visibility', ['private', 'team', 'collaborators']).defaultTo('private')
  })
  await knex(TABLES.PROJECTS)
    .update({
      visibility: 'collaborators',
    })
    .where('public', true)
  await knex.schema.table(TABLES.PROJECTS, table => table.dropColumn('public'))
}

export async function down(knex: Knex): Promise<any> {
  await knex.schema.table(TABLES.PROJECTS, table => {
    table.boolean('public').defaultTo(false)
  })
  await knex(TABLES.PROJECTS)
    .update({
      public: true,
    })
    .where('visibility', '!=', 'private')
  await knex.schema.table(TABLES.PROJECTS, table => table.dropColumn('visibility'))
}
