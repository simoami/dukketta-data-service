import BaseModel, { mergeSchemas } from './BaseModel'

export default class ProjectMembership extends BaseModel {
  static LIMIT_DEFAULT = 10
  static tableName = 'project_memberships'
  static searchFields = ['name', 'description']
  static SORT_ORDER = [
    { field: `project_memberships.sortOrder`, order: 'asc' },
    { field: `project_memberships.createdAt`, order: 'desc' }
  ]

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
    role: {
      relation: BaseModel.HasOneThroughRelation,
      modelClass: 'Role',
      join: {
        from: 'project_memberships.id',
        through: {
          from: 'project_membership_roles.projectMembershipId',
          to: 'project_membership_roles.roleId'
        },
        to: 'roles.id'
      }
    }
  }
}
