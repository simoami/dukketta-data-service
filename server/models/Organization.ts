import config from 'config'
import { BaseModel, mergeSchemas } from './BaseModel'
import { Membership } from './Membership'

export interface Organization {
  readonly id: number
  planId?: number
  name: string
  subdomain: string
  logoUrl?: string
  ipRestrictions?: string
  forceTwoFactor: boolean
  autoJoinDomain: boolean
  onlyAllowDomain: boolean
  currentPeriodEnds?: Date
  stripeSubscriptionId?: number
  stripeCustomerId?: number
  apiKey?: string
  active: boolean
  price: number
  maxProjects: number
  maxUsers: number
  maxForecastYears: number
  features?: string[]
  sortOrder: number
  memberships?: Membership[]
}

export class Organization extends BaseModel {
  public static LIMIT_DEFAULT = 10
  public static tableName = 'organizations'
  public static searchFields = ['name', 'subdomain']
  // static SORT_ORDER = [{ field: 'sortOrder', order: 'asc' }, { field: 'createdAt', order: 'desc' }]
  public static virtualAttributes = ['baseUrl']
  public static hidden = ['apiKey']
  static hashedFields: (keyof Organization)[] = ['planId']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['name', 'subdomain'],

    properties: {
      planId: { type: 'integer' },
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
      features: { type: 'array', default: [], items: { type: 'string' } },
      sortOrder: { type: 'integer', minimum: 0, default: 0 },
    },
  })

  public static relationMappings = {
    memberships: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Membership',
      join: {
        from: 'organizations.id',
        to: 'memberships.organizationId',
      },
    },
    plan: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'Plan',
      join: {
        from: 'organizations.planId',
        to: 'plans.id',
      },
    },
  }

  public get baseUrl() {
    return config.get<string>('frontendUrl').replace('{subdomain}', this.subdomain)
  }

  $formatDatabaseJson(json) {
    // convert back to db format before storage
    if ('features' in json) json.features = (json.features || []).join(',')
    json = super.$formatDatabaseJson(json)
    return json
  }
  $parseDatabaseJson(json) {
    json = super.$parseDatabaseJson(json)
    if ('features' in json) json.features = json.features ? String(json.features).split(',') : []
    return json
  }
}
