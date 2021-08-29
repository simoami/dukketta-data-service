/**
 * API Entity Controller
 * @module
 */

import Joi from 'joi'
import {
  getMembershipFromRequest,
  getTenantFromRequest,
  hashIdToId,
  omit,
  getTokenOrKey,
  joiValidate,
} from '@lib/common'
import { Errors } from '@lib/errors'
import { requireAuthenticated } from '@services/AuthService'
import { IProjectService } from '@services/IProjectService'
import { IEntityService } from '@services/IEntityService'
import { IGroupService } from '@services/IGroupService'
import { Entity } from '@models/Entity'
import { IMembershipService } from '@services/IMembershipService'
import { INotificationService, PubSubOperation } from '@services/INotificationService'
import { ProjectScopes } from '@lib/enums'
import { can } from '@lib/policy'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const projectService = container.get<IProjectService>(TYPES.ProjectService)
const entityService = container.get<IEntityService>(TYPES.EntityService)
const groupService = container.get<IGroupService>(TYPES.GroupService)
const membershipService = container.get<IMembershipService>(TYPES.MembershipService)
const notificationService = container.get<INotificationService>(TYPES.NotificationService)

/**
 * Lists entities
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of entities
 */
// export const list = async (req: FastifyRequest, rep: FastifyReply) => {
//   const membership = await getMembershipFromRequest(req)
//   const tenant = getTenantFromRequest(req)
//   if (!membership) throw Errors.AUTH_INVALID_TOKEN()

//   const { include } = req.query
//   let entities = await entityService
//     .findAll(req.query)
//     .withTenant(tenant.id)
//     .include(
//       [include, 'entityMembership.role.permissions'],
//       '[entities,entityMembership.role.permissions]'
//     )
//     .modifyGraph('entityMembership', builder => {
//       builder.where('membershipId', membership.id)
//     })

//   entities = entities.filter(entity => {
//     if (entity.$isOwner(membership)) return true
//     if (!entity.public) return false
//     if (membership.$hasAccess('entities:view')) return true
//     return entity.$hasAccess('entities:view')
//   })
//   entities.forEach(p => {
//     p.permissions =
//       (p.entityMembership && p.entityMembership.role && p.entityMembership.role.permissions.slug) ||
//       []
//     delete p.entityMembership
//   })
//   // .where('entities.userId', '=', userId)
//   return { entities }
// }

/**
 * Gets a entity
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the entity
 */
export const get = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { include } = req.query

  const entity = await entityService
    .findById(id)
    .withTenant(organization.id)
    .include(include, '[groups.flows,project]')
  if (!entity) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(entity.projectId, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  return { entity }
}

/**
 * Create a new entity
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the created entity
 */
export const create = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  // TODO validate model
  const data = req.body as Entity
  data.projectId = parseInt(hashIdToId(data.projectId), 10)

  const createDefaultGroup = data.createDefaultGroup
  Object.assign(data, {
    organizationId: organization.id,
  })
  delete data.createDefaultGroup

  const project = await projectService.getProject(data.projectId, organization, membership)
  // ACCESS CHECK
  // create an entity means you can edit the project
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  const entity = await entityService.model
    .query()
    .insert(data)
    .context({ userId: membership.userId })
  if (createDefaultGroup) {
    await groupService.model
      .query()
      .insert({
        name: 'Default',
        entityId: entity.id,
        organizationId: organization.id,
      })
      .context({ userId: membership.userId })
  }
  return { entity }
}

/**
 * Update a entity
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated entity
 */
export const update = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  // TODO support include
  const { include } = req.query
  const data = omit(req.body as Entity, 'id', 'projectId', 'organizationId', 'createDefaultGroup')

  const entity = await entityService
    .findById(id)
    .withTenant(organization.id)
    .include(include, '[groups,project]')
  if (!entity) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(entity.projectId, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  await entityService.patch(entity, data, { userId: membership.userId })
  return { entity }
}

/**
 * Delete a entity
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object
 */
export const destroy = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const entity = await entityService.findById(id).withTenant(organization.id)
  if (!entity) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(entity.projectId, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  await entityService.delete(id)
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.UPDATE, organization.id)
  rep.code(204).send()
}

/**
 * List a entity's entities
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated entity
 */
export const listEntityGroups = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { include, ...queryParams } = req.query
  const includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  // includes.push('groups')
  const entity = await entityService.findById(id).withTenant(tenant.id)
  if (!entity) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(entity.projectId, tenant, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  const groups = await getEntityGroups(id, includes, queryParams)
  return { groups }
}

export const rearrange = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const position = parseInt(req.query.position, 10)

  joiValidate(
    {
      id: Joi.number().required(),
      position: Joi.number().required(),
    },
    { id, position },
  )

  const entity = await entityService.findById(id).withTenant(organization.id)

  if (!entity) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(entity.projectId, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  await entityService.rearrange(id, position, organization.id)
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.UPDATE, organization.id)
  rep.code(204).send()
}

async function getEntityGroups(id, includes, queryParams) {
  const groups = await groupService
    .findAll(queryParams)
    .include(includes, '[project,entity,flows]')
    .where('entityId', id)
  return groups
}
