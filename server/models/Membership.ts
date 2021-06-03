import { MembershipRole } from '@lib/enums'
import { BaseModel, mergeSchemas } from './BaseModel'
import { Role } from './Role'
import { User } from './User'
import { Organization } from './Organization'

export interface Membership {
  readonly id: number
  organizationId: number
  userId?: number
  roleId: number
  accountEmail?: string
  accountPhone?: string
  // activationKey?: string
  accepted: boolean
  grantRoleOnNewProjects: boolean
  role: Role
  user?: User
  organization?: Organization
}

export class Membership extends BaseModel {
  public static LIMIT_DEFAULT = 100
  public static tableName = 'memberships'
  static SORT_ORDER = [{ field: 'createdAt', order: 'asc' }]
  public static softDeletes = true
  public static isPublic = false
  public static hidden = ['activationKey']
  static hashedFields: (keyof Membership)[] = ['userId', 'organizationId', 'roleId']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['organizationId'],

    properties: {
      id: { type: 'integer' },
      organizationId: { type: 'integer' },
      userId: { type: 'integer' },
      roleId: { type: 'integer', maxLength: 36 },
      // accountEmail: { type: 'string', maxLength: 255 },
      // accountPhone: { type: 'string', maxLength: 255 },
      // activationKey: { type: 'string', maxLength: 1024 },
      accepted: { type: 'boolean', default: false },
      grantRoleOnNewProjects: { type: 'boolean', default: false },
    },
  })

  public static relationMappings = {
    role: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'Role',
      join: {
        from: 'memberships.roleId',
        to: 'roles.id',
      },
    },
    // projectRole: {
    //   relation: BaseModel.HasOneThroughRelation,
    //   modelClass: 'Role',
    //   join: {
    //     from: 'memberships.id',
    //     through: {
    //       from: 'projects_memberships_roles.membershipId',
    //       to: 'projects_memberships_roles.roleId'
    //     },
    //     to: 'roles.id'
    //   }
    // },
    user: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'User',
      join: {
        from: 'memberships.userId',
        to: 'users.id',
      },
    },
    organization: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'Organization',
      join: {
        from: 'memberships.organizationId',
        to: 'organizations.id',
      },
    },
  }

  public $isOwner(): boolean {
    return this.role && this.role.slug === MembershipRole.ACCOUNT_OWNER
  }

  public $hasRole(...roles: string[]): boolean {
    // Support an optional `roles` arry on the model that can contain roles.
    return !!(this.role && roles.indexOf(this.role.slug) > -1)
  }

  public $hasAccess(...permissions: string[]): boolean {
    const memberPermissions = this.role ? this.role.permissions.map(p => p.slug) || [] : []
    return !!memberPermissions.find(p => permissions.indexOf(p) > -1)
  }
}
