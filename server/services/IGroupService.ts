import { Group } from '@models/Group'
import { IPersistenceService } from './IPersistenceService'

export interface IGroupService extends IPersistenceService<Group> {
  model: any

  rearrange(id: number, entityId: number, position: number, organizationId: number): void
}
