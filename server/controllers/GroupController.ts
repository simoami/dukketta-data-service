/**
 * API Group Controller
 * @module
 */

import Joi from 'joi'
import {
  getMembershipFromRequest,
  getTenantFromRequest,
  hashIdToId,
  omit,
  joiValidate,
  getTokenOrKey,
} from '@lib/common'
import { Errors } from '@lib/errors'
// import FlowService from '@services/FlowService'
import { requireAuthenticated } from '@services/AuthService'
import { IProjectService } from '@services/IProjectService'
import { IEntityService } from '@services/IEntityService'
import { IGroupService } from '@services/IGroupService'
import { Group } from '@models/Group'
import { IMembershipService } from '@services/IMembershipService'
import { INotificationService, PubSubOperation } from '@services/INotificationService'
import { ProjectScopes } from '@lib/enums'
import { can } from '@lib/policy'
import { TYPES } from '../typings/inversify'
import { container } from '../inversify.config'

const projectService = container.get<IProjectService>(TYPES.ProjectService)
const entityService = container.get<IEntityService>(TYPES.EntityService)
const groupService = container.get<IGroupService>(TYPES.GroupService)
const membershipService = container.get<IMembershipService>(TYPES.MembershipService)
const notificationService = container.get<INotificationService>(TYPES.NotificationService)
// const flowService = new FlowService()

// /**
//  * Lists groups
//  * @async
//  * @param {Request} request the request object
//  * @param {Reply} reply the response object
//  * @returns {Response} the response object containing the list of entities
//  */
// export const list = async (req: FastifyRequest) => {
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

// /**
//  * Gets a group
//  * @async
//  * @param {Request} request the request object
//  * @param {Reply} reply the response object
//  * @returns {Response} the response object containing the entity
//  */
// export const get = async (req: FastifyRequest) => {
//   const membership = await getMembershipFromRequest(req)
//   const tenant = getTenantFromRequest(req)
//   if (!membership) throw Errors.AUTH_INVALID_TOKEN()
//   // path params are passed as strings
//   const id = parseInt(hashIdToId(req.params.id), 10)
//   const { include } = req.query
//   const entity = await entityService.findById(id).include(include, '[groups,project]')
//   if (!entity) throw Errors.RESOURCE_NOT_FOUND()
//   const project = await projectService.getProject(entity.projectId, tenant.id, membership)
//   // ACCESS CHECK
// await can(getTokenOrKey(req))
//   .access(ProjectScopes.UPDATE_PROJECTS, project)
//   .of(req.tenant?.id)
//   .orThrow()
//   return { entity }
// }

/**
 * Create a new group
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the created entity
 */
export const create = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  joiValidate<Partial<Group>>(
    {
      name: Joi.string().required(),
      description: Joi.string().allow('', null),
      entityId: Joi.string().required(),
    },
    req.body,
  )

  const data: Partial<Group> = {
    ...(req.body as Group),
    entityId: parseInt(hashIdToId(req.body.entityId), 10),
  }

  const entity = await entityService.findById(data.entityId).withTenant(organization.id)

  if (!entity) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(entity.projectId, organization, membership)
  // ACCESS CHECK
  // create a group means you can edit the project
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  Object.assign(data, {
    organizationId: organization.id,
  })

  const group = await groupService.create(data)
  return { group }
}

/**
 * Update a group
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
  const includes = include ? include.replace(/[\[\]]/g, '').split(',') : []

  const data = omit(req.body as Group, 'id', 'entityId', 'organizationId', 'createdAt', 'updatedAt')

  joiValidate<Partial<Group>>(
    {
      id: Joi.number().required(),
      name: Joi.string().required(),
      description: Joi.string().allow('', null),
    },
    { ...data, id },
  )

  const group = await groupService
    .findById(id)
    .withTenant(organization.id)
    .include(['entity'].concat(includes || []), '[flows,entity.project]')

  if (!group) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(group.entity.projectId, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  await groupService.patch(group, data, { userId: membership.userId })
  return { group }
}

/**
 * Delete a group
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
  const group = await groupService
    .findById(id)
    .withTenant(organization.id)
    .withGraphFetched('entity')
  if (!group) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(group.entity.projectId, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  await groupService.delete(id)
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.UPDATE, organization.id)
  rep.code(204).send()
}

export const rearrange = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const entityId = parseInt(hashIdToId(req.query.entityId) || '0', 10)
  const position = parseInt(req.query.position, 10)

  joiValidate(
    {
      id: Joi.number().required(),
      position: Joi.number().required(),
      entityId: Joi.number(),
    },
    { id, position, entityId },
  )

  const group = await groupService
    .findById(id)
    .withTenant(organization.id)
    .withGraphFetched('entity')

  if (!group) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(group.entity.projectId, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()
  if (entityId && entityId !== group.entityId) {
    // check that the target group belongs to the current project
    const entity = await entityService.findById(entityId).withTenant(organization.id)
    if (entity.projectId !== project.id)
      throw Errors.FORBIDDEN(
        `target entity '${req.query.entityId}' does not exist in the current project`,
      )
  }

  const entityIdOrDefault = entityId || group.entityId
  await groupService.rearrange(id, entityIdOrDefault, position, organization.id)
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.UPDATE, organization.id)
  rep.code(204).send()
}

// /**
//  * List a group's flows
//  * @async
//  * @param {Request} request the request object
//  * @param {Reply} reply the response object
//  * @returns {Response} the response object containing the updated entity
//  */
// export const listGroupFlows = async (req: FastifyRequest) => {
//   requireAuthenticated(req)
//   const membership = await getMembershipFromRequest(req)
//   const tenant = getTenantFromRequest(req)
//   if (!membership) {
//     throw Errors.FORBIDDEN()
//   }

//   // path params are passed as strings
//   const id = parseInt(hashIdToId(req.params.id), 10)
//   const { include } = req.query
//   let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
//   // includes.push('groups')
//   const group = await groupService
//     .findById(id)
//     .withTenant(tenant.id)
//     .withGraphFetched('entity')
//   if (!group) {
//     throw Errors.RESOURCE_NOT_FOUND()
//   }
//   const project = await projectService.getProject(group.entity.projectId, tenant.id, membership)
//   // ACCESS CHECK
// await can(getTokenOrKey(req))
//   .access(ProjectScopes.UPDATE_PROJECTS, project)
//   .of(req.tenant?.id)
//   .orThrow()
//   const flows = await getGroupFlows(id, includes)
//   return { flows }
// }

// async function getGroupFlows(id, includes) {
//   const flows = await flowService
//     .findAll()
//     .include(includes, '[group.entity.project]')
//     .where('groupId', id)
//   return flows
// }
