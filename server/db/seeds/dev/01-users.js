import TABLES from '../../lib/tables'

exports.seed = async function (knex) {
  await knex(TABLES.USERS).insert({
    id: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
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
    id: '61c71131-0ab9-4469-9398-3a8b24f94c13',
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
    id: '80cc2c2a-c00b-4b3d-8fa5-bd3de6dbb28e',
    active: true,
    name: 'Guest User',
    language: 'en-us',
    username: 'guest',
    password: '***REMOVED***', // guest
    // email: 'guest@gmail.com',
  })

  await knex(TABLES.EMAILS).insert({
    userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
    email: 'admin@gmail.com',
    isVerified: true,
  })
  await knex(TABLES.EMAILS).insert({
    userId: '61c71131-0ab9-4469-9398-3a8b24f94c13',
    email: 'test@gmail.com',
    isVerified: true,
  })
  await knex(TABLES.EMAILS).insert({
    userId: '80cc2c2a-c00b-4b3d-8fa5-bd3de6dbb28e',
    email: 'guest@gmail.com',
    isVerified: false,
  })
  await knex(TABLES.USERS)
    .update({ primaryEmail: 1 })
    .where('id', '0f2b8666-1669-46e8-8422-c759ebb7cdc7')
  await knex(TABLES.USERS)
    .update({ primaryEmail: 2 })
    .where('id', '61c71131-0ab9-4469-9398-3a8b24f94c13')
  await knex(TABLES.USERS)
    .update({ primaryEmail: 3 })
    .where('id', '80cc2c2a-c00b-4b3d-8fa5-bd3de6dbb28e')
}
