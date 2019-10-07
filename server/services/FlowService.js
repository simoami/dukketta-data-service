// implementation of the operations in the openapi specification
import Flow from 'models/Flow'
import Group from 'models/Group'
import PersistentService from './PersistentService'
import Joi from 'joi'
import { getMembershipFromRequest } from 'lib/common'

const flowDuplicateSchema = Joi.object().keys({
  name: Joi.string()
    .min(1)
    .max(80)
    .required(),
  description: Joi.string()
    .max(255)
    .allow('')
    .allow(null)
})

export default class FlowService extends PersistentService {
  static model = Flow

  getFlows = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const flows = await this.findAll(req.query)
      .include(req.query.include, '[group,entity,project]')
      .where('flows.userId', '=', userId)
    return { flows }
  }

  getFlowById = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const { include } = req.query
    const flow = await this.findById(id).include(include, '[group,entity,project]')

    if (!flow) return rep.notFound('Flow not found')
    if (flow.userId !== userId) return rep.forbidden()
    return { flow }
  }

  createFlow = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    // Ensure the entity we're adding to exists and belongs to user
    const group = await Group.query().findById(req.body.groupId)
    if (!group) return rep.notFound('Group not found')
    if (group.userId !== userId) return rep.forbidden()

    const body = {
      ...req.body,
      projectId: group.projectId,
      entityId: group.entityId,
      userId, // force add the userId to prevent manipulation of target users
      createdBy: userId
    }
    delete body.createdAt
    delete body.updatedAt
    delete body.updatedBy

    const flow = await this.create(body)
    return { flow }
  }

  updateFlowById = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const { include } = req.query
    const body = {
      ...req.body,
      updatedBy: userId
    }
    delete body.id
    delete body.userId
    delete body.projectId
    delete body.entityId
    delete body.groupId
    delete body.createdAt
    delete body.updatedAt
    delete body.createdBy

    let flow = await this.findById(id)
    if (!flow) return rep.notFound('Flow not found')
    if (flow.userId !== userId) return rep.forbidden()

    await this.patch(flow, body)
    flow = await flow.$query().include(include, '[group,entity,project]')
    return { flow }
  }

  deleteFlowById = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const flow = await this.findById(id)
    if (!flow) return rep.notFound('Flow not found')
    if (flow.userId !== userId) return rep.forbidden()
    await this.remove(id)
    // rep.status(204).send()
    return {}
  }

  rearrangeFlowById = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    let { fromIndex, toIndex, toGroupId } = req.data

    // ensure user owns object
    let flow = await this.findById(id)
    if (!flow) return rep.notFound('Flow not found')
    if (flow.userId !== userId) return rep.forbidden()

    // check if flow is moved to another group
    if (toGroupId && flow.groupId !== toGroupId) {
      // TODO check if target group id belongs to user
      let group = await Group.query().findById(toGroupId)
      if (!group) return rep.notFound('Target group not found')
      if (group.userId !== userId) return rep.forbidden('Access to target group forbidden')
    } else {
      toGroupId = flow.groupId
    }
    let flows = await Flow.query()
      .where('flows.groupId', '==', toGroupId)
      .pick(['id', 'groupId', 'sortOrder'])
    // Remove source flow if in collection
    if (flows.find(item => item.id === flow.id)) {
      flows.splice(fromIndex, 1)
    }
    flows.splice(toIndex, 0, flow)
    // TODO update sorting update to use:
    // Ref: https://medium.com/the-missing-bit/keeping-an-ordered-collection-in-postgresql-9da0348c4bbe
    // Alt: https://begriffs.com/posts/2018-03-20-user-defined-order.html

    const promises = flows.reduce((arr, obj, idx) => {
      const newData = {
        groupId: toGroupId,
        sortOrder: idx
      }
      arr.push(Flow.updateAll({ id: obj.id }, newData, req))
      return arr
    }, [])
    return Promise.all(promises)
  }

  duplicateFlowById = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const data = req.body
    const { error } = Joi.validate(data, flowDuplicateSchema)
    if (error) {
      return rep.badRequest(error.message)
    }

    let flow = await this.findById(id)
    if (!flow) return rep.notFound('Flow not found')
    if (flow.userId !== userId) return rep.forbidden()

    const newFlow = {
      ...flow,
      name: data.name || `${f.name} copy`,
      description: data.description,
      id: undefined,
      userId
    }
    const created = await Flow.query().insert(newFlow)
    return created
  }
}
