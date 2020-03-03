import TABLES from '../lib/tables'

exports.up = async function (knex) {
  await knex.schema.table(TABLES.PROJECT_TEMPLATES, table => {
    table.dropColumn('start_period')
    table.dropColumn('currency')
    table.renameColumn('public', 'shared')
    table
      .uuid('project_id')
      .references('id')
      .inTable(TABLES.PROJECTS)
      .onDelete('SET NULL')
  })
}

exports.down = async function (knex) {
  await knex.schema.table(TABLES.PROJECT_TEMPLATES, table => {
    table.string('start_period', 10) //.notNullable()
    table.string('currency') //.notNullable()
    table.renameColumn('shared', 'public')
    table.dropColumn('project_id')
  })
}
