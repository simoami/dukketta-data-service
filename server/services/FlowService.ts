// implementation of the operations in the openapi specification
import Joi from 'joi'
import { injectable } from 'inversify'
import { getIdentityFromRequest } from '@lib/common'
import { Errors } from '@lib/errors'
import { Flow } from '@models/Flow'
import { Group } from '@models/Group'
import { PersistenceService } from './PersistenceService'

const flowDuplicateSchema = Joi.object().keys({
  name: Joi.string()
    .min(1)
    .max(80)
    .required(),
  description: Joi.string()
    .max(255)
    .allow('')
    .allow(null),
})

@injectable()
export class FlowService extends PersistenceService<Flow> {
  public model = Flow

  public getFlows = async (req: FastifyRequest) => {
    const userId = getIdentityFromRequest(req)
    if (!userId) {
      throw Errors.AUTH_INVALID_TOKEN()
    }
    const { include } = req.query
    const flows = await this.findAll(req.query)
      .include(include, '[group,entity,project]')
      .where('userId', userId)
    // .where('flows.userId', '=', userId)
    return { flows }
  }

  public getFlowById = async (req: FastifyRequest) => {
    const userId = getIdentityFromRequest(req)
    if (!userId) {
      throw Errors.AUTH_INVALID_TOKEN()
    }

    const { id } = req.params
    const { include } = req.query
    const flow = await this.findById(id).include(include, '[group,entity,project]')
    if (!flow) {
      throw Errors.RESOURCE_NOT_FOUND('flow not found')
    }
    if (flow.userId !== userId) {
      throw Errors.FORBIDDEN()
    }
    return { flow }
  }

  public createFlow = async (req: FastifyRequest) => {
    const userId = getIdentityFromRequest(req)
    if (!userId) {
      throw Errors.AUTH_INVALID_TOKEN()
    }

    // Ensure the entity we're adding to exists and belongs to user
    const group = await Group.query().findById(req.body.groupId)
    if (!group) {
      throw Errors.RESOURCE_NOT_FOUND('Group not found')
    }
    if (group.userId !== userId) {
      throw Errors.FORBIDDEN()
    }

    const body = {
      ...req.body,
      userId, // force add the userId to prevent manipulation of target users
      createdBy: userId,
    }
    delete body.createdAt
    delete body.updatedAt
    delete body.updatedBy
    const flow = await this.model
      .query()
      .insert(body)
      .context({ userId })
    return { flow }
  }

  public updateFlowById = async (req: FastifyRequest) => {
    const userId = getIdentityFromRequest(req)
    if (!userId) {
      throw Errors.AUTH_INVALID_TOKEN()
    }

    const { id } = req.params
    const { include } = req.query
    const body = {
      ...req.body,
      updatedBy: userId,
    }
    delete body.id
    delete body.userId
    delete body.groupId
    delete body.createdAt
    delete body.updatedAt
    delete body.createdBy

    let flow = await this.findById(id)
    if (!flow) {
      throw Errors.RESOURCE_NOT_FOUND('flow not found')
    }
    if (flow.userId !== userId) {
      throw Errors.FORBIDDEN()
    }

    await this.patch(flow, body)
    flow = await flow.$query().include(include, '[group,entity,project]')
    return { flow }
  }

  public deleteFlowById = async (req: FastifyRequest) => {
    const userId = getIdentityFromRequest(req)
    if (!userId) {
      throw Errors.AUTH_INVALID_TOKEN()
    }

    const { id } = req.params
    const flow = await this.findById(id)
    if (!flow) {
      throw Errors.RESOURCE_NOT_FOUND('flow not found')
    }
    if (flow.userId !== userId) {
      throw Errors.FORBIDDEN()
    }
    await this.delete(id, { userId })
    // rep.status(204).send()
    return {}
  }

  // rearrangeFlowById = async (req: FastifyRequest) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) { throw Errors.AUTH_INVALID_TOKEN() }

  //   const { id } = req.params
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

  public duplicateFlowById = async (req: FastifyRequest) => {
    const userId = getIdentityFromRequest(req)
    if (!userId) {
      throw Errors.AUTH_INVALID_TOKEN()
    }

    const { id } = req.params
    const data = req.body
    const { error } = Joi.validate(data, flowDuplicateSchema)
    if (error) {
      throw Errors.VALIDATION_ERROR(error.message)
    }

    const flow = await this.findById(id)
    if (!flow) {
      throw Errors.RESOURCE_NOT_FOUND('flow not found')
    }
    if (flow.userId !== userId) {
      throw Errors.FORBIDDEN()
    }

    const newFlow = {
      ...flow,
      name: data.name || `${flow.name} copy`,
      description: data.description,
      id: undefined,
      userId,
    }
    const created = await Flow.query().insert(newFlow)
    return created
  }
}
