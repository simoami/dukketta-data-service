import TABLES from '../../lib/tables'

exports.seed = function(knex, Promise) {
  return Promise.all([
    knex(TABLES.PROJECTS).insert({
      id: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
      name: 'Test Project 1',
      description: 'This is a description',
      startPeriod: '2019-01-01',
      currency: 'usd',
      forecastYears: 1,
      fiscalStartMonth: 1,
      templateId: '',
      userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      sortOrder: 0
    }),
    knex(TABLES.PROJECTS).insert({
      id: '27449ed5-7a59-4376-a69c-13e8aabd51b1',
      name: 'Test Project 2',
      description: '',
      startPeriod: '2019-01-01',
      currency: 'usd',
      forecastYears: 1,
      fiscalStartMonth: 1,
      templateId: '',
      userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      sortOrder: 0
    }),
    knex(TABLES.PROJECTS).insert({
      id: '33c3c3ea-4632-4ef4-87ed-f99250b94656',
      name: 'Test Project 3',
      description: '',
      startPeriod: '2019-01-01',
      currency: 'usd',
      forecastYears: 1,
      fiscalStartMonth: 1,
      templateId: '',
      userId: '61c71131-0ab9-4469-9398-3a8b24f94c13',
      accountId: 'fd854230-b218-4710-9003-e85f9b650002',
      sortOrder: 0
    })
  ]).then(() => {
    return Promise.all([
      knex(TABLES.ENTITIES).insert({
        id: 'fd854230-b218-4710-9003-e85f9b658761',
        userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
        projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
        accountId: 'fd854230-b218-4710-9003-e85f9b650001',
        name: 'Test Entity 1',
        description: '',
        sortOrder: 0
      }),
      knex(TABLES.ENTITIES).insert({
        id: 'ce309fe5-e8d3-4fa4-814a-f5c291da70f4',
        userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
        projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
        accountId: 'fd854230-b218-4710-9003-e85f9b650001',
        name: 'Test Entity 2',
        description: ''
      }),
      knex(TABLES.ENTITIES).insert({
        id: 'e5241842-2252-4a8f-a264-13a2ab65b19a',
        userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
        projectId: '27449ed5-7a59-4376-a69c-13e8aabd51b1',
        accountId: 'fd854230-b218-4710-9003-e85f9b650001',
        name: 'Test Entity 3',
        description: ''
      }),
      knex(TABLES.ENTITIES).insert({
        id: '49e68d29-74ac-438a-aa36-c73b9354bfd0',
        userId: '61c71131-0ab9-4469-9398-3a8b24f94c13',
        projectId: '33c3c3ea-4632-4ef4-87ed-f99250b94656',
        accountId: 'fd854230-b218-4710-9003-e85f9b650002',
        name: 'Test Entity 4',
        description: '',
        sortOrder: 0
      })
    ])
  })
}
