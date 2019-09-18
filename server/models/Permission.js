import BaseModel, { mergeSchemas } from './BaseModel'

export default class Permission extends BaseModel {
  static tableName = 'permissions'
  static isPublic = false

  /**
   * JsonSchema getter merge role schema with super class schema
   * @static
   * @memberof Permission
   * @type {Object}
   * @property {string} name permission name
   * @property {string} type permission type (allow, deny)
   * @property {string} activity subject's activity
   * @property {string} subject subject of permission (entity, view, ..)
   */
  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['action', 'resourceId'],

    properties: {
      // name: { type: 'string' },
      // type: { type: 'string' },
      // activity: { type: 'string' },
      // subject: { type: 'string' },

      // subjectType: { type: 'string' },
      // subjectId: { type: 'string' },
      // resourceId: { type: 'string' },
      // action: { type: 'string' },
      // targetType: { type: 'string' },
      // targetId: { type: 'string' },

      id: {
        type: 'integer'
      },
      resourceId: {
        type: 'integer'
      }
    }
  })

  static relationMappings = {
    resource: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'Resource',
      join: {
        from: 'permissions.resourceId',
        to: 'resources.id'
      }
    },
    roles: {
      relation: BaseModel.ManyToManyRelation,
      modelClass: 'Role',
      join: {
        from: 'permissions.id',
        through: {
          from: 'roles_permissions.permissionId',
          to: 'roles_permissions.roleId'
        },
        to: 'roles.id'
      }
    }
  }
}
