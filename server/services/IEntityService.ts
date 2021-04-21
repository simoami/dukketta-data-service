import { RelationExpression } from 'objection'
import { Entity } from '@models/Entity'
import { IPersistenceService } from './IPersistenceService'

export interface IEntityService extends IPersistenceService<Entity> {
  model: any
  getEntity(id: number, tenant: any, membership: any, includes?: RelationExpression<Entity>): void
  rearrange(id: number, position: number, organizationId: number): void
}
