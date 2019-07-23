/**
 * API Entity Controller
 * @module
 */

import { getIdentityFromRequest, getTenantFromRequest } from 'lib/common'
import { requireAuth } from 'services/AuthService'
import EntityService from 'services/EntityService'
import ProjectService from 'services/ProjectService'
import GroupService from 'services/GroupService'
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
//   // requireAuth(req.accessToken)
//   const identity = await getIdentityFromRequest(req)
//   const tenant = getTenantFromRequest(req)
//   if (!identity) throw Errors.AUTH_INVALID_TOKEN()

//   const { include } = req.query
//   let entities = await entityService
//     .findAll(req.query)
//     .withTenant(tenant.id)
//     .include(
//       [include, 'entityMembership.role.permissions'],
//       '[entities,entityMembership.role.permissions]'
//     )
//     .modifyEager('entityMembership', builder => {
//       builder.where('membershipId', identity.id)
//     })

//   entities = entities.filter(entity => {
//     if (entity.$isOwner(identity)) return true
//     if (!entity.public) return false
//     if (identity.$hasAccess('entities:view')) return true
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
  const identity = await getIdentityFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!identity) throw Errors.AUTH_INVALID_TOKEN()

  // path params are passed as strings
  const { id } = req.params
  const { include } = req.query

  const entity = await entityService
    .findById(id)
    .withTenant(tenant.id)
    .include(include, '[groups,project]')
  if (!entity) throw Errors.RESOURCE_NOT_FOUND()
  const project = await projectService.getProject(entity.projectId, tenant.id, identity)
  // ACCESS CHECK
  project.$requireAccess(identity, 'projects:view')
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
  const identity = await getIdentityFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!identity) throw Errors.AUTH_INVALID_TOKEN()
  // TODO validate model
  const data = req.body
  const createDefaultGroup = data.createDefaultGroup
  Object.assign(data, {
    accountId: tenant.id,
    userId: identity.userId
  })
  delete data.createDefaultGroup

  const project = await projectService.getProject(data.projectId, tenant.id, identity)
  // ACCESS CHECK
  // create an entity means you can edit the project
  project.$requireAccess(identity, 'projects:edit')

  const entity = await entityService.create(data)
  if (createDefaultGroup) {
    await groupService.create({
      name: 'Default',
      entityId: entity.id,
      projectId: project.id,
      accountId: tenant.id,
      userId: identity.userId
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
  const identity = await getIdentityFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!identity) throw Errors.AUTH_INVALID_TOKEN()

  // path params are passed as strings
  const { id } = req.params
  // TODO support include
  const { include } = req.query
  const data = req.body
  delete data.projectId
  delete data.accountId
  delete data.userId
  let entity = await entityService
    .findById(id)
    .withTenant(tenant.id)
    .include(include, '[groups,project]')
  if (!entity) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(entity.projectId, tenant.id, identity)
  // ACCESS CHECK
  project.$requireAccess(identity, 'projects:edit')
  await entityService.patch(entity, data)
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
  const identity = await getIdentityFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!identity) throw Errors.AUTH_INVALID_TOKEN()

  // path params are passed as strings
  const { id } = req.params
  let entity = await entityService.findById(id).withTenant(tenant.id)
  if (!entity) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(entity.projectId, tenant.id, identity)
  // ACCESS CHECK
  project.$requireAccess(identity, 'projects:edit')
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
  const identity = await getIdentityFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!identity) throw Errors.AUTH_INVALID_TOKEN()

  // path params are passed as strings
  const { id } = req.params
  const { include } = req.query
  let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  // includes.push('groups')
  const entity = await entityService.findById(id).withTenant(tenant.id)
  if (!entity) throw Errors.RESOURCE_NOT_FOUND()
  const project = await projectService.getProject(entity.projectId, tenant.id, identity)
  // ACCESS CHECK
  project.$requireAccess(identity, 'projects:view')
  const groups = await getEntityGroups(id, includes)
  return { groups }
}

async function getEntityGroups(id, includes) {
  const groups = await groupService
    .findAll()
    .include(includes, '[project,entity,flows]')
    .where('entityId', id)
  return groups
}
