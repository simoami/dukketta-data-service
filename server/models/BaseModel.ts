import { Model, ModelOptions, QueryContext, raw, RawBuilder } from 'objection'
import visibility from 'objection-visibility'

import { generateHashId } from '@lib/common'
import { EnhancedQueryBuilder } from './EnhancedQueryBuilder'

export function mergeSchemas(...schemas) {
  return schemas.reduce(
    (mergedSchema, schema) => ({
      ...mergedSchema,
      ...schema,
      required: [...mergedSchema.required, ...schema.required],
      properties: {
        ...mergedSchema.properties,
        ...schema.properties,
      },
    }),
    {
      required: [],
      properties: {},
    },
  )
}

// const toUnderscore = s => s.split(/(?=[A-Z])/).join('_').toLowerCase()

// const toTableName = thiz => {
//   if (thiz.constructor.name === 'Function') {
//     // static context
//     return toUnderscore(thiz.name);
//   }

//   // non-static context
//   return toUnderscore(thiz.constructor.name);
// }

// models/BaseModel.js

export interface BaseModel {
  id?: number | number
  createdAt?: Date
  updatedAt?: Date
  deletedAt?: Date
  version?: RawBuilder
}

export class BaseModel extends visibility(Model) {
  // Centralize the models.
  static modelPaths = [__dirname]
  static isPublic = true
  static isVersioned = false
  static softDeletes = false
  static searchFields: string[]

  // This field indicates what property the hashid is written under.
  // By default, it overwrites id, but if you're using Algolia, for example,
  // it may be useful to set a custom id field as "ObjectID".
  static hashIdField = 'id'
  // These are all of the **non-id** fields that are hashed.
  // Useful if you have FK references that points to an id that is hashed.
  static hashedFields: string[] = []

  // Uses http://json-schema.org/latest/json-schema-validation.html
  public static jsonSchema = {
    type: 'object',
    required: [],
    properties: {
      id: { type: 'integer' },
      createdAt: { type: ['string', null], format: 'date-time' },
      updatedAt: { type: ['string', null], format: 'date-time' },
    },
  }

  public static QueryBuilder = EnhancedQueryBuilder
  public QueryBuilderType!: EnhancedQueryBuilder<this>

  // http://vincit.github.io/objection.js/#defaulteageralgorithm
  // static defaultEagerAlgorithm = Model.JoinEagerAlgorithm

  public $formatJson(json) {
    json = super.$formatJson(json)
    const staticMembers = this.constructor as typeof BaseModel

    if (staticMembers.hashIdField) {
      json[staticMembers.hashIdField] = generateHashId(this.$id())
    }

    // hash the rest of the fields
    staticMembers.hashedFields.forEach(field => {
      json[field] = generateHashId(json[field])
    })
    return json
  }

  public $is(model) {
    return model && model.constructor === this.constructor && model.id === this.id
  }

  /**
   * Ran before inserting into the database.
   *   - sets the created_at to iso date
   *
   * @param {object} context
   * @returns {*}
   */
  public async $beforeInsert(context: QueryContext): Promise<void> {
    await super.$beforeInsert(context)
    if (!this.createdAt) {
      this.createdAt = new Date() // toISOFormat()
    }
  }

  /**
   * Ran before updating the database.
   *
   * It will:
   *   - change the updated_at field to iso date
   *   - increment the version if versioning is enabled for the model
   *
   * @param {ModelOptions} opt
   * @param {QueryBuilderContext} context
   * @returns {*}
   */
  public async $beforeUpdate(opt: ModelOptions, context: QueryContext): Promise<void> {
    await super.$beforeUpdate(opt, context)
    const staticMembers = this.constructor as typeof BaseModel
    if (staticMembers.isVersioned) {
      this.version = raw('version + 1')
    }
    this.updatedAt = new Date() // toISOFormat()
  }

  /**
   * Remove timestamp fields from the model
   * @memberof BaseModel
   */
  // $afterGet() {
  //   // delete this.createdAt
  //   // delete this.updatedAt
  //   // delete this.deletedAt
  // }

  /**
   * Remove timestamp fields from the model
   * @memberof BaseModel
   */
  // $afterUpdate() {
  //   // delete this.createdAt
  //   // delete this.updatedAt
  //   // delete this.deletedAt
  // }
}
