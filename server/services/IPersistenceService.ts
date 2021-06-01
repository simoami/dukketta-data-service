import { ModelClass } from 'objection'
import { BaseModel } from '@models/BaseModel'

export interface ContextType {
  userId: number
}

export interface QueryParams {
  limit?: number
  page?: number
  search?: string
  sort?: string
  withArchived?: boolean
}

export interface IPersistenceService<M extends BaseModel> {
  model: ModelClass<M>
  findAll(queryParams?: QueryParams, context?: ContextType): M['QueryBuilderType']
  findById(id, context?: ContextType): M['QueryBuilderType']['SingleQueryBuilderType']
  findOne(obj, context?: ContextType): M['QueryBuilderType']['SingleQueryBuilderType']
  findByField(
    field: { name: string; value: any; operation?: string },
    context?: ContextType,
  ): M['QueryBuilderType']
  findByCriteria(filter, context?: ContextType): M['QueryBuilderType']
  create(data: Partial<M>, context?: ContextType): M['QueryBuilderType']['SingleQueryBuilderType']
  createItems(
    items: Partial<M>[],
    context?: ContextType,
  ): M['QueryBuilderType']['ArrayQueryBuilderType']
  patch(record, data, context?: ContextType)
  delete(id, context?: ContextType)
  count(criteria, context?: ContextType)
  query(context?: ContextType)
  addAndWhere(query, { name, value, operation: string })
  addWhere(query, { name, operation: string, value })
}
