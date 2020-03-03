import { BaseModel, mergeSchemas } from './BaseModel'
import { Flow } from './Flow'
import { Entity } from './Entity'
import { User } from './User'

export interface Group {
  readonly id: string
  name: string
  description?: string
  entityId: string
  userId: string
  accountId: string
  sortOrder: number
  flows?: Flow[]
  entity?: Entity
  user?: User
}

export class Group extends BaseModel {
  public static LIMIT_DEFAULT = 100
  public static tableName = 'groups'
  public static searchFields = ['name', 'description']
  public static SORT_ORDER = [
    { field: 'sortOrder', order: 'asc' },
    { field: 'createdAt', order: 'desc' },
  ]

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['entityId', 'name'],

    properties: {
      entityId: { type: 'string', minLength: 36, maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 1024 },
      sortOrder: { type: 'integer', minimum: 0, default: 0 },
    },
  })

  public static relationMappings = {
    flows: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Flow',
      join: {
        from: 'groups.id',
        to: 'flows.groupId',
      },
    },
    entity: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'Entity',
      join: {
        from: 'groups.entityId',
        to: 'entities.id',
      },
    },
    user: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'User',
      join: {
        from: 'groups.userId',
        to: 'users.id',
      },
    },
  }
}
