import { Model } from 'objection'
import BaseModel, { mergeSchemas } from './BaseModel'

export default class ProjectTemplate extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'projectTemplates'

  static searchFields = ['name', 'description']
  static SORT_ORDER = [{ field: 'sortOrder', order: 'asc' }, { field: 'createdAt', order: 'desc' }]

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['accountId', 'userId', 'name', 'data'],

    properties: {
      userId: { type: 'string', maxLength: 36 },
      accountId: { type: 'string', maxLength: 36 },
      projectId: { type: 'string', maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 1024 },
      // startPeriod: { type: 'date' },
      // currency: { type: 'string', enum: ['usd', 'eur'], default: 'usd' },
      // forecastYears: { type: 'integer', minimum: 1, maximum: 10, default: 1 },
      // fiscalStartMonth: { type: 'integer', minimum: 1, maximum: 12, default: 1 },
      shared: { type: 'boolean', default: false },
      data: { type: 'string' },
      sortOrder: { type: 'integer', minimum: 0, default: 0 }
    }
  })
}
