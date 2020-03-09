import { BaseModel, mergeSchemas } from './BaseModel'

export interface ApprovedLocation {
  readonly id: number
  userId: number
  subnet: string
}

export class ApprovedLocation extends BaseModel {
  static tableName = 'approved_locations'
  static hashedFields: (keyof ApprovedLocation)[] = ['userId']

  /**
   * JsonSchema getter merge permissions schema with super class schema
   * @static
   * @memberof ApprovedLocation
   * @type {Object}
   */
  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['userId', 'subnet'],

    properties: {
      id: { type: 'integer' },
      userId: { type: 'integer' },
      subnet: { type: 'string' },
    },
  })
}
