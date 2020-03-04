import { RelationExpression } from 'objection'
import { Entity } from '@models/Entity'
import { IPersistenceService } from './IPersistenceService'

export interface IEntityService extends IPersistenceService<Entity> {
  model: any
  getEntity: (id: string, tenant: any, membership: any, includes?: RelationExpression<Entity>) => {}
}
