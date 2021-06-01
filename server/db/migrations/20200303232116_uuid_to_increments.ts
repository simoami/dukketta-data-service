import * as Knex from 'knex'
import uuidv4 from 'uuid/v4'
import TABLES from '../lib/tables'
import { camelToUnderscore, removeForeign } from '../lib/helpers'

async function removePrimaryAndForeignConstraints(
  knex: Knex,
  primaryTable: string,
  foreignTables: { table: string; column: string }[],
  pKey = 'id',
) {
  for (let i = 0; i < foreignTables.length; i++) {
    const fTable = foreignTables[i]
    await removeForeign(knex, fTable.table, fTable.column)
    await knex.schema.alterTable(fTable.table, table => {
      // table.dropForeign(['planId'])
      table.string(fTable.column).alter()
    })
  }
  await knex.schema.table(primaryTable, async table => {
    table.dropPrimary()
  })
  await knex.schema.table(primaryTable, async table => {
    table.string(pKey).alter()
  })
}
async function convertKeyToInteger(
  knex: Knex,
  primaryTable: string,
  foreignTables: { table: string; column: string }[],
  pKey = 'id',
) {
  await knex.schema.table(primaryTable, async table => {
    table.increments('pid').primary()
  })
  // Populate pkey data over to ftables
  for (let i = 0; i < foreignTables.length; i++) {
    const fTable = foreignTables[i]
    await knex.from(fTable.table).update({
      [fTable.column]: knex(primaryTable)
        .select('pid')
        .where(`${primaryTable}.${pKey}`, knex.raw('??', [`${fTable.table}.${fTable.column}`])), // knex.raw(`${TABLES.PLANS}.pid`),
    })
  }
  await knex.schema.alterTable(primaryTable, async table => {
    table.dropColumn(pKey)
  })
  await knex.schema.alterTable(primaryTable, async table => {
    table.renameColumn('pid', pKey)
  })
}

async function convertKeyToUUID(
  knex: Knex,
  primaryTable: string,
  foreignTables: { table: string; column: string }[],
  pKey = 'id',
) {
  await knex.schema.table(primaryTable, async table => {
    table.string('pid')
  })
  const records = await knex(primaryTable).select('id')
  for (let i = 0; i < records.length; i++) {
    await knex(primaryTable)
      .update({
        pid: uuidv4(),
      })
      .where(pKey, records[i].id)
  }
  // Populate pkey data over to ftables
  for (let i = 0; i < foreignTables.length; i++) {
    const fTable = foreignTables[i]
    const column = camelToUnderscore(fTable.column)
    await knex.raw(`
      UPDATE ${fTable.table} 
      SET ${column} = ${primaryTable}.pid 
      FROM ${primaryTable} 
      WHERE ${primaryTable}.${pKey} = ${fTable.table}.${column}
    `)
  }
  await knex.schema.alterTable(primaryTable, async table => {
    table.dropColumn(pKey)
  })
  await knex.schema.alterTable(primaryTable, async table => {
    table.renameColumn('pid', pKey)
  })
  await knex.schema.alterTable(primaryTable, async table => {
    table
      .string(pKey)
      .primary()
      .alter()
  })
}

async function restoreIntegerConstraints(
  knex: Knex,
  primaryTable: string,
  foreignTables: { table: string; column: string; onDelete: string }[],
  pKey = 'id',
) {
  for (let i = 0; i < foreignTables.length; i++) {
    const fTable = foreignTables[i]
    const columnSlug = camelToUnderscore(fTable.column)
    await knex.raw(
      `ALTER TABLE ${fTable.table} ALTER COLUMN ${columnSlug} TYPE INTEGER USING CAST(${columnSlug} AS INT)`,
    )
    await knex.schema.table(fTable.table, table => {
      table
        .foreign([columnSlug])
        .references([pKey])
        .inTable(primaryTable)
        .onDelete(fTable.onDelete || 'SET NULL') // Make sure the proper constraint is added
    })
  }
}

async function restoreUUIDConstraints(
  knex: Knex,
  primaryTable: string,
  foreignTables: { table: string; column: string; onDelete: string }[],
  pKey = 'id',
) {
  for (let i = 0; i < foreignTables.length; i++) {
    const fTable = foreignTables[i]
    await knex.schema.alterTable(fTable.table, table => {
      table.string(fTable.column).alter()
    })
    await knex.schema.alterTable(fTable.table, table => {
      table
        .foreign(fTable.column)
        .references(pKey)
        .inTable(primaryTable)
        .onDelete(fTable.onDelete || 'SET NULL')
    })
  }
}

