import { BaseModel, mergeSchemas } from './BaseModel'

export interface Plan {
  readonly id: number
  name: string
  slug: string
  stripePlanId?: string
  stripeCustomerId?: string
  interval: 'day' | 'week' | 'month' | 'year'
  intervalCount: string
  active: boolean
  amount: number
  currency: string
  trialPeriodDays: number
  maxProjects: number
  maxUsers: number
  maxForecastYears: number
  maxFlows: number
  features: string[]
  sortOrder: number
  createdAt?: Date
  updatedAt?: Date
}

export class Plan extends BaseModel {
  public static LIMIT_DEFAULT = 10
  public static tableName = 'plans'
  public static searchFields = ['name', 'nickname']
  public static hidden = ['slug']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['name', 'slug'],

    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
      slug: { type: 'string', minLength: 1, maxLength: 128 },
      stripePlanId: { type: 'string' },
      stripeCustomerId: { type: 'string' },
      interval: { type: 'string', enum: ['day', 'week', 'month', 'year'], default: 'month' },
      intervalCount: { type: 'integer', default: 1 },
      active: { type: 'boolean', default: true },
      amount: { type: 'float', default: 0 },
      currency: { type: 'string', default: 'usd' },
      trialPeriodDays: { type: 'integer', default: 0 },
      maxProjects: { type: 'integer', default: 0 },
      maxUsers: { type: 'integer', default: 0 },
      maxForecastYears: { type: 'integer', default: 0 },
      maxFlows: { type: 'integer', default: 0 },
      features: { type: 'array', default: [], items: { type: 'string' } },
      sortOrder: { type: 'integer', minimum: 0, default: 0 },
    },
  })

  public static relationMappings = {}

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
