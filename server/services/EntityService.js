// implementation of the operations in the openapi specification
import Entity from 'models/Entity';
import Project from 'models/Project';
import Group from 'models/Group';
import { getIdentityFromRequest } from 'lib/common'

export default class EntityService {

  async getEntities(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const { include, search } = req.query
    let qb = Entity.query()
      .skipUndefined()
      .where('entities.userId', '=', userId)
    if (search) {
      qb = qb.where('entities.name', 'ilike', `%${search}%`)
    }
    qb = qb
      .orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }])
      // For security reasons, limit the relations that can be fetched.
      .allowEager('[project,groups]')
      .eager(include)
      // Order eagerly loaded entities by name.
      .modifyEager('[groups]', qb => qb.orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }]))
    const entities = await qb
    return { entities: entities }
  }

  async getEntityById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const include = req.query.include
    const entity = await Entity.query()
      .findById(id)
      .allowEager('[project,groups]')
      .eager(include)
      .modifyEager('[groups]', qb => qb.orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }]));

    if (!entity) return rep.notFound('Entity not found')
    if (entity.userId !== userId) return rep.forbidden()
    return { entity }
  }

  async createEntity(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    // Ensure the project we're adding to exists and belongs to user
    const project = await Project.query()
      .findById(req.body.projectId)
    if (!project) return rep.notFound('Project not found')
    if (project.userId !== userId) return rep.forbidden()

    const body = {
      ...req.body,
      userId,// force add the userId to prevent manipulation of target users
      createdBy: userId
    };
    delete body.createDefaultGroup;
    delete body.createdAt;
    delete body.updatedAt;
    delete body.updatedBy;

    const entity = await Entity.query().insert(body)

    if (req.body.createDefaultGroup) {
      const group = {
        name: 'Default',
        description: '',
        entityId: entity.id,
        projectId: entity.projectId,
        userId,
        createdBy: userId
      }
      await Group.query().insert(group)
    }
    return { entity }
  }

  async updateEntityById(req, rep) {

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
    delete body.createdAt;
    delete body.updatedAt;
    delete body.createdBy;

    let entity = await Entity.query().findById(id)
    if (!entity) return rep.notFound('Entity not found')
    if (entity.userId !== userId) return rep.forbidden()

    await entity.$query().patch(body)
    entity = await entity.$query()
      .allowEager('[project,groups]')
      .eager(include)
      .modifyEager('[groups]', qb => qb.orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }]));

    return { entity }
  }

  async deleteEntityById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const entity = await Entity.query().findById(id)
    if (!entity) return rep.notFound('Entity not found')
    if (entity.userId !== userId) return rep.forbidden()
    await Entity.query().deleteById(id);
    // rep.status(204).send()
    return {};
  }
}
