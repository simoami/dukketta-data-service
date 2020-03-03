import { initBasicModelTable } from '../lib/helpers'
import TABLES from '../lib/tables'

exports.up = async knex => {
  await knex.schema.createTable(TABLES.GUEST_ACCESS, table => {
    initBasicModelTable(table, knex)
    table.string('token').unique()
    table.integer('duration').defaultsTo(60 * 60 * 24 * 7) // one week
    table.string('email')
    table.string('notes')
    table
      .uuid('project_id')
      .notNullable()
      .references('id')
      .inTable(TABLES.PROJECTS)
      .onDelete('CASCADE')
      .index()
  })
  await knex.schema.createTable(TABLES.GUEST_ACCESS_LOG, table => {
    table.increments().primary()
    table.string('remote_ip')
    table.string('user_agent')
    table
      .timestamp('access_at', { useTz: false })
      .defaultTo(knex.fn.now())
      .notNullable()
    table
      .integer('guest_access_id')
      .unsigned()
      .references('id')
      .inTable(TABLES.GUEST_ACCESS)
      .onDelete('CASCADE')
      .index()
  })
}

exports.down = async knex => {
  await knex.schema
    .dropTableIfExists(TABLES.GUEST_ACCESS_LOG)
    .dropTableIfExists(TABLES.GUEST_ACCESS)
}
