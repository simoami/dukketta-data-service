import { Group } from '@models/Group'
import { IPersistenceService } from './IPersistenceService'

export interface IGroupService extends IPersistenceService<Group> {
  model: any
}
