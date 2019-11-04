/**
 * API Flow Controller
 * @module
 */

import { getMembershipFromRequest, getTenantFromRequest } from 'lib/common'
import FlowService from 'services/FlowService'
import ProjectService from 'services/ProjectService'
import GroupService from 'services/GroupService'
import { requireAuthenticated } from 'services/AuthService'
import Errors from 'lib/errors'

const projectService = new ProjectService()
const flowService = new FlowService()
const groupService = new GroupService()

/**
 * Lists flows
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of flows
 */
// exports.list = async (req, rep) => {
//   const membership = await getMembershipFromRequest(req)
//   const tenant = getTenantFromRequest(req)
//   if (!membership) throw Errors.AUTH_INVALID_TOKEN()

//   const { include } = req.query
//   let flows = await flowService
//     .findAll(req.query)
//     .withTenant(tenant.id)
//     .include(
//       [include, 'flowMembership.role.permissions'],
//       '[flows,flowMembership.role.permissions]'
//     )
//     .modifyEager('flowMembership', builder => {
//       builder.where('membershipId', membership.id)
//     })

//   flows = flows.filter(flow => {
//     if (flow.$isOwner(membership)) return true
//     if (!flow.public) return false
//     if (membership.$hasAccess('flows:view')) return true
//     return flow.$hasAccess('flows:view')
//   })
//   flows.forEach(p => {
//     p.permissions =
//       (p.flowMembership && p.flowMembership.role && p.flowMembership.role.permissions.slug) ||
//       []
//     delete p.flowMembership
//   })
//   // .where('flows.userId', '=', userId)
//   return { flows }
// }

/**
 * Gets a flow
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the flow
 */
exports.get = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()
  // path params are passed as strings
  const { id } = req.params
  const { include } = req.query
  const flow = await flowService
    .findById(id)
    .withTenant(tenant.id)
    .include(include, '[group.entity.project,entity.project,project]')
  if (!flow) throw Errors.RESOURCE_NOT_FOUND()
  const project = await projectService.getProject(
    flow.group.entity.projectId,
    tenant.id,
    membership
  )
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:view')
  return { flow }
}

/**
 * Create a new flow
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the created flow
 */
exports.create = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()
  // TODO validate model
  const data = req.body

  const group = await groupService
    .findById(data.groupId)
    .withTenant(tenant.id)
    .eager('entity')

  if (!group) throw Errors.RESOURCE_NOT_FOUND()
  const project = await projectService.getProject(group.entity.projectId, tenant.id, membership)
  // ACCESS CHECK
  // create a group means you can edit the project
  project.$requireAccess(membership, 'projects:edit')

  Object.assign(data, {
    accountId: tenant.id
  })

  const flow = await flowService.create(data)
  return { flow }
}

/**
 * Update a flow
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated flow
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
  delete data.groupId
  delete data.accountId
  delete data.project
  delete data.entity
  delete data.group

  const flow = await flowService
    .findById(id)
    .withTenant(tenant.id)
    .include(['group.entity'].concat(includes || []), '[group.entity.project]')

  if (!flow) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(
    flow.group.entity.projectId,
    tenant.id,
    membership
  )
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:edit')
  await flowService.patch(flow, data, { user: membership })
  return { flow }
}

/**
 * Delete a flow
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
  const flow = await flowService
    .findById(id)
    .withTenant(tenant.id)
    .eager('group.entity')
  if (!flow) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(
    flow.group.entity.projectId,
    tenant.id,
    membership
  )
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:edit')
  await flowService.delete(id)
  rep.code(204).send()
}

/**
 * List a flow's flows
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated flow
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
    .include(includes, '[group,flow,project]')
    .where('groupId', id)
  return flows
}
