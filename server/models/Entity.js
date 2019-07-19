import BaseModel, { mergeSchemas } from './BaseModel'

export default class Entity extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'entities'
  static searchFields = ['name', 'description']
  static SORT_ORDER = [{ field: 'sortOrder', order: 'asc' }, { field: 'createdAt', order: 'desc' }]

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['userId', 'projectId', 'name'],

    properties: {
      userId: { type: 'string', maxLength: 36 },
      projectId: { type: 'string', minLength: 36, maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 1024 },
      sortOrder: { type: 'integer', minimum: 0, default: 0 }
    }
  })

  static relationMappings = {
    groups: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Group',
      join: {
        from: 'entities.id',
        to: 'groups.entityId'
      }
    },
    project: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'Project',
      join: {
        from: 'entities.projectId',
        to: 'projects.id'
      }
    },
    user: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'User',
      join: {
        from: 'entities.userId',
        to: 'users.id'
      }
    }
  }
}
