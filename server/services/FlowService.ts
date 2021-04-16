// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { Errors } from '@lib/errors'
import { omit } from '@lib/common'
import { Flow } from '@models/Flow'
import { bulkUpdate } from '@lib/db.utils'
import tables from '../db/lib/tables'
import { PersistenceService } from './PersistenceService'

@injectable()
export class FlowService extends PersistenceService<Flow> {
  public model = Flow

  public duplicateFlow = async (flowId: number, name: string, description?: string) => {
    const flow = await this.findById(flowId)
    if (!flow) {
      throw Errors.RESOURCE_NOT_FOUND('flow not found')
    }

    const data = omit(flow, 'id', 'createdAt', 'updatedAt')

    const newFlow = {
      ...data,
      name: name || `${flow.name} copy`,
      description: description || flow.description,
      sortOrder: flow.sortOrder + 1,
    }
    const created = await Flow.query().insert(newFlow)
    return created
  }

  async rearrange(id: number, groupId: number, position: number, organizationId: number) {
    const flow = await this.findById(id)
    const flows = await this.findByCriteria([
      {
        name: 'flows.groupId',
        value: groupId,
      },
      { name: 'flows.organizationId', value: organizationId },
    ]).orderBy([
      { column: 'sortOrder', order: 'ASC' },
      { column: 'createdAt', order: 'ASC' },
    ])
    // if dropped in the same droppable entity group, pull from existing list first to reinsert at desired location
    if (!groupId || flow.groupId === groupId) {
      const fromIndex = flows.findIndex(item => item.id === id)
      // pull target item from collection to reinsert in proper position
      flows.splice(fromIndex, 1)[0]
    } else {
      flow.groupId = groupId
    }
    flows.splice(position, 0, flow)

    const data = flows.reduce((arr, obj, idx) => {
      arr.push({
        id: obj.id,
        group_id: obj.groupId,
        sort_order: idx,
      })
      return arr
    }, [])

    await bulkUpdate(tables.FLOWS, data)
  }
}
