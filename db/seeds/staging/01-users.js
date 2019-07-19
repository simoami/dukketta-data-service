exports.seed = function(knex, Promise) {
  return Promise.all([
    knex('users').insert({
      id: 1,
      active: true,
      name: 'Admin User',
      username: 'admin',
      email: 'admin@gmail.com',
      password: '***REMOVED***' // admin
    }),
    knex('users').insert({
      id: 2,
      active: true,
      name: 'Test User',
      username: 'test',
      email: 'test@gmail.com',
      password: '***REMOVED***' // test
    }),
    knex('users').insert({
      id: 3,
      active: false,
      name: 'Guest User',
      username: 'guest',
      email: 'guest@gmail.com',
      password: '***REMOVED***' // guest
    }),
    knex('users').insert({
      id: 4,
      active: true,
      name: 'User with no Roles',
      username: 'noroles',
      email: 'noroles@gmail.com',
      password: '***REMOVED***' // guest
    })
  ])
    .then(() => {
      return Promise.all([
        knex('roles').insert({
          id: 1,
          name: 'admin',
          description: 'administrator'
        }),
        knex('roles').insert({
          id: 2,
          name: 'user',
          description: 'registered user'
        }),
        knex('roles').insert({
          id: 3,
          name: 'guest',
          description: 'guest user'
        })
      ])
    })
    .then(() => {
      return Promise.all([
        knex('users_roles').insert({
          user_id: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
          role_id: 1
        }),
        knex('users_roles').insert({
          user_id: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
          role_id: 2
        }),
        knex('users_roles').insert({
          user_id: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
          role_id: 3
        }),
        knex('users_roles').insert({
          userId: '61c71131-0ab9-4469-9398-3a8b24f94c13',
          role_id: 2
        }),
        knex('users_roles').insert({
          userId: '61c71131-0ab9-4469-9398-3a8b24f94c13',
          role_id: 3
        }),
        knex('users_roles').insert({
          userId: '80cc2c2a-c00b-4b3d-8fa5-bd3de6dbb28e',
          role_id: 3
        })
      ])
    })
}
