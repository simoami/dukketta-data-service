import config from 'config'
import { BaseModel, mergeSchemas } from './BaseModel'
import { Membership } from './Membership'

export interface Organization {
  readonly id: string
  planId?: string
  name: string
  subdomain: string
  logoUrl?: string
  ipRestrictions?: string
  forceTwoFactor: boolean
  autoJoinDomain: boolean
  onlyAllowDomain: boolean
  currentPeriodEnds?: Date
  stripeSubscriptionId?: string
  stripeCustomerId?: string
  apiKey?: string
  active: boolean
  price: number
  maxProjects: number
  maxUsers: number
  maxForecastYears: number
  features?: string
  sortOrder: number
  memberships?: Membership[]
}

export class Organization extends BaseModel {
  public static LIMIT_DEFAULT = 10
  public static tableName = 'accounts'
  public static searchFields = ['name', 'subdomain']
  // static SORT_ORDER = [{ field: 'sortOrder', order: 'asc' }, { field: 'createdAt', order: 'desc' }]
  public static virtualAttributes = ['baseUrl']
  public static hidden = ['apiKey']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['name', 'subdomain'],

    properties: {
      planId: { type: 'string', maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      subdomain: { type: 'string', minLength: 1, maxLength: 128 },
      logoUrl: { type: 'string', minLength: 1, maxLength: 255 },
      ipRestrictions: { type: 'string' },
      forceTwoFactor: { type: 'boolean', default: false },
      autoJoinDomain: { type: 'boolean', default: false },
      onlyAllowDomain: { type: 'boolean', default: false },
      currentPeriodEnds: { type: ['date', null] },
      stripeSubscriptionId: { type: 'string' },
      stripeCustomerId: { type: 'string' },
      apiKey: { type: 'string' },
      active: { type: 'boolean' },
      price: { type: 'float', default: 0 },
      maxProjects: { type: 'integer', default: 0 },
      maxUsers: { type: 'integer', default: 0 },
      maxForecastYears: { type: 'integer', default: 0 },
      features: { type: 'json', default: [] },
      sortOrder: { type: 'integer', minimum: 0, default: 0 },
    },
  })

  public static relationMappings = {
    memberships: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Membership',
      join: {
        from: 'accounts.id',
        to: 'memberships.accountId',
      },
    },
    plan: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'Plan',
      join: {
        from: 'accounts.planId',
        to: 'plans.id',
      },
    },
  }

  public baseUrl() {
    return config.get<string>('frontendUrl').replace('{subdomain}', this.subdomain)
  }
}
