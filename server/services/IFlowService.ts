import { Flow } from '@models/Flow'
import { IPersistenceService } from './IPersistenceService'

export interface IFlowService extends IPersistenceService<Flow> {
  model: any
  duplicateFlow: (flowId: number, name: string, description?: string) => {}
  rearrange(id: number, groupId: number, position: number, organizationId: number): void
}
