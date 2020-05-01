import TABLES from '../../lib/tables'

exports.seed = async function(knex) {
  await knex(TABLES.USERS).insert({
    id: 1,
    active: true,
    name: 'Admin User',
    username: 'admin',
    password: '***REMOVED***', // admin
    title: 'Administrator',
    phone: '+17185781394',
    language: 'en-us',
    // email: 'admin@gmail.com',
    // emailVerified: true,
  })
  await knex(TABLES.USERS).insert({
    id: 2,
    active: true,
    name: 'Test User',
    username: 'test',
    password: '***REMOVED***', // test
    title: 'Tester',
    phone: '+12123456789',
    language: 'en-us',
    // email: 'test@gmail.com',
    // emailVerified: true,
  })
  await knex(TABLES.USERS).insert({
    id: 3,
    active: true,
    name: 'Guest User',
    language: 'en-us',
    username: 'guest',
    password: '***REMOVED***', // guest
    // email: 'guest@gmail.com',
  })

  await knex(TABLES.EMAILS).insert({
    userId: 1,
    email: 'admin@gmail.com',
    isVerified: true,
  })
  await knex(TABLES.EMAILS).insert({
    userId: 2,
    email: 'test@gmail.com',
    isVerified: true,
  })
  await knex(TABLES.EMAILS).insert({
    userId: 3,
    email: 'guest@gmail.com',
    isVerified: false,
  })
  await knex(TABLES.USERS)
    .update({ primaryEmail: 1 })
    .where('id', 1)
  await knex(TABLES.USERS)
    .update({ primaryEmail: 2 })
    .where('id', 2)
  await knex(TABLES.USERS)
    .update({ primaryEmail: 3 })
    .where('id', 3)
}
