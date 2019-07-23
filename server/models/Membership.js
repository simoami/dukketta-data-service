import { Model } from 'objection'
import BaseModel, { mergeSchemas } from './BaseModel'

export default class Membership extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'memberships'
  // static searchFields = ['firstName', 'lastName', 'membername', 'email']
  // static SORT_ORDER = [{ field: 'sortOrder', order: 'asc' }, { field: 'createdAt', order: 'desc' }]
  static softDelete = true

  // static virtualAttributes = ['fullName']

  // fullName() {
  //   return `${this.firstName} ${this.lastName}`
  // }

  static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['accountId', 'userId'],

    properties: {
      accountId: { type: 'string', maxLength: 36 },
      userId: { type: 'string', maxLength: 36 },
      roleId: { type: 'string', maxLength: 36 },
      accountEmail: { type: 'string', maxLength: 255 },
      accountPhone: { type: 'string', maxLength: 255 },
      activationKey: { type: 'string', maxLength: 255 },
      grantRoleOnNewProjects: { type: 'boolean', default: false }
    }
  })

  static relationMappings = {
    role: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'Role',
      join: {
        from: 'memberships.roleId',
        to: 'roles.id'
      }
    },
    projectRole: {
      relation: BaseModel.HasOneThroughRelation,
      modelClass: 'Role',
      join: {
        from: 'memberships.id',
        through: {
          from: 'projects_memberships_roles.membershipId',
          to: 'projects_memberships_roles.roleId'
        },
        to: 'roles.id'
      }
    },
    user: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'User',
      join: {
        from: 'memberships.userId',
        to: 'users.id'
      }
    },
    account: {
      relation: BaseModel.HasOneRelation,
      modelClass: 'Account',
      join: {
        from: 'memberships.accountId',
        to: 'accounts.id'
      }
    }
  }

  $isOwner() {
    return this.role && this.role.slug === 'account_owner'
  }

  $hasRole(...roles) {
    // Support an optional `roles` arry on the model that can contain roles.
    return !!(this.role && roles.indexOf(this.role.slug) > -1)
  }

  $hasAccess(...permissions) {
    const memberPermissions = this.role ? this.role.permissions.map(p => p.slug) || [] : []
    return !!memberPermissions.find(permission => permissions.indexOf(permission) > -1)
  }

  $isLoggedIn(ctx) {
    return this.$is(ctx.state.user)
  }
}
