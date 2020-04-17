import { RelationMappings } from 'objection'
import { BaseModel, mergeSchemas } from './BaseModel'

export interface ApiKey {
  id: number
  name?: string
  active: boolean
  jwtApiKey?: string
  scopes?: string
  organizationId: number
  ipRestrictions?: string
  referrerRestrictions?: string
  expiresAt?: string
}

export class ApiKey extends BaseModel {
  public static tableName = 'api_keys'
  static hashedFields: (keyof ApiKey)[] = ['organizationId']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['organizationId', 'name', 'jwtApiKey', 'scopes'],

    properties: {
      name: { type: 'string' },
      active: { type: 'boolean', default: true },
      jwtApiKey: { type: 'string' },
      scopes: { type: 'string' },
      organizationId: { type: 'integer' },
      ipRestrictions: { type: 'string' },
      referrerRestrictions: { type: 'string' },
      expiresAt: { type: ['string', null], format: 'date-time' },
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
