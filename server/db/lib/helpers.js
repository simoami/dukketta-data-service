/**
 * @deprecated
 * TODO remove in favor of the TS replacement file dbutils.ts
 */

import Knex from 'knex'
import TABLES from './tables'

export const initAuditModelTable = (table, knex, noAuditUser = true) => {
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
export const initBasicModelTable = (table, knex, noAuditUser = true) => {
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

export function camelToUnderscore(key) {
  return key
    .replace(/([A-Z])/g, '_$1')
    .replace('-', '_')
    .toLowerCase()
}

export async function removeForeign(knex, table, column) {
  const columnSlug = camelToUnderscore(column)
  const altSlug = columnSlug.replace('_', '')
  await knex.raw(
    `ALTER TABLE ${table} DROP CONSTRAINT IF EXISTS ${camelToUnderscore(
      table,
    )}_${columnSlug}_foreign;`,
  )
  await knex.raw(
    `ALTER TABLE ${table} DROP CONSTRAINT IF EXISTS ${camelToUnderscore(
      table,
    )}_${altSlug}_foreign;`,
  )
}

export async function resetSequences(knex) {
  return await knex.transaction(async t => {
    try {
      // Retrieve table names (excluding migrations_lock)
      const tables = (
        await knex
          .raw(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`)
          .transacting(t)
      ).rows
        .map(r => r.table_name)
        .filter(
          tableName =>
            !['migrations', 'migrations_lock', 'backup_codes', 'roles_permissions'].includes(
              tableName,
            ),
        )

      // reset serial sequence values
      await Promise.all(
        tables.map(async tableName => {
          await knex
            .raw(
              `
          SELECT
            setval(pg_get_serial_sequence('${tableName}', 'id'),
            coalesce(max(id), 0) + 1, false)
          FROM ${tableName};
        `,
            )
            .transacting(t)
        }),
      )

      return Promise.resolve(await t.commit())
    } catch (error) {
      Promise.reject(await t.rollback(error))
    }
  })
}
