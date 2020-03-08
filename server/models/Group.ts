import { BaseModel, mergeSchemas } from './BaseModel'
import { Flow } from './Flow'
import { Entity } from './Entity'
import { User } from './User'

export interface Group {
  readonly id: number
  name: string
  description?: string
  entityId: number
  organizationId: number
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
  static hashedFields: (keyof Group)[] = ['entityId', 'organizationId']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['entityId', 'name'],

    properties: {
      entityId: { type: 'integer' },
      organizationId: { type: 'integer' },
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
  }
}
