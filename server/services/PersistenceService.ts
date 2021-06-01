// import assert from 'assert'

import { ModelClass } from 'objection'
import { injectable } from 'inversify'
import { Errors } from '@lib/errors'
import { BaseModel } from '@models/BaseModel'
import { IPersistenceService, ContextType, QueryParams } from './IPersistenceService'

// limit default for rows returned when using findAll if Model does not provide one
const LIMIT_DEFAULT = 100

// The below query parameters will build a criteria object for
// querying the db for the second set of 100 records containing
// { limit: 100, page: 2, search: 'admin', sort: '-name,+email,id' }
const buildCriteria = (Model, queryParams: QueryParams = {}) => {
  const criteria: any = {}
  criteria.limit = queryParams.limit || Model.LIMIT_DEFAULT || LIMIT_DEFAULT
  criteria.page = queryParams.page || 1
  criteria.search = queryParams.search
  criteria.withArchived = queryParams.withArchived || false

  if (queryParams.sort) {
    // split all sorting fields up to a maximum of 5
    criteria.sort = queryParams.sort.split(',', 5).map(param => ({
      field: param.match(/^(\+|-)/) ? param.substring(1) : param,
      order: param.startsWith('-') ? 'desc' : 'asc',
    }))
  } else if (Model.SORT_ORDER) {
    criteria.sort = Model.SORT_ORDER
  }
  return criteria
}

@injectable()
export class PersistenceService<M extends BaseModel> implements IPersistenceService<M> {
  // model should have type "typeof M", but that's not supported by TSC
  public model: ModelClass<M>

  /**
   * Create a new Service
   * @param {Objection.Model} Model the model to create the service for
   */
  constructor() {
    // const Model = (this.constructor as any).model
    // assert(
    //   Model && (Model.prototype instanceof BaseModel || Model.transaction),
    //   `invalid model assigned to class ${this.constructor.name}`
    // )
  }

  /**
   * Returns all instances of the provided type
   * @param {Object} [queryParams] the query parameters
   * @returns {Objection.QueryBuilder} the associated query
   */
  public findAll(queryParams?: QueryParams, context?: ContextType): M['QueryBuilderType'] {
    const criteria = buildCriteria(this.model, queryParams)
    return (
      this.model
        .query()
        .skipUndefined()
        .limit(criteria.limit)
        .offset((criteria.page - 1) * criteria.limit)
        // .search(criteria.search)
        .modify(query => {
          criteria.sort && criteria.sort.forEach(param => query.orderBy(param.field, param.order))
          criteria.withArchived && query.withArchived()
        })
        .context(context)
    )
  }

  /**
   * Retrieves an record by its id
   * @param {number} id the record id
   * @returns {Objection.QueryBuilder} the associated query
   */
  public findById(id, context?: ContextType): M['QueryBuilderType']['SingleQueryBuilderType'] {
    if (!id) {
      throw new Error(`Invalid argument ${this.constructor.name}.findById: id`)
    }
    return this.model
      .query()
      .findById(id)
      .context(context)
  }

  /**
   * Retrieves the first matching element given the supplied criteria
   * @param {Object} obj the criteria object
   * @returns {Objection.QueryBuilder} the associated query
   */
  public findOne(obj, context?: ContextType): M['QueryBuilderType']['SingleQueryBuilderType'] {
    if (!obj) {
      throw new Error(`Invalid argument ${this.constructor.name}.findByOne: obj`)
    }
    return this.model
      .query()
      .findOne(obj)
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
  public findByField(
    field: { name: string; value: any; operation?: string },
    context?: ContextType,
  ): M['QueryBuilderType'] {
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
  public findByCriteria(filter, context?: ContextType): M['QueryBuilderType'] {
    if (!filter) {
      return this.findAll(null, context)
    }

    let query = this.model.query()
    query = this.addWhere(query, filter[0])
    if (filter.length === 1) {
      return query
    }
    for (let i = 1; i < filter.length; i += 1) {
      query = this.addAndWhere(query, filter[i])
    }
    return query
  }

  /**
   * Creates a record given data
   *
   * @param {*} data
   * @param {*} [context]
   * @returns
   * @memberof PersistenceService
   */
  public create(data: Partial<M>, context?: ContextType) {
    if (!data) {
      throw Errors.VALIDATION_ERROR(`Invalid argument ${this.constructor.name}.create: data`)
    }
    return this.model
      .query()
      .insert(data)
      .context(context)
  }

  /**
   * Creates a record given data
   * @param {Objection.Model} record the record to save
   * @returns {Objection.QueryBuilder} the associated query
   */
  public createItems(items: Partial<M>[], context?: ContextType) {
    if (!items) {
      throw Errors.VALIDATION_ERROR(`Invalid argument ${this.constructor.name}.create: data`)
    }
    return this.model
      .query()
      .insert(items)
      .context(context)
  }

  /**
   * Patches select properties of an existing record and returned the updated property
   * @param {Objection.Model} record the record to patch
   * @param {*} data the properties to update
   * @returns
   */
  public patch(record, data, context?: ContextType) {
    if (!data) {
      throw Errors.VALIDATION_ERROR(`Invalid argument ${this.constructor.name}.patch: data`)
    }
    return record
      .$query()
      .patchAndFetch(data)
      .context(context)
  }
  // /**
  //  * Updates an existing record
  //  * @param {Objection.Model} instance the record to update
  //  * @returns {Objection.QueryBuilder} the associated query
  //  */
  // public update(record, context?: ContextType) {
  //   return record
  //     .$query()
  //     .updateAndFetch()
  //     .context(context)
  // }

  /**
   * Removes an existing record by its id
   * @param {string} id the record id
   * @returns {Objection.QueryBuilder} the associated query
   */
  public delete(id, context?: ContextType) {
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
  public count(criteria, context?: ContextType) {
    const countQuery = this.model.query().count('* as count')

    if (typeof criteria === 'object' && criteria.search) {
      // aliasing with `as` is required for subquerying: http://knexjs.org/#Builder-as
      countQuery.from(
        this.model
          .query()
          // .search(criteria.search)
          .as('ignoredAlias'),
      )
    }

    return countQuery.first().context(context)
  }

  /**
   * Creates a query for the model
   * @returns {Objection.QueryBuilder} the model query
   */
  public query(context?: ContextType) {
    return this.model.query().context(context)
  }

  /**
   * Add where condition to query
   */
  public addAndWhere(query, { name, value, operation = '=' }) {
    return query.andWhere(name, operation, value)
  }

  /**
   * Add first where condition to query
   */
  public addWhere(query, { name, operation = '=', value }) {
    return query.skipUndefined().where(name, operation, value)
  }
}
