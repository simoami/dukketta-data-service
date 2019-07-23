import BaseModel, { mergeSchemas } from './BaseModel'
import Errors from 'lib/errors'

export default class Project extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'projects'
  static searchFields = ['name', 'description']
  static SORT_ORDER = [
    { field: `projects.sortOrder`, order: 'asc' },
    { field: `projects.createdAt`, order: 'desc' }
  ]
  static softDelete = true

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

  $isOwner(member) {
    return member.userId === this.userId || member.id === this.userId
  }

  $hasAccess(...permissions) {
    const projectPermissions =
      (this.projectMembership &&
        this.projectMembership.role &&
        this.projectMembership.role.permissions.map(p => p.slug)) ||
      []
    return !!projectPermissions.find(permission => permissions.indexOf(permission) > -1)
  }

  $canAccess(identity, ...permissions) {
    if (!this.$isOwner(identity)) {
      if (!this.public) return false
      if (!identity.$hasAccess(...permissions) && !this.$hasAccess(...permissions)) {
        return false
      }
    }
    return true
  }

  $requireAccess(identity, ...permissions) {
    if (!this.$canAccess(identity, ...permissions)) throw Errors.AUTH_UNAUTHORIZED()
  }
}
