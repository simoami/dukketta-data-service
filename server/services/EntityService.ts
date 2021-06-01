// implementation of the operations in the openapi specification
import { RelationExpression } from 'objection'
import { injectable } from 'inversify'
import { Errors } from '@lib/errors'
import { Entity } from '@models/Entity'
import { Membership } from '@models/Membership'
import { Organization } from '@models/Organization'
import { bulkUpdate } from '@lib/db.utils'
import tables from '../db/lib/tables'
import { TYPES } from '../typings/inversify'
import { PersistenceService } from './PersistenceService'
import { IProjectService } from './IProjectService'
import { lazyInject } from '../inversify.config'
import { IEntityService } from './IEntityService'

@injectable()
export class EntityService extends PersistenceService<Entity> implements IEntityService {
  public model = Entity

  @lazyInject(TYPES.ProjectService) private projectService: IProjectService

  public getEntity = async (
    id: number,
    tenant: Organization,
    membership: Membership,
    includes?: RelationExpression<Entity>,
  ) => {
    const entity = await this.findById(id)
      .withTenant(tenant.id)
      .include(includes, '[project,groups]')
    if (!entity) {
      throw Errors.RESOURCE_NOT_FOUND()
    }
    // we fetch the project only to run permissions checks and throw errors if access is not allowed
    await this.projectService.getProject(entity.projectId, tenant, membership)
    return entity
  }

  public rearrange = async (id: number, position: number, organizationId: number) => {
    const entity = await this.findById(id)
    const entities = await this.findByCriteria([
      {
        name: 'entities.projectId',
        value: entity.projectId,
      },
      { name: 'entities.organizationId', value: organizationId },
    ]).orderBy([
      { column: 'sortOrder', order: 'ASC' },
      { column: 'createdAt', order: 'ASC' },
    ])
    const fromIndex = entities.findIndex(item => item.id === id)
    // pull target item from collection to reinsert in proper position
    entities.splice(fromIndex, 1)[0]
    entities.splice(position, 0, entity)

    const data = entities.reduce((arr, obj, idx) => {
      arr.push({
        id: obj.id,
        sort_order: idx,
      })
      return arr
    }, [])
    await bulkUpdate(tables.ENTITIES, data)
  }

  // getEntities = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const entities = await this.findAll(req.query)
  //     .include(req.query.include, '[project,groups]')
  //     .where('entities.userId', '=', userId)
  //   return { entities }
  // }

  // getEntityById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const { include } = req.query
  //   const entity = await this.findById(id).include(include, '[project,groups]')

  //   if (!entity) return rep.notFound('Entity not found')
  //   if (entity.userId !== userId) return rep.forbidden()
  //   return { entity }
  // }

  // createEntity = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   // Ensure the project we're adding to exists and belongs to user
  //   const project = await Project.query().findById(req.body.projectId)
  //   if (!project) return rep.notFound('Project not found')
  //   if (project.userId !== userId) return rep.forbidden()

  //   const body = {
  //     ...req.body,
  //     userId, // force add the userId to prevent manipulation of target users
  //   }
  //   delete body.createDefaultGroup
  //   delete body.createdAt
  //   delete body.updatedAt

  //   const entity = await this.create(body)

  //   if (req.body.createDefaultGroup) {
  //     const group = {
  //       name: 'Default',
  //       description: '',
  //       entityId: entity.id,
  //       projectId: entity.projectId,
  //       userId,
  //     }
  //     await Group.query().insert(group)
  //   }
  //   return { entity }
  // }

  // updateEntityById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const { include } = req.query
  //   const body = {
  //     ...req.body,
  //   }
  //   delete body.id
  //   delete body.userId
  //   delete body.projectId
  //   delete body.createdAt
  //   delete body.updatedAt

  //   let entity = await this.findById(id)
  //   if (!entity) return rep.notFound('Entity not found')
  //   if (entity.userId !== userId) return rep.forbidden()

  //   await this.patch(entity, body)
  //   entity = await entity.$query().include(include, '[project.groups]')
  //   return { entity }
  // }

  // deleteEntityById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const entity = await this.findById(id)
  //   if (!entity) return rep.notFound('Entity not found')
  //   if (entity.userId !== userId) return rep.forbidden()
  //   await this.remove(id)
  //   // rep.status(204).send()
  //   return {}
  // }
}
