import { RelationMappings } from 'objection'
import { BaseModel, mergeSchemas } from './BaseModel'

export interface BackupCode {
  code: number
  userId: number
  used?: boolean
}

export class BackupCode extends BaseModel {
  public static isPublic = false
  public static tableName = 'backup_codes'
  static hashedFields: (keyof BackupCode)[] = ['userId']

  static get idColumn() {
    return 'code'
  }

  static hashIdField = null

  public static jsonSchema = mergeSchemas({
    type: 'object',
    required: ['code', 'userId', 'used'],
    properties: {
      code: { type: 'integer' },
      userId: { type: 'integer' },
      used: { type: 'boolean', default: false },
    },
  })

  public static relationMappings: RelationMappings = {}
}
