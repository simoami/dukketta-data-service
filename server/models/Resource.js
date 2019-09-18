import BaseModel, { mergeSchemas } from './BaseModel'

export default class Resource extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'resources'
  static searchFields = ['name']
  static isPublic = false

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['name'],

    properties: {
      id: {
        type: 'integer'
      },
      name: {
        type: 'string'
      }
    }
  })

  static relationMappings = {
    permissions: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Permission',
      join: {
        from: 'permissions.resourceId',
        to: 'resources.id'
      }
    }
  }
}
