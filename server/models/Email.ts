import { RelationMappings } from 'objection'
import { BaseModel, mergeSchemas } from './BaseModel'

export interface Email {
  readonly id?: number
  userId: number
  email: string
  isVerified?: boolean
  isPrimary?: boolean
}

export class Email extends BaseModel {
  public static tableName = 'emails'
  public static isPublic = false
  public static searchFields = ['email']
  public static SORT_ORDER = [{ field: 'createdAt', order: 'asc' }]
  static hashedFields: (keyof Email)[] = ['userId']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['email'],

    properties: {
      userId: { type: 'integer' },
      email: { type: 'string', maxLength: 128 },
      isVerified: { type: 'boolean', default: false },
    },
  })

  public static relationMappings: RelationMappings = {
    user: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'User',
      join: {
        from: 'emails.userId',
        to: 'users.id',
      },
    },
  }
}
