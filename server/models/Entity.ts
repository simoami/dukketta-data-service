import { BaseModel, mergeSchemas } from './BaseModel'
import { Group } from './Group'
import { Project } from './Project'
import { User } from './User'
// import { Project } from './Project'

export interface Entity {
  readonly id: string
  name: string
  description?: string
  projectId: string
  userId: string
  accountId: string
  sortOrder: number
  groups?: Group[]
  project?: Project
  user?: User
}

export class Entity extends BaseModel {
  public static LIMIT_DEFAULT = 100
  public static tableName = 'entities'
  public static searchFields = ['name', 'description']
  public static SORT_ORDER = [
    { field: 'sortOrder', order: 'asc' },
    { field: 'createdAt', order: 'desc' },
  ]

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['projectId', 'name'],

    properties: {
      projectId: { type: 'string', minLength: 36, maxLength: 36 },
      name: { type: 'string', minLength: 1, maxLength: 255 },
      description: { type: ['string', null], maxLength: 1024 },
      sortOrder: { type: 'integer', minimum: 0, default: 0 },
    },
  })

  public static relationMappings = {
    groups: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Group',
      join: {
        from: 'entities.id',
        to: 'groups.entityId',
      },
    },
    project: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'Project',
      join: {
        from: 'entities.projectId',
        to: 'projects.id',
      },
    },
    user: {
      relation: BaseModel.BelongsToOneRelation,
      modelClass: 'User',
      join: {
        from: 'entities.userId',
        to: 'users.id',
      },
    },
  }
}
