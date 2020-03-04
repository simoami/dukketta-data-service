import { RelationMappings } from 'objection'
import { BaseModel, mergeSchemas } from './BaseModel'

export interface ApiKey {
  id: number
  name?: string
  description?: string
  jwtApiKey?: string
  scopes?: string
  organizationId: string
  ipRestrictions?: string
  referrerRestrictions?: string
  expiresAt?: Date
}

export class ApiKey extends BaseModel {
  public static tableName = 'api-keys'

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['organizationId'],

    properties: {
      name: { type: 'string' },
      description: { type: 'string' },
      jwtApiKey: { type: 'string' },
      scopes: { type: 'string' },
      organizationId: { type: 'string' },
      ipRestrictions: { type: 'string' },
      referrerRestrictions: { type: 'string' },
      expiresAt: { type: 'date' },
    },
  })

  public static relationMappings: RelationMappings = {
    organization: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'Organization',
      join: {
        from: 'api-keys.organizationId',
        to: 'organizations.id',
      },
    },
  }
}
