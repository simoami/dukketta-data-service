import { ProjectRole } from '@lib/enums'
import { Errors } from '@lib/errors'
import { BaseModel, mergeSchemas } from './BaseModel'
import { ProjectMembership } from './ProjectMembership'
import { Entity } from './Entity'
import { Role } from './Role'
import { Membership } from './Membership'

export interface Project {
  readonly id: number
  name: string
  description?: string
  startPeriod?: Date
  currency?: 'usd' | 'eur'
  forecastYears?: number
  fiscalStartMonth?: number
  public: boolean
  isOwner?: boolean
  templateId?: number
  organizationId: number
  sortOrder: number
  entities?: Entity[]
  projectMembership?: ProjectMembership
  projectMemberships?: ProjectMembership[]
}

export class Project extends BaseModel {
  public static LIMIT_DEFAULT = 100
  public static tableName = 'projects'
  public static searchFields = ['name', 'description']
  public static SORT_ORDER = [
    { field: `projects.sortOrder`, order: 'asc' },
    { field: `projects.createdAt`, order: 'desc' },
  ]
  public static softDeletes = true
  public static isVersioned = true
  static hashedFields: (keyof Project)[] = ['templateId', 'organizationId']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['name'],

    properties: {
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 1024 },
      startPeriod: { type: ['string', null] },
      currency: {
        type: 'string',
        enum: ['usd', 'eur'],
        default: 'usd',
      },
      forecastYears: {
        type: 'integer',
        minimum: 1,
        maximum: 10,
        default: 1,
      },
      fiscalStartMonth: {
        type: 'integer',
        minimum: 1,
        maximum: 12,
        default: 1,
      },
      public: {
        type: 'boolean',
      },
      templateId: { type: 'integer' },
      organizationId: { type: 'integer' },
      sortOrder: { type: 'integer', minimum: 0, default: 0 },
    },
  })

  public static relationMappings = {
    entities: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Entity',
      join: {
        from: 'projects.id',
        to: 'entities.projectId',
      },
    },
    // user: {
    //   relation: BaseModel.BelongsToOneRelation,
    //   modelClass: 'User',
    //   join: {
    //     from: 'projects.userId',
    //     to: 'users.id'
    //   }
    // },
    projectMembership: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'ProjectMembership',
      join: {
        from: 'projects.id',
        to: 'project_memberships.projectId',
      },
    },
    projectMemberships: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'ProjectMembership',
      join: {
        from: 'projects.id',
        to: 'project_memberships.projectId',
      },
    },

    // role: {
    //   relation: BaseModel.HasOneThroughRelation,
    //   modelClass: 'Role',
    //   join: {
    //     from: 'projects.id',
    //     through: {
    //       from: 'projects_memberships_roles.projectId',
    //       to: 'projects_memberships_roles.roleId'
    //       // extra: ['membershipId']
    //     },
    //     to: 'roles.id'
    //   }
    // }
  }
  // static defaultEagerAlgorithm = BaseModel.JoinEagerAlgorithm // Don't use JoinEager. Records without related roles disappear from resultset

  public $getMembershipRole(membershipId: number): Role {
    const membership = this.projectMemberships.find(pm => pm.membershipId === membershipId)
    return membership ? membership.role : undefined
  }

  public $formatJson(json) {
    json = super.$formatJson(json)

    if (json.projectMemberships) {
      json.projectMemberships = json.projectMemberships.map(data => {
        const user = data.user
        return {
          id: data.membershipId,
          userId: user && user.id,
          name: user && user.name,
          nickname: user && user.nickname,
          title: user && user.title,
          language: user && user.language,
          lastLogin: user.lastLogin,
          email: user.email,
          username: user.username,
          status: user.active ? 'active' : 'pending',
          isOwner: data.role.slug === ProjectRole.PROJECT_OWNER,
          role: {
            name: data.role.name,
            slug: data.role.slug,
          },
          permissions: data.role.permissions.map(p => p.slug),
        }
      })
    }
    return json
  }

  public $buildMembers(membership) {
    this.isOwner = this.$isProjectOwner(membership)
    return this
  }

  public $isProjectOwner(membership: Membership) {
    const projectRole = this.$getMembershipRole(membership.id)
    return projectRole ? projectRole.slug === ProjectRole.PROJECT_OWNER : false
  }

  public $hasAccess(membership: Membership, ...permissions: string[]) {
    const role = this.$getMembershipRole(membership.id)

    const projectPermissions = (role && role.permissions.map(p => p.slug)) || []
    return !!projectPermissions.find(permission => permissions.indexOf(permission) > -1)
  }

  public $canAccess(membership: Membership, ...permissions: string[]) {
    if (!this.$isProjectOwner(membership)) {
      if (!this.public) {
        return false
      }
      if (!permissions.length) {
        return false
      }
      // no access when member neither have access to projects view nor the project specifically
      if (!membership.$hasAccess(...permissions) || !this.$hasAccess(membership, ...permissions)) {
        return false
      }
    }
    return true
  }

  public $requireAccess(membership: Membership, ...permissions) {
    if (!this.$canAccess(membership, ...permissions)) {
      throw Errors.FORBIDDEN()
    }
  }
}
