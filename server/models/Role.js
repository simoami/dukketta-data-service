import BaseModel, { mergeSchemas } from './BaseModel'

export const scopes = {
  USER: 'user',
  PROJECT: 'project'
}

export default class Role extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'roles'
  static searchFields = ['name', 'description']
  static isPublic = false

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['name'],

    properties: {
      id: {
        type: 'integer'
      },
      name: {
        type: 'string',
        minLength: 3,
        maxLength: 16
      },
      description: { type: ['string', null], maxLength: 1024 },
      scope: {
        type: 'string',
        enum: [scopes.USER, scopes.PROJECT],
        default: scopes.USER
      }
    }
  })

  static relationMappings = {
    users: {
      relation: BaseModel.ManyToManyRelation,
      modelClass: 'User',
      join: {
        from: 'roles.id',
        // ManyToMany relation needs `through` object to describe the join table
        through: {
          from: 'users_roles.roleId',
          to: 'users_roles.userId'
        },
        to: 'users.id'
      }
    },
    permissions: {
      relation: BaseModel.ManyToManyRelation,
      modelClass: 'Permission',
      join: {
        from: 'roles.id',
        through: {
          from: 'roles_permissions.roleId',
          to: 'roles_permissions.permissionId'
        },
        to: 'permissions.id'
      }
    }
  }
}
