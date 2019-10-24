import BaseModel, { mergeSchemas } from './BaseModel'

export default class ProjectMembership extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'project_memberships'
  static SORT_ORDER = [{ field: `project_memberships.createdAt`, order: 'desc' }]

  static isPublic = false
  static hasAudit = true

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['projectId', 'membershipId', 'roleId'],

    properties: {
      id: { type: 'integer' },
      projectId: { type: 'string', maxLength: 36 },
      membershipId: { type: 'number' },
      roleId: { type: 'number' }
    }
  })

  static relationMappings = {
    user: {
      relation: BaseModel.HasOneThroughRelation,
      modelClass: 'User',
      join: {
        from: 'project_memberships.membershipId',
        through: {
          from: 'memberships.id',
          to: 'memberships.userId'
        },
        to: 'users.id'
      }
    },
    role: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'Role',
      join: {
        from: 'project_memberships.roleId',
        to: 'roles.id'
      }
    }
  }
}
