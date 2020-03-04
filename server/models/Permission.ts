import { BaseModel, mergeSchemas } from './BaseModel'

export interface Permission {
  readonly id: number
  name: string
  slug: string
}

export class Permission extends BaseModel {
  public static tableName = 'permissions'
  public static isPublic = false

  /**
   * JsonSchema getter merge permissions schema with super class schema
   * @static
   * @memberof Permission
   * @type {Object}
   */
  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['name', 'slug'],

    properties: {
      id: {
        type: 'integer',
      },
      name: { type: 'string' },
      slug: { type: 'string' },
    },
  })

  // public static relationMappings = {}
}
