import TABLES from '../../lib/tables'

exports.seed = function(knex, Promise) {
  return Promise.all([
    knex(TABLES.PROJECTS).insert({
      id: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
      name: 'Test Project 1',
      description: 'This is a description',
      startPeriod: '2019-01-01',
      currency: 'usd',
      forecastYears: 5,
      fiscalStartMonth: 1,
      templateId: '',
      public: true,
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
      public: true,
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
      public: false,
      userId: '61c71131-0ab9-4469-9398-3a8b24f94c13',
      accountId: 'fd854230-b218-4710-9003-e85f9b650002',
      sortOrder: 0
    })
  ])
    .then(() => {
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
    .then(() => {
      return Promise.all([
        knex(TABLES.GROUPS).insert({
          id: 'f624da6f-c0ce-484a-acf2-4e713e5ef072',
          userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
          projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
          entityId: 'fd854230-b218-4710-9003-e85f9b658761',
          accountId: 'fd854230-b218-4710-9003-e85f9b650001',
          name: 'Group 1',
          description: '',
          sortOrder: 0
        }),
        knex(TABLES.GROUPS).insert({
          id: 'd7bacf83-cc15-40c9-82da-7f2b6c5cdb34',
          userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
          projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
          entityId: 'fd854230-b218-4710-9003-e85f9b658761',
          accountId: 'fd854230-b218-4710-9003-e85f9b650001',
          name: 'Group 2',
          description: '',
          sortOrder: 0
        }),
        knex(TABLES.GROUPS).insert({
          id: 'fb2f7412-9e86-4a1b-9f3c-400f4c5f05ed',
          userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
          projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
          entityId: 'ce309fe5-e8d3-4fa4-814a-f5c291da70f4',
          accountId: 'fd854230-b218-4710-9003-e85f9b650001',
          name: 'Default',
          description: '',
          sortOrder: 0
        }),
        knex(TABLES.GROUPS).insert({
          id: 'b8132c3d-1bdb-417d-92c0-53366fac90c1',
          userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
          projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
          entityId: 'e5241842-2252-4a8f-a264-13a2ab65b19a',
          accountId: 'fd854230-b218-4710-9003-e85f9b650001',
          name: 'Default',
          description: '',
          sortOrder: 0
        }),
        knex(TABLES.GROUPS).insert({
          id: 'e08d8bba-2da7-45d5-9e8e-6dec57b9c0c2',
          userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
          projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
          entityId: '49e68d29-74ac-438a-aa36-c73b9354bfd0',
          accountId: 'fd854230-b218-4710-9003-e85f9b650001',
          name: 'Default',
          description: '',
          sortOrder: 0
        })
      ]).then(() => {
        return Promise.all([
          knex(TABLES.FLOWS).insert({
            id: '29101db5-ca57-4e13-946b-d7c0ce78e2d4',
            userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
            projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
            entityId: 'fd854230-b218-4710-9003-e85f9b658761',
            groupId: 'f624da6f-c0ce-484a-acf2-4e713e5ef072',
            accountId: 'fd854230-b218-4710-9003-e85f9b650001',
            name: 'Flow 1: Income',
            description: '',
            type: 'inflow',
            cashFlow: 'operating',
            profitLoss: 'direct',
            profitLossSubcategory: 'revenue',
            balanceSheet: 'equity',
            balanceSheetSubcategory: 'retained-earnings',
            pricing: {
              cash: [120],
              recognition: [120],
              invoice: [120]
            },
            forecast: {
              price: [120, 125, 130, 135, 140],
              quantity: [10, 10, 10, 10, 10]
            },
            loanData: null,
            disabled: false,
            startPeriod: 0,
            source: 'custom',
            sortOrder: 0
          }),
          knex(TABLES.FLOWS).insert({
            id: 'd8c18e16-2c6e-463c-91e4-8514e1cc84e5',
            userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
            projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
            entityId: 'fd854230-b218-4710-9003-e85f9b658761',
            groupId: 'd7bacf83-cc15-40c9-82da-7f2b6c5cdb34',
            accountId: 'fd854230-b218-4710-9003-e85f9b650001',
            name: 'Flow 2: Expense',
            description: '',
            type: 'outflow',
            cashFlow: 'operating',
            profitLoss: 'indirect',
            profitLossSubcategory: 'sga',
            balanceSheet: 'equity',
            balanceSheetSubcategory: 'retained-earnings',
            pricing: {
              cash: [120],
              recognition: [120],
              invoice: [120]
            },
            forecast: {
              price: [120, 125, 130, 135, 140],
              quantity: [10, 10, 10, 10, 10]
            },
            loanData: null,
            disabled: false,
            startPeriod: 0,
            source: 'custom',
            sortOrder: 0
          })
        ])
      })
    })
}
