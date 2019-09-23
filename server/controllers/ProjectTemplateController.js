/**
 * API Project Template Controller
 * @module
 */

import { getMembershipFromRequest, getTenantFromRequest } from 'lib/common'
import ProjectTemplateService from 'services/ProjectTemplateService'
import ProjectService from 'services/ProjectService'
import { requireAuthenticated } from 'services/AuthService'
import Errors from 'lib/errors'

const projectTemplateService = new ProjectTemplateService()
const projectService = new ProjectService()

/**
 * Lists projects
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of projects
 */
exports.list = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  const { include } = req.query
  let templates = await projectTemplateService
    .findAll(req.query)
    .withTenant(tenant.id)
    .where('userId', membership.userId)
    .orWhere('shared', true)
  // ACCESS CHECK
  return { templates }
}

/**
 * Gets a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the project
 */
exports.get = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id } = req.params
  const { include } = req.query
  let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []

  const template = await projectTemplateService.findById(id).where('accountId', tenant.id)
  if (!template) throw Errors.RESOURCE_NOT_FOUND()

  return { template }
}

/**
 * Create a new project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the created project
 */
exports.create = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()
  // ACCESS CHECK
  if (!membership.$hasAccess('projects:create')) {
    throw Errors.AUTH_UNAUTHORIZED()
  }
  // path params are passed as strings
  const data = req.body
  delete data.createdAt
  delete data.updatedAt
  delete data.createdBy
  delete data.updatedBy

  Object.assign(data, {
    accountId: tenant.id,
    userId: membership.userId
  })
  const project = await projectService.getProject(data.projectId, tenant.id, membership)
  if (!project) throw Errors.RESOURCE_NOT_FOUND()

  // ACCESS CHECK
  // user should be able to read a project before
  project.$requireAccess(membership, 'projects:view')

  const projectGraph = await projectService.getProjectGraph(data.projectId)
  const json = JSON.stringify(projectGraph)
  data.data = Buffer.from(json).toString('base64')
  const template = await projectTemplateService.create(data, {
    user: membership
  })
  await template.$enrichAudit()
  return { template }
}

/**
 * Update a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated project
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
  delete data.accountId
  delete data.userId
  delete data.createdAt
  delete data.updatedAt
  delete data.createdBy
  delete data.updatedBy

  let project = await projectService.getProject(id, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:edit')
  await projectService.patch(project, data, { user: membership })

  project.$buildMembers(membership)
  await project.$enrichAudit()
  return { project }
}

/**
 * Delete a project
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
  const template = await projectTemplateService.findById(id).withTenant(tenant.id)
  if (!template) throw Errors.RESOURCE_NOT_FOUND()
  if (template.userId !== membership.userId) throw Errors.AUTH_UNAUTHORIZED
  await projectTemplateService.delete(id)
  rep.code(204).send()
}
