import { BaseModel, mergeSchemas } from './BaseModel'
import { Role } from './Role'
import { User } from './User'

export interface ProjectMembership {
  readonly id: number
  projectId: number
  membershipId: number
  roleId: number
  user?: User
  role?: Role
}

export class ProjectMembership extends BaseModel {
  public static LIMIT_DEFAULT = 10
  public static tableName = 'project_memberships'
  public static SORT_ORDER = [{ field: `project_memberships.createdAt`, order: 'desc' }]
  public static isPublic = false
  static hashedFields: (keyof ProjectMembership)[] = ['projectId', 'membershipId', 'roleId']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['projectId', 'membershipId', 'roleId'],

    properties: {
      id: { type: 'integer' },
      projectId: { type: 'integer' },
      membershipId: { type: 'integer' },
      roleId: { type: 'integer' },
    },
  })

  public static relationMappings = {
    user: {
      relation: BaseModel.HasOneThroughRelation,
      modelClass: 'User',
      join: {
        from: 'project_memberships.membershipId',
        through: {
          from: 'memberships.id',
          to: 'memberships.userId',
        },
        to: 'users.id',
      },
    },
    role: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'Role',
      join: {
        from: 'project_memberships.roleId',
        to: 'roles.id',
      },
    },
  }
}
