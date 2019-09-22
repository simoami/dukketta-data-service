import { Model } from 'objection'
import uuidv4 from 'uuid/v4'
import SearchQueryBuilder from './SearchQueryBuilder'

export function mergeSchemas(...schemas) {
  return schemas.reduce(
    (mergedSchema, schema) => ({
      ...mergedSchema,
      ...schema,
      required: [...mergedSchema.required, ...schema.required],
      properties: {
        ...mergedSchema.properties,
        ...schema.properties
      }
    }),
    {
      required: [],
      properties: {}
    }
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
export default class BaseModel extends Model {
  // /**
  //  * Get the table used for this model.
  //  *
  //  * @returns {string} The database table used.
  //  */
  //   static get table() {
  //     if (!this._table) {
  //       this._table = toTableName(this);
  //     }
  //     return this._table;
  //   }

  //   /**
  //    * Set the table used for this model.
  //    *
  //    * @param {string} t The database table to be used.
  //    */
  //   static set table(t) {
  //     this._table = t;
  //   }

  static isPublic = true

  // Uses http://json-schema.org/latest/json-schema-validation.html
  static jsonSchema = {
    type: 'object',
    required: [],
    properties: {
      id: { type: 'string', minLength: 36, maxLength: 36 },
      createdBy: { type: ['string', null] },
      updatedBy: { type: ['string', null] },
      createdAt: { type: ['string', null] },
      updatedAt: { type: ['string', null] }
    }
  }

  // Centralize the models.
  static modelPaths = [__dirname]

  // http://vincit.github.io/objection.js/#defaulteageralgorithm
  // static defaultEagerAlgorithm = Model.JoinEagerAlgorithm
  static QueryBuilder = SearchQueryBuilder

  $is(model) {
    return model && model.constructor === this.constructor && model.id === this.id
  }

  async $beforeInsert(context) {
    await super.$beforeInsert(context)
    if (this.constructor.isPublic && !this.id) {
      this.id = uuidv4()
    }
    if (!this.createdAt) {
      this.createdAt = new Date()
        .toISOString()
        .slice(0, 19)
        .replace('T', ' ')
    }
    if (context.user) {
      this.createdBy = context.user.userId
    }
  }

  async $beforeUpdate(opt, context) {
    await super.$beforeUpdate(opt, context)
    this.updatedAt = new Date()
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ')
    if (typeof this.version === 'number') {
      this.version += 1
    }
    if (context.user) {
      this.updatedBy = context.user.userId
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

  async $enrichAudit() {
    const User = require('models/User').default

    const instance = this
    const createdById = instance.createdBy
    const updatedById = instance.updatedBy
    if (createdById) {
      instance.createdBy = await User.query().findById(createdById)
    }
    if (updatedById) {
      if (updatedById === createdById) {
        instance.updatedBy = instance.createdBy
      } else {
        instance.updatedBy = await User.query().findById(updatedById)
      }
    }
  }
}
