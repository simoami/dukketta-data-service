// implementation of the operations in the openapi specification
import Entity from 'models/Entity'
import PersistentService from './PersistentService'
import ProjectService from './ProjectService'
import GroupService from './GroupService'

export default class EntityService extends PersistentService {
  static model = Entity
  constructor() {
    super()
    this.projectService = new ProjectService()
    this.groupService = new GroupService()
  }

  getEntity = async (id, accountId, identity, includes) => {
    const entity = await this.findById(id)
      .withTenant(accountId)
      .include(include, '[project,groups]')
    if (!entity) {
      throw Errors.RESOURCE_NOT_FOUND()
    }
    // we fetch the project only to run permissions checks and throw errors if access is not allowed
    await this.projectService.getProject(entity.projectId, accountId, identity)
    return entity
  }

  // getEntities = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const entities = await this.findAll(req.query)
  //     .include(req.query.include, '[project,groups]')
  //     .where('entities.userId', '=', userId)
  //   return { entities }
  // }

  // getEntityById = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const { include } = req.query
  //   const entity = await this.findById(id).include(include, '[project,groups]')

  //   if (!entity) return rep.notFound('Entity not found')
  //   if (entity.userId !== userId) return rep.forbidden()
  //   return { entity }
  // }

  // createEntity = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   // Ensure the project we're adding to exists and belongs to user
  //   const project = await Project.query().findById(req.body.projectId)
  //   if (!project) return rep.notFound('Project not found')
  //   if (project.userId !== userId) return rep.forbidden()

  //   const body = {
  //     ...req.body,
  //     userId, // force add the userId to prevent manipulation of target users
  //     createdBy: userId
  //   }
  //   delete body.createDefaultGroup
  //   delete body.createdAt
  //   delete body.updatedAt
  //   delete body.updatedBy

  //   const entity = await this.create(body)

  //   if (req.body.createDefaultGroup) {
  //     const group = {
  //       name: 'Default',
  //       description: '',
  //       entityId: entity.id,
  //       projectId: entity.projectId,
  //       userId,
  //       createdBy: userId
  //     }
  //     await Group.query().insert(group)
  //   }
  //   return { entity }
  // }

  // updateEntityById = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const { include } = req.query
  //   const body = {
  //     ...req.body,
  //     updatedBy: userId
  //   }
  //   delete body.id
  //   delete body.userId
  //   delete body.projectId
  //   delete body.createdAt
  //   delete body.updatedAt
  //   delete body.createdBy

  //   let entity = await this.findById(id)
  //   if (!entity) return rep.notFound('Entity not found')
  //   if (entity.userId !== userId) return rep.forbidden()

  //   await this.patch(entity, body)
  //   entity = await entity.$query().include(include, '[project.groups]')
  //   return { entity }
  // }

  // deleteEntityById = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const entity = await this.findById(id)
  //   if (!entity) return rep.notFound('Entity not found')
  //   if (entity.userId !== userId) return rep.forbidden()
  //   await this.remove(id)
  //   // rep.status(204).send()
  //   return {}
  // }
}