async function renameColumn(knex: Knex, table: string, from: string, to: string) {
  await knex.schema.alterTable(table, async table => {
    table.renameColumn(from, to)
  })
}

async function addAuditUser(knex: Knex, table: string) {
  await knex.schema.table(table, async table => {
    table
      .string('createdBy')
      .references('id')
      .inTable(TABLES.USERS)
    table
      .string('updatedBy')
      .references('id')
      .inTable(TABLES.USERS)
  })
}

async function removeAuditUser(knex: Knex, table: string) {
  if (await knex.schema.hasColumn(table, 'createdBy')) {
    await knex.schema.table(table, async t => t.dropColumn('createdBy'))
  }
  if (await knex.schema.hasColumn(table, 'updatedBy')) {
    await knex.schema.table(table, async t => t.dropColumn('updatedBy'))
  }
}

export async function up(knex: Knex): Promise<any> {
  await removeAuditUser(knex, TABLES.IDENTITIES)
  await removeAuditUser(knex, TABLES.ROLES)
  await removeAuditUser(knex, TABLES.PERMISSIONS)
  await removeAuditUser(knex, TABLES.MEMBERSHIPS)
  await removeAuditUser(knex, TABLES.PROJECT_MEMBERSHIPS)
  await removeAuditUser(knex, TABLES.GUEST_ACCESS)
  await removeAuditUser(knex, TABLES.API_KEYS)
  await removeAuditUser(knex, TABLES.EMAILS)
  await removeAuditUser(knex, TABLES.USERS)
  await removeAuditUser(knex, TABLES.PROJECTS)
  await removeAuditUser(knex, TABLES.PROJECT_TEMPLATES)
  await removeAuditUser(knex, TABLES.ENTITIES)
  await removeAuditUser(knex, TABLES.GROUPS)
  await removeAuditUser(knex, TABLES.FLOWS)
  await removeAuditUser(knex, TABLES.PLANS)
  await removeAuditUser(knex, TABLES.ACCOUNTS)

  // plan_id
  await removePrimaryAndForeignConstraints(knex, TABLES.PLANS, [
    { table: TABLES.ACCOUNTS, column: 'planId' },
  ])
  await convertKeyToInteger(knex, TABLES.PLANS, [{ table: TABLES.ACCOUNTS, column: 'planId' }])
  await restoreIntegerConstraints(knex, TABLES.PLANS, [
    { table: TABLES.ACCOUNTS, column: 'planId', onDelete: 'SET NULL' },
  ])
  // account_id
  await removePrimaryAndForeignConstraints(knex, TABLES.ACCOUNTS, [
    { table: TABLES.MEMBERSHIPS, column: 'accountId' },
    { table: TABLES.ROLES, column: 'accountId' },
    { table: TABLES.PROJECTS, column: 'accountId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'accountId' },
    { table: TABLES.ENTITIES, column: 'accountId' },
    { table: TABLES.GROUPS, column: 'accountId' },
    { table: TABLES.FLOWS, column: 'accountId' },
    { table: TABLES.API_KEYS, column: 'organizationId' },
    { table: TABLES.DOMAINS, column: 'organizationId' },
  ])
  await convertKeyToInteger(knex, TABLES.ACCOUNTS, [
    { table: TABLES.MEMBERSHIPS, column: 'accountId' },
    { table: TABLES.ROLES, column: 'accountId' },
    { table: TABLES.PROJECTS, column: 'accountId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'accountId' },
    { table: TABLES.ENTITIES, column: 'accountId' },
    { table: TABLES.GROUPS, column: 'accountId' },
    { table: TABLES.FLOWS, column: 'accountId' },
    { table: TABLES.API_KEYS, column: 'organizationId' },
    { table: TABLES.DOMAINS, column: 'organizationId' },
  ])
  await restoreIntegerConstraints(knex, TABLES.ACCOUNTS, [
    { table: TABLES.MEMBERSHIPS, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.ROLES, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.PROJECTS, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.ENTITIES, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.GROUPS, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.FLOWS, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.API_KEYS, column: 'organizationId', onDelete: 'CASCADE' },
    { table: TABLES.DOMAINS, column: 'organizationId', onDelete: 'CASCADE' },
  ])
  // user_id
  await removePrimaryAndForeignConstraints(knex, TABLES.USERS, [
    { table: TABLES.MEMBERSHIPS, column: 'userId' },
    { table: TABLES.IDENTITIES, column: 'userId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'userId' },
    { table: TABLES.APPROVED_LOCATIONS, column: 'userId' },
    { table: TABLES.BACKUP_CODES, column: 'userId' },
    { table: TABLES.EMAILS, column: 'userId' },
  ])
  await convertKeyToInteger(knex, TABLES.USERS, [
    { table: TABLES.MEMBERSHIPS, column: 'userId' },
    { table: TABLES.IDENTITIES, column: 'userId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'userId' },
    { table: TABLES.APPROVED_LOCATIONS, column: 'userId' },
    { table: TABLES.BACKUP_CODES, column: 'userId' },
    { table: TABLES.EMAILS, column: 'userId' },
  ])
  await restoreIntegerConstraints(knex, TABLES.USERS, [
    { table: TABLES.MEMBERSHIPS, column: 'userId', onDelete: 'CASCADE' },
    { table: TABLES.IDENTITIES, column: 'userId', onDelete: 'CASCADE' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'userId', onDelete: 'SET NULL' },
    { table: TABLES.APPROVED_LOCATIONS, column: 'userId', onDelete: 'CASCADE' },
    { table: TABLES.BACKUP_CODES, column: 'userId', onDelete: 'CASCADE' },
    { table: TABLES.EMAILS, column: 'userId', onDelete: 'CASCADE' },
  ])
  // project_id
  await removePrimaryAndForeignConstraints(knex, TABLES.PROJECTS, [
    { table: TABLES.PROJECT_MEMBERSHIPS, column: 'projectId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'projectId' },
    { table: TABLES.ENTITIES, column: 'projectId' },
    { table: TABLES.GUEST_ACCESS, column: 'projectId' },
  ])
  await convertKeyToInteger(knex, TABLES.PROJECTS, [
    { table: TABLES.PROJECT_MEMBERSHIPS, column: 'projectId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'projectId' },
    { table: TABLES.ENTITIES, column: 'projectId' },
    { table: TABLES.GUEST_ACCESS, column: 'projectId' },
  ])
  await restoreIntegerConstraints(knex, TABLES.PROJECTS, [
    { table: TABLES.PROJECT_MEMBERSHIPS, column: 'projectId', onDelete: 'CASCADE' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'projectId', onDelete: 'CASCADE' },
    { table: TABLES.ENTITIES, column: 'projectId', onDelete: 'CASCADE' },
    { table: TABLES.GUEST_ACCESS, column: 'projectId', onDelete: 'CASCADE' },
  ])
  // entity_id
  await removePrimaryAndForeignConstraints(knex, TABLES.ENTITIES, [
    { table: TABLES.GROUPS, column: 'entityId' },
  ])
  await convertKeyToInteger(knex, TABLES.ENTITIES, [{ table: TABLES.GROUPS, column: 'entityId' }])
  await restoreIntegerConstraints(knex, TABLES.ENTITIES, [
    { table: TABLES.GROUPS, column: 'entityId', onDelete: 'CASCADE' },
  ])
  // group_id
  await removePrimaryAndForeignConstraints(knex, TABLES.GROUPS, [
    { table: TABLES.FLOWS, column: 'groupId' },
  ])
  await convertKeyToInteger(knex, TABLES.GROUPS, [{ table: TABLES.FLOWS, column: 'groupId' }])
  await restoreIntegerConstraints(knex, TABLES.GROUPS, [
    { table: TABLES.FLOWS, column: 'groupId', onDelete: 'CASCADE' },
  ])
  // flows: id
  await removePrimaryAndForeignConstraints(knex, TABLES.FLOWS, [])
  await convertKeyToInteger(knex, TABLES.FLOWS, [])
  // project_templates: id
  await removePrimaryAndForeignConstraints(knex, TABLES.PROJECT_TEMPLATES, [])
  await convertKeyToInteger(knex, TABLES.PROJECT_TEMPLATES, [])

  await renameColumn(knex, TABLES.MEMBERSHIPS, 'accountId', 'organizationId')
  await renameColumn(knex, TABLES.ROLES, 'accountId', 'organizationId')
  await renameColumn(knex, TABLES.PROJECTS, 'accountId', 'organizationId')
  await renameColumn(knex, TABLES.PROJECT_TEMPLATES, 'accountId', 'organizationId')
  await renameColumn(knex, TABLES.ENTITIES, 'accountId', 'organizationId')
  await renameColumn(knex, TABLES.GROUPS, 'accountId', 'organizationId')
  await renameColumn(knex, TABLES.FLOWS, 'accountId', 'organizationId')
  await knex.schema.renameTable(TABLES.ACCOUNTS, TABLES.ORGANIZATIONS)
}

export async function down(knex: Knex): Promise<any> {
  await knex.schema.renameTable(TABLES.ORGANIZATIONS, TABLES.ACCOUNTS)
  await renameColumn(knex, TABLES.MEMBERSHIPS, 'organizationId', 'accountId')
  await renameColumn(knex, TABLES.ROLES, 'organizationId', 'accountId')
  await renameColumn(knex, TABLES.PROJECTS, 'organizationId', 'accountId')
  await renameColumn(knex, TABLES.PROJECT_TEMPLATES, 'organizationId', 'accountId')
  await renameColumn(knex, TABLES.ENTITIES, 'organizationId', 'accountId')
  await renameColumn(knex, TABLES.GROUPS, 'organizationId', 'accountId')
  await renameColumn(knex, TABLES.FLOWS, 'organizationId', 'accountId')
  // planId
  await removePrimaryAndForeignConstraints(knex, TABLES.PLANS, [
    { table: TABLES.ACCOUNTS, column: 'planId' },
  ])
  await convertKeyToUUID(knex, TABLES.PLANS, [{ table: TABLES.ACCOUNTS, column: 'planId' }])
  await restoreUUIDConstraints(knex, TABLES.PLANS, [
    { table: TABLES.ACCOUNTS, column: 'planId', onDelete: 'SET NULL' },
  ])
  // accountId
  await removePrimaryAndForeignConstraints(knex, TABLES.ACCOUNTS, [
    { table: TABLES.MEMBERSHIPS, column: 'accountId' },
    { table: TABLES.ROLES, column: 'accountId' },
    { table: TABLES.PROJECTS, column: 'accountId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'accountId' },
    { table: TABLES.ENTITIES, column: 'accountId' },
    { table: TABLES.GROUPS, column: 'accountId' },
    { table: TABLES.FLOWS, column: 'accountId' },
    { table: TABLES.API_KEYS, column: 'organizationId' },
    { table: TABLES.DOMAINS, column: 'organizationId' },
  ])
  await convertKeyToUUID(knex, TABLES.ACCOUNTS, [
    { table: TABLES.MEMBERSHIPS, column: 'accountId' },
    { table: TABLES.ROLES, column: 'accountId' },
    { table: TABLES.PROJECTS, column: 'accountId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'accountId' },
    { table: TABLES.ENTITIES, column: 'accountId' },
    { table: TABLES.GROUPS, column: 'accountId' },
    { table: TABLES.FLOWS, column: 'accountId' },
    { table: TABLES.API_KEYS, column: 'organizationId' },
    { table: TABLES.DOMAINS, column: 'organizationId' },
  ])
  await restoreUUIDConstraints(knex, TABLES.ACCOUNTS, [
    { table: TABLES.MEMBERSHIPS, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.ROLES, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.PROJECTS, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.ENTITIES, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.GROUPS, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.FLOWS, column: 'accountId', onDelete: 'CASCADE' },
    { table: TABLES.API_KEYS, column: 'organizationId', onDelete: 'CASCADE' },
    { table: TABLES.DOMAINS, column: 'organizationId', onDelete: 'CASCADE' },
  ])
  // user_id
  await removePrimaryAndForeignConstraints(knex, TABLES.USERS, [
    { table: TABLES.MEMBERSHIPS, column: 'userId' },
    { table: TABLES.IDENTITIES, column: 'userId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'userId' },
    { table: TABLES.APPROVED_LOCATIONS, column: 'userId' },
    { table: TABLES.BACKUP_CODES, column: 'userId' },
    { table: TABLES.EMAILS, column: 'userId' },
  ])
  await convertKeyToUUID(knex, TABLES.USERS, [
    { table: TABLES.MEMBERSHIPS, column: 'userId' },
    { table: TABLES.IDENTITIES, column: 'userId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'userId' },
    { table: TABLES.APPROVED_LOCATIONS, column: 'userId' },
    { table: TABLES.BACKUP_CODES, column: 'userId' },
    { table: TABLES.EMAILS, column: 'userId' },
  ])
  await restoreUUIDConstraints(knex, TABLES.USERS, [
    { table: TABLES.MEMBERSHIPS, column: 'userId', onDelete: 'CASCADE' },
    { table: TABLES.IDENTITIES, column: 'userId', onDelete: 'CASCADE' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'userId', onDelete: 'SET NULL' },
    { table: TABLES.APPROVED_LOCATIONS, column: 'userId', onDelete: 'CASCADE' },
    { table: TABLES.BACKUP_CODES, column: 'userId', onDelete: 'CASCADE' },
    { table: TABLES.EMAILS, column: 'userId', onDelete: 'CASCADE' },
  ])
  // project_id
  await removePrimaryAndForeignConstraints(knex, TABLES.PROJECTS, [
    { table: TABLES.PROJECT_MEMBERSHIPS, column: 'projectId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'projectId' },
    { table: TABLES.ENTITIES, column: 'projectId' },
    { table: TABLES.GUEST_ACCESS, column: 'projectId' },
  ])
  await convertKeyToUUID(knex, TABLES.PROJECTS, [
    { table: TABLES.PROJECT_MEMBERSHIPS, column: 'projectId' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'projectId' },
    { table: TABLES.ENTITIES, column: 'projectId' },
    { table: TABLES.GUEST_ACCESS, column: 'projectId' },
  ])
  await restoreUUIDConstraints(knex, TABLES.PROJECTS, [
    { table: TABLES.PROJECT_MEMBERSHIPS, column: 'projectId', onDelete: 'CASCADE' },
    { table: TABLES.PROJECT_TEMPLATES, column: 'projectId', onDelete: 'CASCADE' },
    { table: TABLES.ENTITIES, column: 'projectId', onDelete: 'CASCADE' },
    { table: TABLES.GUEST_ACCESS, column: 'projectId', onDelete: 'CASCADE' },
  ])
  // entity_id
  await removePrimaryAndForeignConstraints(knex, TABLES.ENTITIES, [
    { table: TABLES.GROUPS, column: 'entityId' },
  ])
  await convertKeyToUUID(knex, TABLES.ENTITIES, [{ table: TABLES.GROUPS, column: 'entityId' }])
  await restoreUUIDConstraints(knex, TABLES.ENTITIES, [
    { table: TABLES.GROUPS, column: 'entityId', onDelete: 'CASCADE' },
  ])
  // group_id
  await removePrimaryAndForeignConstraints(knex, TABLES.GROUPS, [
    { table: TABLES.FLOWS, column: 'groupId' },
  ])
  await convertKeyToUUID(knex, TABLES.GROUPS, [{ table: TABLES.FLOWS, column: 'groupId' }])
  await restoreUUIDConstraints(knex, TABLES.GROUPS, [
    { table: TABLES.FLOWS, column: 'groupId', onDelete: 'CASCADE' },
  ])
  // flows: id
  await removePrimaryAndForeignConstraints(knex, TABLES.FLOWS, [])
  await convertKeyToUUID(knex, TABLES.FLOWS, [])
  // project_templates: id
  await removePrimaryAndForeignConstraints(knex, TABLES.PROJECT_TEMPLATES, [])
  await convertKeyToUUID(knex, TABLES.PROJECT_TEMPLATES, [])

  await addAuditUser(knex, TABLES.IDENTITIES)
  await addAuditUser(knex, TABLES.ROLES)
  await addAuditUser(knex, TABLES.PERMISSIONS)
  await addAuditUser(knex, TABLES.MEMBERSHIPS)
  await addAuditUser(knex, TABLES.PROJECT_MEMBERSHIPS)
  await addAuditUser(knex, TABLES.GUEST_ACCESS)
  await addAuditUser(knex, TABLES.API_KEYS)
  await addAuditUser(knex, TABLES.EMAILS)
  await addAuditUser(knex, TABLES.USERS)
  await addAuditUser(knex, TABLES.PROJECTS)
  await addAuditUser(knex, TABLES.PROJECT_TEMPLATES)
  await addAuditUser(knex, TABLES.ENTITIES)
  await addAuditUser(knex, TABLES.GROUPS)
  await addAuditUser(knex, TABLES.FLOWS)
  await addAuditUser(knex, TABLES.PLANS)
  await addAuditUser(knex, TABLES.ACCOUNTS)
}
