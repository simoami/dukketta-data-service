import { BaseModel, mergeSchemas } from './BaseModel'
import { Group } from './Group'
import { User } from './User'

interface FlowPricing {
  cash: number[]
  recognition: number[]
  invoice: number[]
}
interface FlowForecast {
  price: number[]
  quantity: number[]
}

type ProfitLossSubcategory =
  | ''
  | 'revenue'
  | 'cogs'
  | 'sga'
  | 'unusual-income'
  | 'unusual-expense'
  | 'other-income'
  | 'other-expense'
  | 'interest-income'
  | 'interest-expense'
  | 'taxes-operating'
  | 'taxes-financing'
  | 'taxes-investing'
  | 'dividends'
  | 'depreciation'

type BalanceSheetSubcategory =
  | ''
  | 'cash'
  | 'receivables'
  | 'prepaid-expenses'
  | 'accrued-income'
  | 'inventory'
  | 'securities'
  | 'other-assets'
  | 'accrued-expenses'
  | 'payables'
  | 'unearned-income'
  | 'debt'
  | 'other-liabilities'
  | 'retained-earnings'
  | 'other-equity'
  | 'funding'

export interface Flow {
  readonly id: number
  name: string
  description?: string
  groupId: number
  organizationId: number
  type: 'inflow' | 'outflow' | 'loan'
  cashFlow: 'operating' | 'investing' | 'financing'
  profitLoss: 'direct' | 'indirect' | 'taxes' | 'dividends' | 'none'
  profitLossSubcategory: ProfitLossSubcategory

  balanceSheet: 'assets' | 'liabilities' | 'equity'
  balanceSheetSubcategory: BalanceSheetSubcategory
  startOffset: number
  disabled: boolean
  pricing: FlowPricing
  forecast: FlowForecast
  seasonality: number[]
  loanData: object
  source: string
  sortOrder: number
  group?: Group
  user?: User
}

export class Flow extends BaseModel {
  public static LIMIT_DEFAULT = 100
  public static tableName = 'flows'
  public static searchFields = ['name', 'description']
  public static SORT_ORDER = [
    { field: 'sortOrder', order: 'asc' },
    { field: 'createdAt', order: 'desc' },
  ]
  static hashedFields: (keyof Flow)[] = ['groupId', 'organizationId']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['groupId', 'name', 'type', 'cashFlow', 'profitLoss', 'balanceSheet'],

    properties: {
      groupId: { type: 'integer' },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 1024 },
      type: { type: 'string', enum: ['inflow', 'outflow', 'loan'] },
      cashFlow: { type: 'string', enum: ['operating', 'investing', 'financing'] },
      profitLoss: {
        type: 'string',
        enum: ['direct', 'indirect', 'taxes', 'dividends', 'none'],
      },
      profitLossSubcategory: {
        type: ['string', null],
        enum: [
          null,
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
          'depreciation',
        ],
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
          'funding',
        ],
      },
      startOffset: { type: 'integer', default: 0 },
      disabled: { type: 'boolean', default: false },
      pricing: {
        type: 'object',
        properties: {
          cash: {
            type: 'array',
            items: { type: 'number', minimum: 0 },
          },
          recognition: {
            type: 'array',
            items: { type: 'number', minimum: 0 },
          },
          invoice: {
            type: 'array',
            items: { type: 'number', minimum: 0 },
          },
        },
        default: {
          cash: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          recognition: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          invoice: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        },
      },
      forecast: {
        type: 'object',
        properties: {
          price: {
            type: 'array',
            items: { type: 'number', minimum: 0 },
          },
          quantity: {
            type: 'array',
            items: { type: 'number', minimum: 0 },
          },
        },
        default: { price: [], quantity: [] },
      },
      seasonality: {
        type: ['array'],
        items: { type: 'number', minimum: 0, maximum: 100 },
        default: [100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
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
              interestOnlyPeriod: { type: 'integer', minimum: 0, default: 0 },
            },
          },
        ],
      },
      source: { type: 'string', maxLength: 255, default: 'system' },
      sortOrder: { type: 'integer', minimum: 0, default: 0 },
    },
  })

  public static relationMappings = {
    group: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'Group',
      join: {
        from: 'flows.groupId',
        to: 'groups.id',
      },
    },
    user: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'User',
      join: {
        from: 'flows.userId',
        to: 'users.id',
      },
    },
  }
  startOffset: number
}
