import { RelationMappings } from 'objection'
import { BaseModel, mergeSchemas } from './BaseModel'

export interface Domain {
  id: number
  organizationId: string
  domain: string
  verificationCode?: string
  isVerified: boolean
}

export class Domain extends BaseModel {
  public static tableName = 'domains'
  public static isPublic = false
  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['domain', 'organizationId', 'isVerified'],
    properties: {
      domain: { type: 'string' },
      verificationCode: { type: ['string', null] },
      isVerified: { type: 'boolean', default: false },
    },
  })

  public static relationMappings: RelationMappings = {
    organization: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'Organization',
      join: {
        from: 'domains.organizationId',
        to: 'organizations.id',
      },
    },
  }
}
