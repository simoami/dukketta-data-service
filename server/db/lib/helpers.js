import Knex from 'knex'
import TABLES from './tables'

export const initAuditModelTable = (table, knex, noAuditUser) => {
  if (!noAuditUser) {
    table.string('createdBy').references('id')
    // .inTable(TABLES.USERS)
    table.string('updatedBy').references('id')
    // .inTable(TABLES.USERS)
  }
  table
    .timestamp('createdAt')
    .defaultTo(knex.fn.now())
    .notNullable()
  table.timestamp('updatedAt')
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
    .integer('sortOrder')
    .unsigned()
    .defaultTo(0)
  initAuditModelTable(table, knex, noAuditUser)
}
