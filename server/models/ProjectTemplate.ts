import { BaseModel, mergeSchemas } from './BaseModel'

export interface ProjectTemplate {
  readonly id: number
  name: string
  description?: string
  shared: boolean
  data: string
  sortOrder: number
  userId: number
  organizationId: number
  projectId?: number
}

export class ProjectTemplate extends BaseModel {
  public static LIMIT_DEFAULT = 10
  public static tableName = 'project_templates'

  public static searchFields = ['name', 'description']
  public static SORT_ORDER = [
    { field: 'sortOrder', order: 'asc' },
    { field: 'createdAt', order: 'desc' },
  ]

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['organizationId', 'userId', 'name', 'data'],

    properties: {
      userId: { type: 'integer' },
      organizationId: { type: 'integer' },
      projectId: { type: 'integer' },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 1024 },
      // startPeriod: { type: 'string' },
      // currency: { type: 'string', enum: ['usd', 'eur'], default: 'usd' },
      // forecastYears: { type: 'integer', minimum: 1, maximum: 10, default: 1 },
      // fiscalStartMonth: { type: 'integer', minimum: 1, maximum: 12, default: 1 },
      shared: { type: 'boolean', default: false },
      data: { type: 'string' },
      sortOrder: { type: 'integer', minimum: 0, default: 0 },
    },
  })
}
