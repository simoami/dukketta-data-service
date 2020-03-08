import { Flow } from '@models/Flow'
import { IPersistenceService } from './IPersistenceService'

export interface IFlowService extends IPersistenceService<Flow> {
  model: any
  duplicateFlowById: (req: any) => {}
}
