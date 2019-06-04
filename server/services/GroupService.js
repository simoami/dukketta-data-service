// implementation of the operations in the openapi specification
import Group from 'models/Group';
import Entity from 'models/Entity';
import { getIdentityFromRequest } from 'lib/common'

export default class GroupService {

  async getGroups(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const { include, search } = req.query
    let qb = Group.query()
      .skipUndefined()
      .where('groups.userId', '=', userId)
    if (search) {
      qb = qb.where('groups.name', 'ilike', `%${search}%`)
    }
    qb = qb
      .orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }])
      // For security reasons, limit the relations that can be fetched.
      .allowEager('[flows]')
      .eager(include)
      // Order eagerly loaded groups by name.
      .modifyEager('[flows]', qb => qb.orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }]));
    const groups = await qb
    return { groups: groups }
  }

  async getGroupById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const include = req.query.include
    const group = await Group.query()
      .findById(id)
      .allowEager('[flows]')
      .eager(include)
      .modifyEager('[flows]', qb => qb.orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }]));

    if (!group) return rep.notFound('Group not found')
    if (group.userId !== userId) return rep.forbidden()
    return { group }
  }

  async createGroup(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    // Ensure the entity we're adding to exists and belongs to user
    const entity = await Entity.query()
      .findById(req.body.entityId)
    if (!entity) return rep.notFound('Entity not found')
    if (entity.userId !== userId) return rep.forbidden()

    const body = {
      ...req.body,
      projectId: entity.projectId,
      userId,// force add the userId to prevent manipulation of target users
      createdBy: userId
    };
    delete body.createdAt;
    delete body.updatedAt;
    delete body.updatedBy;

    const group = await Group.query().insert(body)
    return { group }
  }

  async updateGroupById(req, rep) {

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
    delete body.createdAt;
    delete body.updatedAt;
    delete body.createdBy;

    let group = await Group.query().findById(id)
    if (!group) return rep.notFound('Group not found')
    if (group.userId !== userId) return rep.forbidden()

    await group.$query().patch(body)
    group = await group.$query()
      .allowEager('[flows]')
      .eager(include)
      .modifyEager('[flows]', qb => qb.orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }]));

    return { group }
  }

  async deleteGroupById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const group = await Group.query().findById(id)
    if (!group) return rep.notFound('Group not found')
    if (group.userId !== userId) return rep.forbidden()
    await Group.query().deleteById(id);
    // rep.status(204).send()
    return {};
  }

  async getGroupFlowsById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const group = await Group.query()
      .findById(id)

    if (!group) return rep.notFound('Group not found')
    if (group.userId !== userId) return rep.forbidden()

    const { include, search } = req.query
    let qb = group.$relatedQuery('flows')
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
}
