import TABLES from '../../lib/tables'

exports.seed = async function(knex, Promise) {
  await Promise.all([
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
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      sortOrder: 0,
      createdAt: new Date(),
      createdBy: '0f2b8666-1669-46e8-8422-c759ebb7cdc7'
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
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      sortOrder: 0,
      createdAt: new Date(),
      createdBy: '0f2b8666-1669-46e8-8422-c759ebb7cdc7'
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
      accountId: 'fd854230-b218-4710-9003-e85f9b650002',
      sortOrder: 0,
      createdAt: new Date(),
      createdBy: '61c71131-0ab9-4469-9398-3a8b24f94c13'
    })
  ])
  await Promise.all([
    knex(TABLES.ENTITIES).insert({
      id: 'fd854230-b218-4710-9003-e85f9b658761',
      projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      name: 'Test Entity 1',
      description: '',
      sortOrder: 0
    }),
    knex(TABLES.ENTITIES).insert({
      id: 'ce309fe5-e8d3-4fa4-814a-f5c291da70f4',
      projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      name: 'Test Entity 2',
      description: '',
      sortOrder: 1
    }),
    knex(TABLES.ENTITIES).insert({
      id: 'e5241842-2252-4a8f-a264-13a2ab65b19a',
      projectId: '27449ed5-7a59-4376-a69c-13e8aabd51b1',
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      name: 'Test Entity 3',
      description: '',
      sortOrder: 0
    }),
    knex(TABLES.ENTITIES).insert({
      id: '49e68d29-74ac-438a-aa36-c73b9354bfd0',
      projectId: '33c3c3ea-4632-4ef4-87ed-f99250b94656',
      accountId: 'fd854230-b218-4710-9003-e85f9b650002',
      name: 'Test Entity 4',
      description: '',
      sortOrder: 0
    })
  ])
  await Promise.all([
    knex(TABLES.GROUPS).insert({
      id: 'f624da6f-c0ce-484a-acf2-4e713e5ef072',
      projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
      entityId: 'fd854230-b218-4710-9003-e85f9b658761',
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      name: 'Revenue Items',
      description: '',
      sortOrder: 0
    }),
    knex(TABLES.GROUPS).insert({
      id: 'd7bacf83-cc15-40c9-82da-7f2b6c5cdb34',
      projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
      entityId: 'fd854230-b218-4710-9003-e85f9b658761',
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      name: 'Expense Items',
      description: '',
      sortOrder: 1
    }),
    knex(TABLES.GROUPS).insert({
      id: 'fb2f7412-9e86-4a1b-9f3c-400f4c5f05ed',
      projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
      entityId: 'ce309fe5-e8d3-4fa4-814a-f5c291da70f4',
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      name: 'Loans',
      description: '',
      sortOrder: 0
    }),
    knex(TABLES.GROUPS).insert({
      id: 'b8132c3d-1bdb-417d-92c0-53366fac90c1',
      projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
      entityId: 'e5241842-2252-4a8f-a264-13a2ab65b19a',
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      name: 'Default',
      description: '',
      sortOrder: 0
    }),
    knex(TABLES.GROUPS).insert({
      id: 'e08d8bba-2da7-45d5-9e8e-6dec57b9c0c2',
      projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
      entityId: '49e68d29-74ac-438a-aa36-c73b9354bfd0',
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      name: 'Default',
      description: '',
      sortOrder: 0
    })
  ])
  await Promise.all([
    knex(TABLES.FLOWS).insert({
      id: '29101db5-ca57-4e13-946b-d7c0ce78e2d4',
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
      pricing: JSON.stringify({
        cash: [120],
        recognition: [120],
        invoice: [120]
      }),
      forecast: JSON.stringify({
        price: [120, 125, 130, 135, 140],
        quantity: [10, 10, 10, 10, 10]
      }),
      seasonality: JSON.stringify([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      loanData: null,
      disabled: false,
      startOffset: 0,
      source: 'custom',
      sortOrder: 0
    }),
    knex(TABLES.FLOWS).insert({
      id: 'd8c18e16-2c6e-463c-91e4-8514e1cc84e5',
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
      pricing: JSON.stringify({
        cash: [120],
        recognition: [120],
        invoice: [120]
      }),
      forecast: JSON.stringify({
        price: [120, 125, 130, 135, 140],
        quantity: [10, 10, 10, 10, 10]
      }),
      seasonality: JSON.stringify([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      loanData: null,
      disabled: false,
      startOffset: 0,
      source: 'custom',
      sortOrder: 0
    }),
    knex(TABLES.FLOWS).insert({
      id: '051aced7-a0ae-408b-b1f4-27edc18fadb1',
      projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
      entityId: 'ce309fe5-e8d3-4fa4-814a-f5c291da70f4',
      groupId: 'fb2f7412-9e86-4a1b-9f3c-400f4c5f05ed',
      accountId: 'fd854230-b218-4710-9003-e85f9b650001',
      name: 'Flow 3: Loan',
      description: '',
      type: 'loan',
      cashFlow: 'financing',
      profitLoss: 'none',
      profitLossSubcategory: null,
      balanceSheet: 'liabilities',
      balanceSheetSubcategory: 'debt',
      pricing: JSON.stringify({
        cash: [],
        recognition: [],
        invoice: []
      }),
      forecast: JSON.stringify({
        price: [],
        quantity: [1]
      }),
      seasonality: JSON.stringify([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      loanData: JSON.stringify({
        compoundFrequency: 12,
        extraPayment: 0,
        finalAmount: 0,
        interestOnlyPeriod: 0,
        interestRate: 6,
        loanAmount: 1000,
        loanTerm: 60,
        loanType: 'simple',
        paymentsPerYear: 4
      }),
      disabled: false,
      startOffset: 0,
      source: 'custom',
      sortOrder: 0
    })
  ])
  // Add owners
  await knex(TABLES.PROJECT_MEMBERSHIPS).insert({
    id: 1,
    projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
    membershipId: '1', // Member Admin at Dukketta account
    roleId: '4' // Project owner
  })
  await knex(TABLES.PROJECT_MEMBERSHIPS).insert({
    id: 2,
    projectId: 'b2fa059b-c9ff-4e75-ae3a-3750e04348ec',
    membershipId: '3', // Member Test at Dukketta account
    roleId: '5' // Collaborator
  })
  await knex(TABLES.PROJECT_MEMBERSHIPS).insert({
    id: 3,
    projectId: '27449ed5-7a59-4376-a69c-13e8aabd51b1',
    membershipId: '1', // Member Admin at Dukketta account
    roleId: '4' // Project owner
  })
  await knex(TABLES.PROJECT_MEMBERSHIPS).insert({
    id: 4,
    projectId: '33c3c3ea-4632-4ef4-87ed-f99250b94656',
    membershipId: '4', // Member Test at Northwind account
    roleId: '4' // Project owner
  })
}
