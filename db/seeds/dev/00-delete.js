import TABLES from '../../lib/tables'

exports.seed = async function(knex) {
  // await knex(TABLES.MEMBERSHIP_TO_ROLES).del()
  await knex(TABLES.FLOWS).del()
  await knex(TABLES.GROUPS).del()
  await knex(TABLES.ENTITIES).del()
  await knex(TABLES.PROJECTS).del()
  await knex(TABLES.PROJECT_TEMPLATES).del()
  await knex(TABLES.ROLE_TO_PERMISSIONS).del()
  await knex(TABLES.MEMBERSHIPS).del()
  await knex(TABLES.IDENTITIES).del()
  await knex(TABLES.USERS).del()
  await knex(TABLES.PERMISSIONS).del()
  await knex(TABLES.ROLES).del()
  await knex(TABLES.ACCOUNTS).del()
  await knex(TABLES.PLANS).del()
  await knex(TABLES.PROJECT_MEMBERSHIPS).del()
  await knex(TABLES.GUEST_ACCESS_LOG).del()
  await knex(TABLES.GUEST_ACCESS).del()
}
