import BaseModel, { mergeSchemas } from './BaseModel'

export default class Group extends BaseModel {
  static LIMIT_DEFAULT = 100
  static tableName = 'groups'
  static searchFields = ['name', 'description']
  static SORT_ORDER = [{ field: 'sortOrder', order: 'asc' }, { field: 'createdAt', order: 'desc' }]

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['entityId', 'name'],

    properties: {
      entityId: { type: 'string', minLength: 36, maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 1024 },
      sortOrder: { type: 'integer', minimum: 0, default: 0 }
    }
  })

  static relationMappings = {
    flows: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Flow',
      join: {
        from: 'groups.id',
        to: 'flows.groupId'
      }
    },
    entity: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'Entity',
      join: {
        from: 'groups.entityId',
        to: 'entities.id'
      }
    },
    user: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'User',
      join: {
        from: 'groups.userId',
        to: 'users.id'
      }
    }
  }
}
