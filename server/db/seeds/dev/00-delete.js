import TABLES from '../../lib/tables'
import { resetSequences } from '../../lib/helpers'

exports.seed = async function(knex) {
  // await knex(TABLES.MEMBERSHIP_TO_ROLES).del()
  await knex(TABLES.FLOWS).del()
  await knex(TABLES.GROUPS).del()
  await knex(TABLES.ENTITIES).del()
  await knex(TABLES.PROJECTS).del()
  await knex(TABLES.PROJECT_TEMPLATES).del()
  await knex(TABLES.MEMBERSHIPS).del()
  await knex(TABLES.IDENTITIES).del()
  await knex(TABLES.EMAILS).del()
  await knex(TABLES.USERS).del()
  await knex(TABLES.ROLE_TO_PERMISSIONS).del()
  await knex(TABLES.PERMISSIONS).del()
  await knex(TABLES.ROLES).del()
  await knex(TABLES.ORGANIZATIONS).del()
  await knex(TABLES.PLANS).del()
  await knex(TABLES.PROJECT_MEMBERSHIPS).del()
  await knex(TABLES.GUEST_ACCESS_LOG).del()
  await knex(TABLES.GUEST_ACCESS).del()
  await knex(TABLES.BACKUP_CODES).del()
  await knex(TABLES.DOMAINS).del()
  await knex(TABLES.API_KEYS).del()
  await knex(TABLES.APPROVED_LOCATIONS).del()
  await resetSequences(knex)
}
