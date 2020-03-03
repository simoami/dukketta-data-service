import TABLES from '../lib/tables'

exports.up = async function (knex) {
  await knex.schema.table(TABLES.PROJECT_MEMBERSHIPS, table =>
    table
      .integer('role_id')
      .unsigned()
      .notNull()
      .references('id')
      .inTable(TABLES.ROLES)
      .onDelete('CASCADE'),
  )
  await knex.schema.dropTableIfExists(TABLES.PROJECT_MEMBERSHIP_TO_ROLE)
  await knex.schema.table(TABLES.PROJECTS, table => table.dropColumn('user_id'))
  await knex.schema.table(TABLES.ENTITIES, table => table.dropColumn('user_id'))
  await knex.schema.table(TABLES.GROUPS, table => table.dropColumn('user_id'))
  await knex.schema.table(TABLES.FLOWS, table => table.dropColumn('user_id'))
  await knex.schema.table(TABLES.FLOWS, table => table.renameColumn('start_period', 'start_offset'))
}

exports.down = async function (knex) {
  await knex.schema.createTable(TABLES.PROJECT_MEMBERSHIP_TO_ROLE, table => {
    table
      .integer('project_membership_id')
      .unsigned()
      .references('id')
      .inTable(TABLES.PROJECT_MEMBERSHIPS)
      .onDelete('CASCADE')
    table
      .integer('role_id')
      .unsigned()
      .references('id')
      .inTable(TABLES.ROLES)
      .onDelete('CASCADE')
    table.unique(['project_membership_id'])
  })
  await knex.schema.table(TABLES.PROJECTS, table =>
    table
      .uuid('user_id')
      // .notNullable()
      .references('id')
      .inTable(TABLES.USERS)
      .onDelete('SET NULL')
      .index(),
  )
  await knex.schema.table(TABLES.ENTITIES, table =>
    table
      .uuid('user_id')
      // .notNullable()
      .references('id')
      .inTable(TABLES.USERS)
      .onDelete('SET NULL')
      .index(),
  )
  await knex.schema.table(TABLES.GROUPS, table =>
    table
      .uuid('user_id')
      // .notNullable()
      .references('id')
      .inTable(TABLES.USERS)
      .onDelete('SET NULL')
      .index(),
  )
  await knex.schema.table(TABLES.FLOWS, table =>
    table
      .uuid('user_id')
      // .notNullable()
      .references('id')
      .inTable(TABLES.USERS)
      .onDelete('SET NULL')
      .index(),
  )
  await knex.schema.table(TABLES.PROJECT_MEMBERSHIPS, table => table.dropColumn('role_id'))
  await knex.schema.table(TABLES.FLOWS, table => table.renameColumn('start_offset', 'start_period'))
}
