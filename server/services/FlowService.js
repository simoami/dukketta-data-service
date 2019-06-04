// implementation of the operations in the openapi specification
import Flow from 'models/Flow';
import Group from 'models/Group';
import Joi from 'joi';
import { getIdentityFromRequest } from 'lib/common';

const flowDuplicateSchema = Joi.object().keys({
  name: Joi.string().min(1).max(80).required(),
  description: Joi.string().max(255).allow('').allow(null)
});

export default class FlowService {

  async getFlows(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const { include, search } = req.query
    let qb = Flow.query()
      .skipUndefined()
      .where('flows.userId', '=', userId)
    if (search) {
      qb = qb.where('flows.name', 'ilike', `%${search}%`)
    }
    qb = qb
      .orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }])
      // For security reasons, limit the relations that can be fetched.
      .allowEager('[group,entity,project]')
      .eager(include)
    const flows = await qb
    return { flows: flows }
  }

  async getFlowById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const include = req.query.include
    const flow = await Flow.query()
      .findById(id)
      .allowEager('[group,entity,project]')
      .eager(include)

    if (!flow) return rep.notFound('Flow not found')
    if (flow.userId !== userId) return rep.forbidden()
    return { flow }
  }

  async createFlow(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    // Ensure the entity we're adding to exists and belongs to user
    const group = await Group.query()
      .findById(req.body.groupId)
    if (!group) return rep.notFound('Group not found')
    if (group.userId !== userId) return rep.forbidden()

    const body = {
      ...req.body,
      projectId: group.projectId,
      entityId: group.entityId,
      userId,// force add the userId to prevent manipulation of target users
      createdBy: userId
    };
    delete body.createdAt;
    delete body.updatedAt;
    delete body.updatedBy;

    const flow = await Flow.query().insert(body)
    return { flow }
  }

  async updateFlowById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const include = req.query.include
    const body = {
      ...req.body,
      updatedBy: userId
    };
    delete body.id;
    delete body.userId;
    delete body.projectId;
    delete body.entityId;
    delete body.groupId;
    delete body.createdAt;
    delete body.updatedAt;
    delete body.createdBy;

    let flow = await Flow.query().findById(id)
    if (!flow) return rep.notFound('Flow not found')
    if (flow.userId !== userId) return rep.forbidden()

    await flow.$query().patch(body)
    flow = await flow.$query()
      .allowEager('[group,entity,project]')
      .eager(include)

    return { flow }
  }

  async deleteFlowById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const flow = await Flow.query().findById(id)
    if (!flow) return rep.notFound('Flow not found')
    if (flow.userId !== userId) return rep.forbidden()
    await Flow.query().deleteById(id);
    // rep.status(204).send()
    return {};
  }

  async rearrangeFlowById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id;
    let { fromIndex, toIndex, toGroupId } = req.data;

    // ensure user owns object
    let flow = await Flow.query().findById(id)
    if (!flow) return rep.notFound('Flow not found')
    if (flow.userId !== userId) return rep.forbidden()

        // check if flow is moved to another group
    if (toGroupId  && flow.groupId !== toGroupId) {
      // TODO check if target group id belongs to user
      let group = await Group.query().findById(toGroupId)
      if (!group) return rep.notFound('Target group not found')
      if (group.userId !== userId) return rep.forbidden('Access to target group forbidden')
    } else {
      toGroupId = flow.groupId;
    }
    let flows = await Flow.query().where('flows.groupId', '==', toGroupId).pick(['id', 'groupId', 'sortOrder']);
    // Remove source flow if in collection
    if (flows.find(item => item.id === flow.id)) {
      flows.splice(fromIndex, 1);
    }
    flows.splice(toIndex, 0, flow);
    // TODO update sorting update to use:
    // Ref: https://medium.com/the-missing-bit/keeping-an-ordered-collection-in-postgresql-9da0348c4bbe
    // Alt: https://begriffs.com/posts/2018-03-20-user-defined-order.html

    const promises = flows.reduce((arr, obj, idx) => {
      const newData = {
        groupId: toGroupId,
        sortOrder: idx
      };
      arr.push(Flow.updateAll({ id: obj.id }, newData, req));
      return arr;
    }, []);
    return Promise.all(promises);
  }

  async duplicateFlowById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id;
    const data = req.body;
    const { error } = Joi.validate(data, flowDuplicateSchema);
    if (error) {
      return rep.badRequest(error.message);
    }

    let flow = await Flow.query().findById(id)
    if (!flow) return rep.notFound('Flow not found')
    if (flow.userId !== userId) return rep.forbidden()

    const newFlow = {
      ...flow,
      name: data.name || `${f.name} copy`,
      description: data.description,
      id: undefined,
      userId
    };
    const created = await Flow.query().insert(newFlow)
    return created;
  }

}
