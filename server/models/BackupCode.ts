import { RelationMappings } from 'objection'
import { BaseModel, mergeSchemas } from './BaseModel'

export interface BackupCode {
  code: number
  userId: string
  used?: boolean
}

export class BackupCode extends BaseModel {
  public static isPublic = false
  public static tableName = 'backup-codes'

  static get idColumn() {
    return 'code'
  }

  public static jsonSchema = mergeSchemas({
    type: 'object',
    required: ['code', 'userId', 'used'],
    properties: {
      code: { type: 'integer' },
      userId: { type: 'string' },
      used: { type: 'boolean', default: false },
    },
  })

  public static relationMappings: RelationMappings = {}
}
