import { RelationMappings } from 'objection'
import { BaseModel, mergeSchemas } from './BaseModel'

export interface Identity {
  readonly id: number
  userId?: number
  type: string
  identityId: number
  loginName: string
}

export class Identity extends BaseModel {
  public static tableName = 'identities'
  public static SORT_ORDER = [
    { field: 'sortOrder', order: 'asc' },
    { field: 'createdAt', order: 'desc' },
  ]
  static hashedFields: (keyof Identity)[] = ['userId']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['type', 'identityId', 'loginName'],

    properties: {
      id: { type: 'integer' },
      userId: { type: 'integer' },
      type: { type: 'string', maxLength: 255 },
      identityId: { type: 'string', maxLength: 255 },
      loginName: { type: 'string', maxLength: 255 },
    },
  })

  public static relationMappings: RelationMappings = {
    user: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'User',
      join: {
        from: 'identities.userId',
        to: 'users.id',
      },
    },
  }
}
