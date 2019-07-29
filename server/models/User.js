import { Model } from 'objection'
import BaseModel, { mergeSchemas } from './BaseModel'

export default class User extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'users'
  static searchFields = ['firstName', 'lastName', 'username', 'email']
  static SORT_ORDER = [{ field: 'sortOrder', order: 'asc' }, { field: 'createdAt', order: 'desc' }]
  static softDelete = true

  static virtualAttributes = ['fullName']

  fullName() {
    return `${this.firstName} ${this.lastName}`
  }

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['firstName', 'lastName'],

    properties: {
      // username: { type: 'string', maxLength: 64 },
      // email: { type: 'string', maxLength: 128 },
      // password: { type: 'string', maxLength: 255 },
      firstName: { type: 'string', maxLength: 255 },
      lastName: { type: 'string', maxLength: 255 },
      active: { type: 'boolean', default: true },
      // emailVerified: { type: 'boolean', default: false },
      // verificationToken: { type: 'string' },
      title: { type: 'string', maxLength: 128 },
      phone: { type: 'string', maxLength: 128 },
      language: { type: 'string', enum: ['en', 'fr'] },
      sortOrder: { type: 'integer', minimum: 0, default: 0 }
    }
  })

  static relationMappings = {
    identity: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'Identity',
      join: {
        from: 'users.id',
        to: 'identities.userId'
      }
    },
    memberships: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Membership',
      join: {
        from: 'users.id',
        to: 'memberships.userId'
      }
    }
  }
}
