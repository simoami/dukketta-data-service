/**
 * API Entity Controller
 * @module
 */

import { getMembershipFromRequest, getTenantFromRequest } from 'lib/common'
import EntityService from 'services/EntityService'
import ProjectService from 'services/ProjectService'
import GroupService from 'services/GroupService'
import { requireAuthenticated } from 'services/AuthService'
import Errors from 'lib/errors'

const projectService = new ProjectService()
const entityService = new EntityService()
const groupService = new GroupService()

/**
 * Lists entities
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of entities
 */
// exports.list = async (req, rep) => {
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
//     .modifyEager('entityMembership', builder => {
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
exports.get = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id } = req.params
  const { include } = req.query

  const entity = await entityService
    .findById(id)
    .withTenant(tenant.id)
    .include(include, '[groups.flows,project]')
  if (!entity) throw Errors.RESOURCE_NOT_FOUND()
  const project = await projectService.getProject(entity.projectId, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:view')
  return { entity }
}

/**
 * Create a new entity
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the created entity
 */
exports.create = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()
  // TODO validate model
  const data = req.body
  const createDefaultGroup = data.createDefaultGroup
  Object.assign(data, {
    accountId: tenant.id
  })
  delete data.createDefaultGroup

  const project = await projectService.getProject(data.projectId, tenant.id, membership)
  // ACCESS CHECK
  // create an entity means you can edit the project
  project.$requireAccess(membership, 'projects:edit')

  const entity = await entityService.create(data)
  if (createDefaultGroup) {
    await groupService.create({
      name: 'Default',
      entityId: entity.id,
      accountId: tenant.id
    })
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
exports.update = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id } = req.params
  // TODO support include
  const { include } = req.query
  const data = req.body
  delete data.projectId
  delete data.accountId
  delete data.createDefaultGroup
  let entity = await entityService
    .findById(id)
    .withTenant(tenant.id)
    .include(include, '[groups,project]')
  if (!entity) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(entity.projectId, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:edit')
  await entityService.patch(entity, data, { user: membership })
  return { entity }
}

/**
 * Delete a entity
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object
 */
exports.delete = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id } = req.params
  let entity = await entityService.findById(id).withTenant(tenant.id)
  if (!entity) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(entity.projectId, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:edit')
  await entityService.delete(id)
  rep.code(204).send()
}

/**
 * List a entity's entities
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated entity
 */
exports.listEntityGroups = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id } = req.params
  const { include, ...queryParams } = req.query
  let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  // includes.push('groups')
  const entity = await entityService.findById(id).withTenant(tenant.id)
  if (!entity) throw Errors.RESOURCE_NOT_FOUND()
  const project = await projectService.getProject(entity.projectId, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:view')
  const groups = await getEntityGroups(id, includes, queryParams)
  return { groups }
}

async function getEntityGroups(id, includes, queryParams) {
  const groups = await groupService
    .findAll(queryParams)
    .include(includes, '[project,entity,flows]')
    .where('entityId', id)
  return groups
}
