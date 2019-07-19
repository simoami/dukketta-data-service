import BaseModel, { mergeSchemas } from './BaseModel'

export default class Flow extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'flows'
  static searchFields = ['name', 'description']
  static SORT_ORDER = [{ field: 'sortOrder', order: 'asc' }, { field: 'createdAt', order: 'desc' }]

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: [
      'userId',
      'projectId',
      'entityId',
      'groupId',
      'name',
      'type',
      'cashFlow',
      'profitLoss',
      'balanceSheet'
    ],

    properties: {
      userId: { type: 'string', maxLength: 36 },
      projectId: { type: 'string', minLength: 36, maxLength: 36 },
      entityId: { type: 'string', minLength: 36, maxLength: 36 },
      groupId: { type: 'string', minLength: 36, maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 1024 },
      type: { type: 'string', enum: ['inflow', 'outflow', 'loan'] },
      cashFlow: { type: 'string', enum: ['operating', 'investing', 'financing'] },
      profitLoss: {
        type: 'string',
        enum: ['direct', 'indirect', 'taxes', 'dividends', 'none']
      },
      profitLossSubcategory: {
        type: 'string',
        enum: [
          '',
          'revenue',
          'cogs',
          'sga',
          'unusual-income',
          'unusual-expense',
          'other-income',
          'other-expense',
          'interest-income',
          'interest-expense',
          'taxes-operating',
          'taxes-financing',
          'taxes-investing',
          'dividends',
          'depreciation'
        ]
      },
      balanceSheet: { type: 'string', enum: ['assets', 'liabilities', 'equity'] },
      balanceSheetSubcategory: {
        type: 'string',
        enum: [
          '',
          'cash',
          'receivables',
          'prepaid-expenses',
          'accrued-income',
          'inventory',
          'securities',
          'other-assets',
          'accrued-expenses',
          'payables',
          'unearned-income',
          'debt',
          'other-liabilities',
          'retained-earnings',
          'other-equity',
          'funding'
        ]
      },
      startPeriod: { type: 'integer', default: 0 },
      disabled: { type: 'boolean', default: false },
      pricing: {
        type: 'object',
        properties: {
          cash: {
            type: 'array',
            items: { type: 'number', minimum: 0 }
          },
          recognition: {
            type: 'array',
            items: { type: 'number', minimum: 0 }
          },
          invoice: {
            type: 'array',
            items: { type: 'number', minimum: 0 }
          }
        },
        default: {
          cash: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          recognition: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          invoice: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
        }
      },
      forecast: {
        type: 'object',
        properties: {
          price: {
            type: 'array',
            items: { type: 'number', minimum: 0 }
          },
          quantity: {
            type: 'array',
            items: { type: 'number', minimum: 0 }
          }
        },
        default: { price: [], quantity: [] }
      },
      seasonality: {
        type: ['array'],
        items: { type: 'number', minimum: 0, maximum: 100 },
        default: [
          100 / 12,
          100 / 12,
          100 / 12,
          100 / 12,
          100 / 12,
          100 / 12,
          100 / 12,
          100 / 12,
          100 / 12,
          100 / 12,
          100 / 12,
          100 / 12
        ]
      },
      loanData: {
        oneOf: [
          { type: 'null' },
          {
            type: 'object',
            properties: {
              loanType: { type: 'string', enum: ['simple'], default: 'simple' },
              loanAmount: { type: 'number', minimum: 0, default: 0 },
              loanTerm: { type: 'integer', minimum: 0, default: 0 },
              interestRate: { type: 'number', minimum: 0, default: 0 },
              paymentsPerYear: { type: 'number', minimum: 0, default: 12 },
              compoundFrequency: { type: 'number', minimum: 0, default: 12 },
              extraPayment: { type: 'number', minimum: 0, default: 0 },
              finalAmount: { type: 'number', minimum: 0, default: 0 },
              interestOnlyPeriod: { type: 'integer', minimum: 0, default: 0 }
            }
          }
        ]
      },
      source: { type: 'string', maxLength: 255, default: 'system' },
      sortOrder: { type: 'integer', minimum: 0, default: 0 }
    }
  })

  static relationMappings = {
    group: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'Group',
      join: {
        from: 'flows.groupId',
        to: 'groups.id'
      }
    },
    entity: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'Entity',
      join: {
        from: 'flows.entityId',
        to: 'entities.id'
      }
    },
    project: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'Project',
      join: {
        from: 'flows.projectId',
        to: 'projects.id'
      }
    },
    user: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'User',
      join: {
        from: 'flows.userId',
        to: 'users.id'
      }
    }
  }
}
