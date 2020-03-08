import TABLES from '../lib/tables'

exports.up = async function (knex) {
  await knex.schema.table(TABLES.PROJECTS, table =>
    table
      .integer('version')
      .defaultTo(1)
      .notNullable(),
  )
}

exports.down = async function (knex) {
  await knex.schema.table(TABLES.PROJECTS, table => table.dropColumn('version'))
}
