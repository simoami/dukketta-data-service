import { Flow } from '@models/Flow'
import { IPersistenceService } from './IPersistenceService'

export interface IFlowService extends IPersistenceService<Flow> {
  model: any
  getFlows: (req: any) => {}
  getFlowById: (req: any) => {}
  createFlow: (req: any) => {}
  updateFlowById: (req: any) => {}
  deleteFlowById: (req: any) => {}
  duplicateFlowById: (req: any) => {}
}
