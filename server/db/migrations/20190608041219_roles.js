import { initBasicModelTable, initAuditModelTable } from '../lib/helpers'
import TABLES from '../lib/tables'

exports.up = async function (knex) {
  await knex.schema.createTable(TABLES.ROLES, table => {
    initBasicModelTable(table, knex)
    table
      .string('name')
      .unique()
      .notNullable()
    table
      .string('slug')
      .unique()
      .notNullable()
    table.enu('scope', ['user', 'project'])
    table.string('description')
  })
  await knex.schema.createTable(TABLES.PERMISSIONS, table => {
    initBasicModelTable(table, knex)
    table
      .string('name')
      .unique()
      .notNullable()
    table
      .string('slug')
      .unique()
      .notNullable()
    // table.enu('action', ['create', 'read', 'update', 'delete'])
  })
  await knex.schema.createTable(TABLES.ROLE_TO_PERMISSIONS, table => {
    table
      .integer('role_id')
      .unsigned()
      .references('id')
      .inTable(TABLES.ROLES)
    table
      .integer('permission_id')
      .unsigned()
      .references('id')
      .inTable(TABLES.PERMISSIONS)
    table.unique(['role_id', 'permission_id'])
    initAuditModelTable(table, knex)
  })
}

exports.down = async function (knex) {
  return knex.schema
    .dropTableIfExists(TABLES.ROLE_TO_PERMISSIONS)
    .dropTableIfExists(TABLES.PERMISSIONS)
    .dropTableIfExists(TABLES.ROLES)
}
