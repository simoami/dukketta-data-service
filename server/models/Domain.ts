import { RelationMappings } from 'objection'
import { BaseModel, mergeSchemas } from './BaseModel'

export interface Domain {
  id: number
  organizationId: number
  domain: string
  verificationCode?: string
  isVerified: boolean
}

export class Domain extends BaseModel {
  public static tableName = 'domains'
  public static isPublic = false
  static hashedFields: (keyof Domain)[] = ['organizationId']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['domain', 'organizationId', 'isVerified'],
    properties: {
      domain: { type: 'string' },
      verificationCode: { type: ['string', null] },
      isVerified: { type: 'boolean', default: false },
      organizationId: { type: 'integer' },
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
