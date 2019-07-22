import TABLES from '../../lib/tables'

exports.seed = function(knex, Promise) {
  return (
    knex(TABLES.ROLE_TO_PERMISSIONS)
      .del()
      .then(() => knex(TABLES.PERMISSIONS).del())
      .then(() => knex(TABLES.IDENTITIES).del())
      // .then(() => {
      //   return knex(TABLES.MEMBERSHIP_TO_ROLES).del()
      // })
      .then(() => {
        return Promise.all([
          knex(TABLES.FLOWS).del(),
          knex(TABLES.GROUPS).del(),
          knex(TABLES.ENTITIES).del(),
          knex(TABLES.PROJECTS).del(),
          knex(TABLES.PROJECT_TEMPLATES).del(),
          knex(TABLES.USERS).del(),
          knex(TABLES.ROLES).del(),
          knex(TABLES.MEMBERSHIPS).del(),
          knex(TABLES.ACCOUNTS).del(),
          knex(TABLES.PLANS).del(),
          // knex(TABLES.PROJECT_TO_MEMBERSHIP_ROLES).del(),
          knex(TABLES.PROJECT_MEMBERSHIP_TO_ROLE).del(),
          knex(TABLES.PROJECT_MEMBERSHIPS).del(),
          knex(TABLES.GUEST_ACCESS_LOG).del(),
          knex(TABLES.GUEST_ACCESS).del()
        ])
      })
  )
}
