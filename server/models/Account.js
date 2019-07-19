import config from 'config'
import BaseModel, { mergeSchemas } from './BaseModel'

export default class Account extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'accounts'
  static searchFields = ['name', 'subdomain']
  // static SORT_ORDER = [{ field: 'sortOrder', order: 'asc' }, { field: 'createdAt', order: 'desc' }]
  static virtualAttributes = ['baseUrl']

  get baseUrl() {
    return config.get('publicUrl').replace('{subdomain}', this.subdomain)
  }

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['userId', 'projectId', 'entityId', 'name'],

    properties: {
      planId: { type: 'string', maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      subdomain: { type: 'string', minLength: 1, maxLength: 128 },
      logoUrl: { type: 'string', minLength: 1, maxLength: 255 },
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
      sortOrder: { type: 'integer', minimum: 0, default: 0 }
    }
  })

  static relationMappings = {
    memberships: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Membership',
      join: {
        from: 'accounts.id',
        to: 'memberships.accountId'
      }
    },
    plan: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'Plan',
      join: {
        from: 'accounts.planId',
        to: 'plans.id'
      }
    }
  }
}
