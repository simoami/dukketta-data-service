// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { Group } from '@models/Group'
import { PersistenceService } from './PersistenceService'

@injectable()
export class GroupService extends PersistenceService<Group> {
  public model = Group

  // getGroups = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const groups = await this.findAll(req.query)
  //     .include(req.query.include, '[flows]')
  //     .where('groups.userId', '=', userId)
  //   return { groups }
  // }

  // getGroupById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const { include } = req.query
  //   const group = await this.findById(id).include(include, '[flows]')

  //   if (!group) return rep.notFound('Group not found')
  //   if (group.userId !== userId) return rep.forbidden()
  //   return { group }
  // }

  // createGroup = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   // Ensure the entity we're adding to exists and belongs to user
  //   const entity = await Entity.query().findById(req.body.entityId)
  //   if (!entity) return rep.notFound('Entity not found')
  //   if (entity.userId !== userId) return rep.forbidden()

  //   const body = {
  //     ...req.body,
  //     projectId: entity.projectId,
  //     userId, // force add the userId to prevent manipulation of target users
  //     createdBy: userId
  //   }
  //   delete body.createdAt
  //   delete body.updatedAt
  //   delete body.updatedBy

  //   const group = await this.create(body)
  //   return { group }
  // }

  // updateGroupById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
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
  //   delete body.entityId
  //   delete body.createdAt
  //   delete body.updatedAt
  //   delete body.createdBy

  //   let group = await this.findById(id)
  //   if (!group) return rep.notFound('Group not found')
  //   if (group.userId !== userId) return rep.forbidden()

  //   await this.patch(group, body)
  //   group = await group.$query().include(include, '[flows]')
  //   return { group }
  // }

  // deleteGroupById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const group = await this.findById(id)
  //   if (!group) return rep.notFound('Group not found')
  //   if (group.userId !== userId) return rep.forbidden()
  //   await this.remove(id)
  //   // rep.status(204).send()
  //   return {}
  // }

  // getGroupFlowsById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const group = await this.findById(id)

  //   if (!group) return rep.notFound('Group not found')
  //   if (group.userId !== userId) return rep.forbidden()

  //   const { include, search } = req.query
  //   let qb = group.$relatedQuery('flows')
  //   if (search) {
  //     qb = qb.where('flows.name', 'ilike', `%${search}%`)
  //   }
  //   qb = qb
  //     .orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }])
  //     // For security reasons, limit the relations that can be fetched.
  //     .allowGraph('[group,entity,project]')
  //     .withGraphFetched(include)
  //   const flows = await qb
  //   return { flows: flows }
  // }
}
