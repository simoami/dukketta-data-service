import TABLES from '../../lib/tables'
exports.seed = function(knex, Promise) {
  return Promise.all([
    knex(TABLES.USERS).insert({
      id: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
      active: true,
      firstName: 'Admin',
      lastName: 'User',
      // username: 'admin',
      // email: 'admin@gmail.com',
      // password: '***REMOVED***', // admin
      // emailVerified: true,
      title: 'Administrator',
      phone: '+17185781394',
      language: 'en'
    }),
    knex(TABLES.USERS).insert({
      id: '61c71131-0ab9-4469-9398-3a8b24f94c13',
      active: true,
      firstName: 'Test',
      lastName: 'User',
      // username: 'test',
      // email: 'test@gmail.com',
      // password: '***REMOVED***', // test
      // emailVerified: true,
      title: 'Tester',
      phone: '+12123456789',
      language: 'en'
    }),
    knex(TABLES.USERS).insert({
      id: '80cc2c2a-c00b-4b3d-8fa5-bd3de6dbb28e',
      active: true,
      firstName: 'Guest',
      lastName: 'User'
      // username: 'guest',
      // email: 'guest@gmail.com',
      // password: '***REMOVED***' // guest
    })
  ]).then(() => {
    return Promise.all([
      knex(TABLES.IDENTITIES).insert({
        id: '1',
        userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
        // active: true,
        // firstName: 'Admin',
        // lastName: 'User',
        username: 'admin',
        email: 'admin@gmail.com',
        password: '***REMOVED***', // admin
        emailVerified: true
        // title: 'Administrator',
        // phone: '+17185781394',
        // language: 'en'
      }),
      knex(TABLES.IDENTITIES).insert({
        id: '2',
        userId: '61c71131-0ab9-4469-9398-3a8b24f94c13',
        // active: true,
        // firstName: 'Admin',
        // lastName: 'User',
        username: 'test',
        email: 'test@gmail.com',
        password: '***REMOVED***', // test
        emailVerified: true
        // title: 'Administrator',
        // phone: '+17185781394',
        // language: 'en'
      }),
      knex(TABLES.IDENTITIES).insert({
        id: '3',
        userId: '80cc2c2a-c00b-4b3d-8fa5-bd3de6dbb28e',
        // active: true,
        // firstName: 'Admin',
        // lastName: 'User',
        username: 'guest',
        email: 'guest@gmail.com',
        password: '***REMOVED***', // guest
        emailVerified: false
        // title: 'Administrator',
        // phone: '+17185781394',
        // language: 'en'
      })
    ])
  })
  // .then(() => {
  //   return Promise.all([
  //     knex('users_roles').insert({
  //       user_id: '1',
  //       role_id: 1
  //     }),
  //     knex('users_roles').insert({
  //       user_id: '1',
  //       role_id: 2
  //     }),
  //     knex('users_roles').insert({
  //       user_id: '1',
  //       role_id: 3
  //     }),
  //     knex('users_roles').insert({
  //       user_id: '2',
  //       role_id: 2
  //     }),
  //     knex('users_roles').insert({
  //       user_id: '2',
  //       role_id: 3
  //     }),
  //     knex('users_roles').insert({
  //       userId: '80cc2c2a-c00b-4b3d-8fa5-bd3de6dbb28e',
  //       role_id: 3
  //     })
  //   ])
  // })
}
