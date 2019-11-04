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
 * Lists groups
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
 * Gets a group
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the entity
 */
exports.get = async (req, rep) => {
  // const membership = await getMembershipFromRequest(req)
  // const tenant = getTenantFromRequest(req)
  // if (!membership) throw Errors.AUTH_INVALID_TOKEN()
  // // path params are passed as strings
  // const { id } = req.params
  // const { include } = req.query
  // const entity = await entityService.findById(id).include(include, '[groups,project]')
  // if (!entity) throw Errors.RESOURCE_NOT_FOUND()
  // const project = await projectService.getProject(entity.projectId, tenant.id, membership)
  // // ACCESS CHECK
  // project.$requireAccess(membership, 'projects:view')
  // return { entity }
}

/**
 * Create a new group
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

  const entity = await entityService.findById(data.entityId).withTenant(tenant.id)

  if (!entity) throw Errors.RESOURCE_NOT_FOUND()
  const project = await projectService.getProject(entity.projectId, tenant.id, membership)
  // ACCESS CHECK
  // create a group means you can edit the project
  project.$requireAccess(membership, 'projects:edit')

  Object.assign(data, {
    accountId: tenant.id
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
exports.update = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id } = req.params
  // TODO support include
  const { include } = req.query
  let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []

  const data = req.body
  delete data.entityId // moving to another entity is via another api operation
  delete data.accountId

  const group = await groupService
    .findById(id)
    .withTenant(tenant.id)
    .include(['entity'].concat(includes || []), '[flows,entity.project]')

  if (!group) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(group.entity.projectId, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:edit')
  await groupService.patch(group, data, { user: membership })
  return { group }
}

/**
 * Delete a group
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
  let group = await groupService
    .findById(id)
    .withTenant(tenant.id)
    .eager('entity')
  if (!group) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(group.entity.projectId, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:edit')
  await groupService.delete(id)
  rep.code(204).send()
}

/**
 * List a group's flows
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated entity
 */
exports.listGroupFlows = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id } = req.params
  const { include } = req.query
  let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  // includes.push('groups')
  const group = await groupService
    .findById(id)
    .withTenant(tenant.id)
    .eager('entity')
  if (!group) throw Errors.RESOURCE_NOT_FOUND()
  const project = await projectService.getProject(group.entity.projectId, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:view')
  const flows = await getGroupFlows(id, includes)
  return { flows }
}

async function getGroupFlows(id, includes) {
  const flows = await flowService
    .findAll()
    .include(includes, '[group.entity.project]')
    .where('groupId', id)
  return flows
}
