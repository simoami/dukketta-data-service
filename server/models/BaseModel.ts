import { Model, ModelOptions, QueryContext, raw, RawBuilder } from 'objection'
import visibilityPlugin from 'objection-visibility'
import uuidv4 from 'uuid/v4'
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
  id?: string | number
  createdAt?: Date
  updatedAt?: Date
  createdBy?: string
  updatedBy?: string
  deletedAt?: Date
  version?: RawBuilder
}

export class BaseModel extends visibilityPlugin(Model) {
  // Centralize the models.
  static modelPaths = [__dirname]
  static isPublic = true
  static isVersioned = false
  static softDeletes = false
  static searchFields: string[]

  // Uses http://json-schema.org/latest/json-schema-validation.html
  public static jsonSchema = {
    type: 'object',
    required: [],
    properties: {
      id: { type: 'string', minLength: 36, maxLength: 36 },
      createdBy: { type: ['string', null] },
      updatedBy: { type: ['string', null] },
      createdAt: { type: ['date', null] },
      updatedAt: { type: ['date', null] },
    },
  }

  public static QueryBuilder = EnhancedQueryBuilder
  public QueryBuilderType!: EnhancedQueryBuilder<this>

  // http://vincit.github.io/objection.js/#defaulteageralgorithm
  // static defaultEagerAlgorithm = Model.JoinEagerAlgorithm

  public $is(model) {
    return model && model.constructor === this.constructor && model.id === this.id
  }

  /**
   * Ran before inserting into the database.
   *   - sets the created_at to iso date and created_by to the user in context
   *   - generates a uuid pk if model is public
   *
   * @param {object} context
   * @returns {*}
   */
  public async $beforeInsert(context: QueryContext): Promise<void> {
    await super.$beforeInsert(context)
    const staticMembers = this.constructor as typeof BaseModel
    if (staticMembers.isPublic && !this.id) {
      this.id = uuidv4()
    }
    if (!this.createdAt) {
      this.createdAt = new Date() // toISOFormat()
    }
    if (context.userId) {
      this.createdBy = context.userId
    }
  }

  /**
   * Ran before updating the database.
   *
   * It will:
   *   - change the updated_at field to iso date and updated_by to the user in context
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

    if (context.userId) {
      this.updatedBy = context.userId
    }
  }

  /**
   * Remove timestamp fields from the model
   * @memberof BaseModel
   */
  // $afterGet() {
  //   // delete this.createdAt
  //   // delete this.updatedAt
  //   // delete this.createdBy
  //   // delete this.updatedBy
  //   // delete this.deletedAt
  // }

  /**
   * Remove timestamp fields from the model
   * @memberof BaseModel
   */
  // $afterUpdate() {
  //   // delete this.createdAt
  //   // delete this.updatedAt
  //   // delete this.createdBy
  //   // delete this.updatedBy
  //   // delete this.deletedAt
  // }

  public async $enrichAudit(): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { User } = require('./User')
    const createdById = this.createdBy
    const updatedById = this.updatedBy
    if (createdById) {
      this.createdBy = await User.query().findById(createdById as string)
    }
    if (updatedById) {
      this.updatedBy = updatedById === createdById ? this.createdBy : await User.query().findById(updatedById as string)
    }
  }
}
