import TABLES from '../lib/tables'

exports.up = async function(knex) {
  await knex.schema.table(TABLES.GROUPS, table => {
    table.dropColumn('project_id')
  })
  await knex.schema.table(TABLES.FLOWS, table => {
    table.dropColumn('project_id')
    table.dropColumn('entity_id')
  })
}

exports.down = async function(knex) {
  await knex.schema.table(TABLES.GROUPS, table => {
    table
      .uuid('project_id')
      // .notNullable()
      .references('id')
      .inTable(TABLES.PROJECTS)
      .onDelete('CASCADE')
      .index()
  })
  await knex.schema.table(TABLES.FLOWS, table => {
    table
      .uuid('project_id')
      // .notNullable()
      .references('id')
      .inTable(TABLES.PROJECTS)
      .onDelete('CASCADE')
      .index()
    table
      .uuid('entity_id')
      // .notNullable()
      .references('id')
      .inTable(TABLES.ENTITIES)
      .onDelete('CASCADE')
      .index()
  })
}
