import Path from 'path'
import assert from 'assert'
import Objection from 'objection'
import BaseModel from 'models/BaseModel'

import Errors from 'lib/errors'

const internals = {
  modelsPath: 'models'
}

// limit default for rows returned when using findAll if Model does not provide one
internals.LIMIT_DEFAULT = 100

// The bellow query parameters will build a criteria object for
// querying the db for the second set of 100 records containing
// { limit: 100, page: 2, search: 'admin', sort: '-name,+email,id' }
internals.buildCriteria = function(Model, queryParams = {}) {
  const criteria = {}
  criteria.limit = queryParams.limit || Model.LIMIT_DEFAULT || internals.LIMIT_DEFAULT
  criteria.page = queryParams.page || 1
  criteria.search = queryParams.search

  if (queryParams.sort) {
    // split all sorting fields up to a maximum of 5
    criteria.sort = queryParams.sort.split(',', 5).map(param => ({
      field: param.match(/^(\+|-)/) ? param.substring(1) : param,
      order: param.startsWith('-') ? 'desc' : 'asc'
    }))
  } else if (Model.SORT_ORDER) {
    criteria.sort = Model.SORT_ORDER
  }
  return criteria
}

export default class PersistentService {
  /**
   * Create a new Repository
   * @param {Objection.Model} Model the model to create the repository for
   */
  constructor(opts) {
    const Model = this.constructor.model || this.model
    assert(
      Model && (Model.prototype instanceof BaseModel || Model.transaction),
      `invalid model assigned to class ${this.constructor.name}`
    )
    this.opts = opts
    this.model = Model
  }

  /**
   * Returns all instances of the provided type
   * @param {Object} [queryParams] the query parameters
   * @returns {Objection.QueryBuilder} the associated query
   */
  findAll(queryParams, context) {
    const criteria = internals.buildCriteria(this.model, queryParams)
    return this.model
      .query()
      .skipUndefined()
      .limit(criteria.limit)
      .offset((criteria.page - 1) * criteria.limit)
      .search(criteria.search) // uses custom SearchQueryBuilder
      .modify(query => {
        if (criteria.sort) {
          criteria.sort.forEach(param => {
            query.orderBy(param.field, param.order)
          })
        }
      })
      .context(context)
  }

  /**
   * Retrieves an record by its id
   * @param {number} id the record id
   * @returns {Objection.QueryBuilder} the associated query
   */
  findById(id, context) {
    if (!id) {
      throw new Error(`Invalid argument ${this.constructor.name}.findById: id`)
    }
    return this.model
      .query()
      .findById(id)
      .context(context)
  }

  /**
   * Get entities by field value
   * @param field {Object} Field object
   * @param {string} field.name Database column name
   * @param {string} field.operation Operation for comparing values
   * @param {any} field.value Attribute value
   * @param context {ReqContext} request context
   * @throws {GetByFieldFailed}
   * @returns {BasicModel[]}Promise that returns list of entities
   */
  findByField(field, context) {
    return this.model
      .query()
      .skipUndefined()
      .where(field.name, field.operation || '=', field.value)
      .context(context)
  }

  /**
   * Get entities by criteria array
   * @param filter {Object[]} Filter array
   * @param {string} filter[].name Database column name
   * @param {string} filter[].operation Operation for comparing values
   * @param {any} filter[].value Attribute value
   * @param context {ReqContext} request context
   * @throws {GetByCriteriaFailed}
   * @returns {BasicModel[]}Promise that returns list of entities
   */
  findByCriteria(filter, context) {
    if (!filter) return this.findAll(null, context)

    let query = this.model.query()
    query = this.addWhere(query, filter[0])
    if (filter.length === 1) return query
    for (let i = 1; i < filter.length; i += 1) {
      query = this.addAndWhere(query, filter[i])
    }
    return query
  }

  /**
   * Saves the given record
   * @param {Objection.Model} record the record to save
   * @returns {Objection.QueryBuilder} the associated query
   */
  create(data, context) {
    if (!data) {
      throw Errors.VALIDATION_ERROR(`Invalid argument ${this.constructor.name}.create: data`)
    }
    return this.model
      .query()
      .insert(data)
      .context(context)
  }

  /**
   * Patches select properties of an existing record and returned the updated property
   * @param {Objection.Model} record the record to patch
   * @param {*} data the properties to update
   * @returns
   */
  patch(record, data, context) {
    if (!data) {
      throw Errors.VALIDATION_ERROR(`Invalid argument ${this.constructor.name}.patch: data`)
    }
    return record
      .$query()
      .patchAndFetch(data)
      .context(context)
  }
  /**
   * Updates an existing record
   * @param {Objection.Model} instance the record to update
   * @returns {Objection.QueryBuilder} the associated query
   */
  update(record, context) {
    return record
      .$query()
      .updateAndFetch()
      .context(context)
  }

  /**
   * Removes an existing record by its id
   * @param {string} id the record id
   * @returns {Objection.QueryBuilder} the associated query
   */
  delete(id, context) {
    if (!id) {
      throw Errors.VALIDATION_ERROR(`Invalid argument ${this.constructor.name}.delete: data`)
    }
    return this.model
      .query()
      .deleteById(id)
      .context(context)
  }

  /**
   * Counts the number of record instances
   * @param {Object} [queryParams] the query parameters
   * @returns {Objection.QueryBuilder} the associated query
   */
  count(criteria, context) {
    const countQuery = this.model.query().count('* as count')

    if (typeof criteria === 'object' && criteria.search) {
      // aliasing with `as` is required for subquerying: http://knexjs.org/#Builder-as
      countQuery.from(
        this.model
          .query()
          .search(criteria.search)
          .as('ignoredAlias')
      )
    }

    return countQuery.first().context(context)
  }

  /**
   * Creates a query for the model
   * @returns {Objection.QueryBuilder} the model query
   */
  query(context) {
    return this.model.query().context(context)
  }

  /**
   * Add where condition to query
   */
  addAndWhere(query, { name, value, operation = '=' }) {
    return query.andWhere(name, operation, value)
  }

  /**
   * Add first where condition to query
   */
  addWhere(query, { name, operation = '=', value }) {
    return query.skipUndefined().where(name, operation, value)
  }
}
