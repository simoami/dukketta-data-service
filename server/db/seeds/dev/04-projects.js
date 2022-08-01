import TABLES from '../../lib/tables'
import { resetSequences } from '../../lib/helpers'

exports.seed = async function(knex) {
  await knex(TABLES.PROJECTS).insert({
    id: 1,
    name: 'Test Project 1',
    description: 'This is a description',
    startPeriod: '2019-01-01',
    currency: 'usd',
    forecastYears: 5,
    fiscalStartMonth: 1,
    templateId: null,
    visibility: 'team',
    organizationId: 1,
    sortOrder: 0,
    createdAt: new Date(),
  })
  await knex(TABLES.PROJECTS).insert({
    id: 2,
    name: 'Test Project 2',
    description: '',
    startPeriod: '2019-01-01',
    currency: 'usd',
    forecastYears: 1,
    fiscalStartMonth: 1,
    templateId: null,
    visibility: 'team',
    organizationId: 1,
    sortOrder: 0,
    createdAt: new Date(),
  })
  await knex(TABLES.PROJECTS).insert({
    id: 3,
    name: 'Test Project 3',
    description: '',
    startPeriod: '2019-01-01',
    currency: 'usd',
    forecastYears: 1,
    fiscalStartMonth: 1,
    templateId: null,
    visibility: 'private',
    organizationId: 2,
    sortOrder: 0,
    createdAt: new Date(),
  })
  await knex(TABLES.ENTITIES).insert({
    id: 1,
    projectId: 1,
    organizationId: 1,
    name: 'Test Entity 1',
    description: '',
    sortOrder: 0,
  })
  await knex(TABLES.ENTITIES).insert({
    id: 2,
    projectId: 1,
    organizationId: 1,
    name: 'Test Entity 2',
    description: '',
    sortOrder: 1,
  })
  await knex(TABLES.ENTITIES).insert({
    id: 3,
    projectId: 2,
    organizationId: 1,
    name: 'Test Entity 3',
    description: '',
    sortOrder: 0,
  })
  await knex(TABLES.ENTITIES).insert({
    id: 4,
    projectId: 3,
    organizationId: 2,
    name: 'Test Entity 4',
    description: '',
    sortOrder: 0,
  })
  await knex(TABLES.GROUPS).insert({
    id: 1,
    entityId: 1,
    organizationId: 1,
    name: 'Revenue Items',
    description: '',
    sortOrder: 0,
  })
  await knex(TABLES.GROUPS).insert({
    id: 2,
    entityId: 1,
    organizationId: 1,
    name: 'Expense Items',
    description: '',
    sortOrder: 1,
  })
  await knex(TABLES.GROUPS).insert({
    id: 3,
    entityId: 2,
    organizationId: 1,
    name: 'Loans',
    description: '',
    sortOrder: 0,
  })
  await knex(TABLES.GROUPS).insert({
    id: 4,
    entityId: 3,
    organizationId: 1,
    name: 'Default',
    description: '',
    sortOrder: 0,
  })
  await knex(TABLES.GROUPS).insert({
    id: 5,
    entityId: 4,
    organizationId: 1,
    name: 'Default',
    description: '',
    sortOrder: 0,
  })
  await knex(TABLES.FLOWS).insert({
    id: 1,
    groupId: 1,
    organizationId: 1,
    name: 'Flow 1: Income',
    description: '',
    type: 'inflow',
    cashFlow: 'operating',
    profitLoss: 'direct',
    profitLossSubcategory: 'revenue',
    balanceSheet: 'equity',
    balanceSheetSubcategory: 'retained-earnings',
    pricing: JSON.stringify({
      cash: [120, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      recognition: [120, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      invoice: [120, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    }),
    forecast: JSON.stringify({
      price: [120, 125, 130, 135, 140],
      quantity: [10, 10, 10, 10, 10],
    }),
    seasonality: JSON.stringify([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    loanData: null,
    disabled: false,
    startOffset: 0,
    source: 'custom',
    sortOrder: 0,
  })
  await knex(TABLES.FLOWS).insert({
    id: 2,
    groupId: 2,
    organizationId: 1,
    name: 'Flow 2: Expense',
    description: '',
    type: 'outflow',
    cashFlow: 'operating',
    profitLoss: 'indirect',
    profitLossSubcategory: 'sga',
    balanceSheet: 'equity',
    balanceSheetSubcategory: 'retained-earnings',
    pricing: JSON.stringify({
      cash: [120, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      recognition: [120, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      invoice: [120, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    }),
    forecast: JSON.stringify({
      price: [120, 125, 130, 135, 140],
      quantity: [10, 10, 10, 10, 10],
    }),
    seasonality: JSON.stringify([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    loanData: null,
    disabled: false,
    startOffset: 0,
    source: 'custom',
    sortOrder: 0,
  })
  await knex(TABLES.FLOWS).insert({
    id: 3,
    groupId: 3,
    organizationId: 1,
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
      invoice: [],
    }),
    forecast: JSON.stringify({
      price: [],
      quantity: [1],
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
      paymentsPerYear: 4,
    }),
    disabled: false,
    startOffset: 0,
    source: 'custom',
    sortOrder: 0,
  })
  // Add owners
  await knex(TABLES.PROJECT_MEMBERSHIPS).insert({
    projectId: 1,
    membershipId: 1, // Member Admin at Dukketta account
    roleId: 4, // Project owner
  })
  await knex(TABLES.PROJECT_MEMBERSHIPS).insert({
    projectId: 1,
    membershipId: 3, // Member Test at Dukketta account
    roleId: 5, // Collaborator
  })
  await knex(TABLES.PROJECT_MEMBERSHIPS).insert({
    projectId: 2,
    membershipId: 1, // Member Admin at Dukketta account
    roleId: 4, // Project owner
  })
  await knex(TABLES.PROJECT_MEMBERSHIPS).insert({
    projectId: 3,
    membershipId: 4, // Member Test at Northwind account
    roleId: 4, // Project owner
  })

  await resetSequences(knex)
}
