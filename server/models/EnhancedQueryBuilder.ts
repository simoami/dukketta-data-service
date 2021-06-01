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
    .withArchived()
*/
import { Model, NumberQueryBuilder, Page, QueryBuilder, RelationExpression } from 'objection'
import { BaseModel } from './BaseModel'
// import { BaseModel } from './BaseModel'

/**
 * Custom query builder class used by all models
 * @class EnhancedQueryBuilder
 * @extends {QueryBuilder}
 */
export class EnhancedQueryBuilder<M extends Model, R = M[]> extends QueryBuilder<M, R> {
  // These are necessary. You can just copy-paste them and change the
  // name of the query builder class.
  public ArrayQueryBuilderType: EnhancedQueryBuilder<M, M[]>
  public SingleQueryBuilderType: EnhancedQueryBuilder<M, M>
  public NumberQueryBuilderType: EnhancedQueryBuilder<M, number>
  public PageQueryBuilderType: EnhancedQueryBuilder<M, Page<M>>

  public deletedAtAttr = 'deletedAt'

  constructor(modelClass) {
    // @READ objection.js' typings doesn't allow QueryBuilder's constructor to pass model class
    super(modelClass)

    this.onBuild((builder: EnhancedQueryBuilder<M, R>) => {
      // const modelClass = builder.modelClass()
      if (builder.isFind() && modelClass.softDeletes) {
        if (!builder.context().withArchived) {
          if (builder.context().onlyArchived) {
            builder.whereNotNull(`${modelClass.tableName}.${this.deletedAtAttr}`)
          } else {
            builder.whereNull(`${modelClass.tableName}.${this.deletedAtAttr}`)
          }
        }
      }
      if (builder.context().organizationId && modelClass.jsonSchema.properties.organizationId) {
        builder.andWhere(`${modelClass.tableName}.organizationId`, builder.context().organizationId)
      }
    })
  }

  /**
   * Adds where like clauses to query for all model searchable fields
   * @param {string} criteria the search criteria
   * @returns {EnhancedQueryBuilder} this query builder for chaining
   * @memberof EnhancedQueryBuilder
   */
  public search(criteria) {
    const modelClass = this.baseModelClass()
    // nothing to do if no valid criteria argument
    if (!criteria || !(typeof criteria === 'string')) {
      return this
    }
    if (modelClass.searchFields) {
      modelClass.searchFields.forEach(field => {
        const name = `${modelClass.tableName}.${field}`
        this.orWhere(name, 'ilike', `%${criteria}%`)
      })
    }
    return this
  }

  public include(condition: RelationExpression<M>, allowed?: string) {
    if (!condition) {
      return this
    }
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
      this.allowGraph(allowed)
    }
    this.withGraphFetched(relations)
    if (allowed) {
      // this.modifyGraph(allowed, qb =>
      //   qb.orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }])
      // )
    }
    return this
  }

  // Soft Delete options
  public withArchived(): this {
    return this.context({ withArchived: true })
  }

  onlyArchived() {
    return this.context({ onlyArchived: true })
  }

  public delete(): NumberQueryBuilder<this> {
    const modelClass = this.baseModelClass()
    return modelClass.softDeletes
      ? super.patch({ [this.deletedAtAttr]: modelClass.fn.now() } as any)
      : super.delete()
  }

  public forceDelete(): NumberQueryBuilder<this> {
    return super.delete()
  }

  public undelete(properties?: object): NumberQueryBuilder<this> {
    const modelClass = this.baseModelClass()
    if (modelClass.softDeletes) {
      return this.onlyArchived().patch({
        ...properties,
        [this.deletedAtAttr]: null,
      } as any)
    }
    return null
  }

  public withTenant(organizationId: number) {
    // const modelClass = this.baseModelClass()
    // this.where(`${modelClass.tableName}.organizationId`, organizationId)
    // return this
    return this.context({ organizationId })
  }

  public baseModelClass() {
    return (this.modelClass() as unknown) as typeof BaseModel
  }
}
