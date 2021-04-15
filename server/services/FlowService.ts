// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { Errors } from '@lib/errors'
import { omit } from '@lib/common'
import { Flow } from '@models/Flow'
import { PersistenceService } from './PersistenceService'

@injectable()
export class FlowService extends PersistenceService<Flow> {
  public model = Flow

  // rearrangeFlowById = async (req: FastifyRequest) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) { throw Errors.AUTH_INVALID_TOKEN() }

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   let { data: { fromIndex, toIndex, toGroupId } } = req.body

  //   // ensure user owns object
  //   let flow = await this.findById(id)
  //   if (!flow) { throw Errors.RESOURCE_NOT_FOUND('flow not found') }
  //   if (flow.userId !== userId) { throw Errors.FORBIDDEN() }

  //   // check if flow is moved to another group
  //   if (toGroupId && flow.groupId !== toGroupId) {
  //     // TODO check if target group id belongs to user
  //     let group = await Group.query().findById(toGroupId)
  //     if (!group) { throw Errors.RESOURCE_NOT_FOUND('target group not found') }
  //     if (group.userId !== userId) { throw Errors.FORBIDDEN('access to target group forbidden') }
  //   } else {
  //     toGroupId = flow.groupId
  //   }
  //   let flows = await Flow.query()
  //     .where('flows.groupId', '==', toGroupId)
  //     .pick(['id', 'groupId', 'sortOrder'])
  //   // Remove source flow if in collection
  //   if (flows.find(item => item.id === flow.id)) {
  //     flows.splice(fromIndex, 1)
  //   }
  //   flows.splice(toIndex, 0, flow)
  //   // TODO update sorting update to use:
  //   // Ref: https://medium.com/the-missing-bit/keeping-an-ordered-collection-in-postgresql-9da0348c4bbe
  //   // Alt: https://begriffs.com/posts/2018-03-20-user-defined-order.html

  //   const promises = flows.reduce((arr, obj, idx) => {
  //     const newData = {
  //       groupId: toGroupId,
  //       sortOrder: idx
  //     }
  //     arr.push(Flow.updateAll({ id: obj.id }, newData, req))
  //     return arr
  //   }, [])
  //   return Promise.all(promises)
  // }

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
}
