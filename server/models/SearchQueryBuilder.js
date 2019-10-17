/**
 * Search QueryBuilder
 * @module
 */

/*
  https://github.com/Vincit/objection.js/issues/88
  Allow us to do stuff like:
  Instead of actually deleting the record, just add a deleted_at timestamp:
  Person
    .query()
    .softDelete()
    .where('foo', '<', 42)
  To get the records including those with deleted_at not null:
  Person
    .query()
    .where('foo', '<', 42)
    .withArchived(true)
*/
import { QueryBuilder } from 'objection'

/**
 * Custom query builder class used by all models
 * @class SearchQueryBuilder
 * @extends {QueryBuilder}
 */
export default class SearchQueryBuilder extends QueryBuilder {
  constructor(modelClass) {
    super(modelClass)

    this.onBuild(builder => {
      // const modelClass = builder.modelClass()

      if (modelClass.softDelete && !builder.context().withArchived) {
        builder.whereNull(`${modelClass.tableName}.deleted_at`)
      }
      if (builder.context().accountId) {
        builder.andWhere(`${modelClass.tableName}.account_id`, builder.context().accountId)
      }
    })
  }

  /**
   * Adds where like clauses to query for all model searchable fields
   * @param {string} criteria the search criteria
   * @returns {SearchQueryBuilder} this query builder for chaining
   * @memberof SearchQueryBuilder
   */
  search(criteria) {
    // nothing to do if no valid criteria argument
    if (!criteria || !typeof criteria === 'string') {
      return this
    }

    // nothing to do if no search fields defined for model
    if (!this._modelClass.searchFields) {
      return this
    }
    this._modelClass.searchFields.forEach(field => {
      const name = `${this._modelClass.tableName}.${field}`
      this.orWhere(name, 'ilike', `%${criteria}%`)
    })
    return this
  }

  include(condition, allowed) {
    if (!condition) return this
    // For security reasons, limit the relations that can be fetched.
    let relations = condition
    if (Array.isArray(relations)) {
      relations = relations
        .map(r => {
          return r && r.indexOf('[') === 0 ? r.substring(1, r.length - 1) : r
        })
        .join(',')
      relations = `[${relations}]`
    }
    if (allowed) {
      this.allowEager(allowed)
    }
    this.eager(relations)
    if (allowed) {
      // this.modifyEager(allowed, qb =>
      //   qb.orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }])
      // )
    }
    return this
  }

  // Soft Delete options
  withArchived(withArchived) {
    this.context().withArchived = withArchived
    return this
  }

  softDelete() {
    return this.patch({ deleted_at: new Date().toISOString() })
  }

  withTenant(accountId) {
    const modelClass = this.modelClass()
    // this.context().accountId = accountId
    this.where(`${modelClass.tableName}.accountId`, accountId)
    return this
  }
}
