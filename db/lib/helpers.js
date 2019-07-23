import Knex from 'knex'
import TABLES from './tables'

export const initAuditModelTable = (table, knex, noAuditUser) => {
  if (!noAuditUser) {
    table.string('created_by').references('id')
    // .inTable(TABLES.USERS)
    table.string('updated_by').references('id')
    // .inTable(TABLES.USERS)
  }
  table
    .timestamp('created_at', { useTz: false })
    .defaultTo(knex.fn.now())
    .notNullable()
  table.timestamp('updated_at', { useTz: false })
}

/**
 * Create default BasicModel properties
 * @param table {Knex.Table}
 */
export const initBasicModelTable = (table, knex, noAuditUser) => {
  table.increments().primary()
  initAuditModelTable(table, knex, noAuditUser)
}

/**
 * Create default PublicModel properties (using initBasicModelTable)
 * @param table {Knex.Table}
 */
export const initPublicModelTable = (table, knex, noAuditUser) => {
  table.uuid('id').primary()
  table
    .integer('sort_order')
    .unsigned()
    .defaultTo(0)
  initAuditModelTable(table, knex, noAuditUser)
}
