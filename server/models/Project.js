import BaseModel, { mergeSchemas } from './BaseModel'
import Errors from 'lib/errors'

const ROLE_OWNER = 'project_owner'

export default class Project extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'projects'
  static searchFields = ['name', 'description']
  static SORT_ORDER = [
    { field: `projects.sortOrder`, order: 'asc' },
    { field: `projects.createdAt`, order: 'desc' }
  ]
  static softDelete = true
  // static defaultEagerAlgorithm = BaseModel.JoinEagerAlgorithm // Don't use JoinEager. Records without related roles disappear from resultset

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['userId', 'name'],

    properties: {
      userId: { type: 'string', maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 1024 },
      startPeriod: { type: 'date' },
      currency: {
        type: 'string',
        enum: ['usd', 'eur'],
        default: 'usd'
      },
      forecastYears: {
        type: 'integer',
        minimum: 1,
        maximum: 10,
        default: 1
      },
      fiscalStartMonth: {
        type: 'integer',
        minimum: 1,
        maximum: 12,
        default: 1
      },
      templateId: { type: ['string'] },
      sortOrder: { type: 'integer', minimum: 0, default: 0 }
    }
  })

  static relationMappings = {
    entities: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Entity',
      join: {
        from: 'projects.id',
        to: 'entities.projectId'
      }
    },
    flows: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Flow',
      join: {
        from: 'projects.id',
        to: 'flows.projectId'
      }
    },
    user: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'User',
      join: {
        from: 'projects.userId',
        to: 'users.id'
      }
    },
    projectMembership: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'ProjectMembership',
      join: {
        from: 'projects.id',
        to: 'project_memberships.projectId'
      }
    },
    projectMemberships: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'ProjectMembership',
      join: {
        from: 'projects.id',
        to: 'project_memberships.projectId'
      }
    }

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

  $getMembershipRole(membershipId) {
    const membership = this.projectMemberships.find(pm => pm.membershipId === membershipId)
    return membership ? membership.role : undefined
  }

  $buildMembers(membership) {
    this.members = this.projectMemberships.map(projectMembership => {
      const data = projectMembership.toJSON()
      return {
        membershipId: data.membershipId,
        userId: data.user.id,
        firstName: data.user.firstName,
        lastName: data.user.lastName,
        fullName: data.user.fullName,
        title: data.user.title,
        language: data.user.language,
        isOwner: data.role.slug === ROLE_OWNER,
        role: {
          name: data.role.name,
          slug: data.role.slug
        },
        permissions: data.role.permissions.map(p => p.slug)
      }
    })
    // this.owner = this.members.find(m => m.role.slug === ROLE_OWNER)
    this.isOwner = this.$isOwner(membership)
    delete this.projectMemberships
    return this
  }

  $isOwner(membership) {
    // TODO deprecate owner as record property userId. use role to map owner
    const { slug: role } = this.$getMembershipRole(membership.id) || {}
    return membership.userId === this.userId || membership.id === this.userId || role === ROLE_OWNER
  }

  $hasAccess(membership, ...permissions) {
    const role = this.$getMembershipRole(membership.id)

    const projectPermissions = (role && role.permissions.map(p => p.slug)) || []
    return !!projectPermissions.find(permission => permissions.indexOf(permission) > -1)
  }

  $canAccess(membership, ...permissions) {
    if (!this.$isOwner(membership)) {
      if (!this.public) return false
      if (!membership.$hasAccess(...permissions) && !this.$hasAccess(membership, ...permissions)) {
        return false
      }
    }
    return true
  }

  $requireAccess(membership, ...permissions) {
    if (!this.$canAccess(membership, ...permissions)) throw Errors.AUTH_UNAUTHORIZED()
  }
}
