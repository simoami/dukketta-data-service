import { BaseModel, mergeSchemas } from './BaseModel'
import { Permission } from './Permission'

export interface Role {
  readonly id: number
  name: string
  description?: string
  scope: 'user' | 'project'
  slug: string
  accountId?: string
  permissions?: Permission[]
}

export const scopes = {
  USER: 'user',
  PROJECT: 'project',
}

export class Role extends BaseModel {
  public static LIMIT_DEFAULT = 10
  public static tableName = 'roles'
  public static searchFields = ['name', 'description']
  public static isPublic = false

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['name', 'slug', 'scope'],

    properties: {
      id: {
        type: 'integer',
      },
      name: {
        type: 'string',
        minLength: 3,
        maxLength: 16,
      },
      description: { type: ['string', null], maxLength: 1024 },
      slug: { type: 'string', maxLength: 255 },
      scope: {
        type: 'string',
        enum: [scopes.USER, scopes.PROJECT],
        default: scopes.USER,
      },
    },
  })

  public static relationMappings = {
    users: {
      relation: BaseModel.ManyToManyRelation,
      modelClass: 'User',
      join: {
        from: 'roles.id',
        // ManyToMany relation needs `through` object to describe the join table
        through: {
          from: 'users_roles.roleId',
          to: 'users_roles.userId',
        },
        to: 'users.id',
      },
    },
    permissions: {
      relation: BaseModel.ManyToManyRelation,
      modelClass: Permission,
      join: {
        from: 'roles.id',
        through: {
          from: 'roles_permissions.roleId',
          to: 'roles_permissions.permissionId',
        },
        to: 'permissions.id',
      },
    },
  }
}
