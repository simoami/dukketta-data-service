import { Model } from 'objection'
import BaseModel, { mergeSchemas } from './BaseModel'

export default class Identity extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'identities'
  static searchFields = ['username', 'email']
  static SORT_ORDER = [{ field: 'sortOrder', order: 'asc' }, { field: 'createdAt', order: 'desc' }]

  static isPublic = false

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['email', 'username'],

    properties: {
      id: { type: 'integer' },
      userId: { type: 'string', maxLength: 36 },
      username: { type: 'string', maxLength: 64 },
      email: { type: 'string', maxLength: 128 },
      emailVerified: { type: 'boolean', default: false },
      password: { type: 'string', maxLength: 255 },
      phoneVerified: { type: 'boolean', default: false },
      verificationToken: { type: ['string', null] },
      lastLogin: { type: ['string', null], format: 'date-time' },
      lockoutSince: { type: ['string', null], format: 'date-time' },
      accessFailedCount: { type: 'integer', default: 0 }
    }
  })

  static relationMappings = {
    user: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'User',
      join: {
        from: 'identities.userId',
        to: 'users.id'
      }
    }
  }
}
