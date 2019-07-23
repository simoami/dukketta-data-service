/**
 * API Project Controller
 * @module
 */

import { getIdentityFromRequest, getTenantFromRequest } from 'lib/common'
import { requireAuth } from 'services/AuthService'
import ProjectService from 'services/ProjectService'
import EntityService from '../services/EntityService'
import Errors from 'lib/errors'

const projectService = new ProjectService()
const entityService = new EntityService()

/**
 * Lists projects
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of projects
 */
exports.list = async (req, rep) => {
  // requireAuth(req.accessToken)
  const identity = await getIdentityFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!identity) throw Errors.AUTH_INVALID_TOKEN()

  const { include } = req.query
  let projects = await projectService
    .findAll(req.query)
    .withTenant(tenant.id)
    .include(
      [include, 'projectMembership.role.permissions'],
      '[entities,projectMembership.role.permissions]'
    )
    .modifyEager('projectMembership', builder => {
      builder.where('membershipId', identity.id)
    })

  // ACCESS CHECK
  projects = projects.filter(project => project.$canAccess(identity, 'projects:view'))
  projects.forEach(p => {
    p.permissions =
      (p.projectMembership &&
        p.projectMembership.role &&
        p.projectMembership.role.permissions.slug) ||
      []
    delete p.projectMembership
  })
  // .where('projects.userId', '=', userId)
  return { projects }
}

/**
 * Gets a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the project
 */
exports.get = async (req, rep) => {
  const identity = await getIdentityFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!identity) throw Errors.AUTH_INVALID_TOKEN()

  // path params are passed as strings
  const { id } = req.params
  const { include } = req.query
  let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []

  const project = await projectService.getProject(id, tenant.id, identity, includes)
  // ACCESS CHECK
  project.$requireAccess(identity, 'projects:view')

  project.permissions =
    (project.projectMembership &&
      project.projectMembership.role &&
      project.projectMembership.role.permissions.slug) ||
    []
  delete project.projectMembership
  return { project }
}

/**
 * Create a new project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the created project
 */
exports.create = async (req, rep) => {
  const identity = await getIdentityFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!identity) throw Errors.AUTH_INVALID_TOKEN()
  // ACCESS CHECK
  if (!identity.$hasAccess('projects:create')) {
    throw Errors.AUTH_UNAUTHORIZED()
  }
  // path params are passed as strings
  const data = req.body
  Object.assign(data, {
    accountId: tenant.id,
    userId: identity.userId
  })
  const project = await projectService.create(data)
  return { project }
}

/**
 * Update a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated project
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
  delete data.accountId
  delete data.userId
  delete data.permissions
  let project = await projectService.getProject(id, tenant.id, identity)
  // ACCESS CHECK
  project.$requireAccess(identity, 'projects:edit')
  project = await projectService.patch(project, data)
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
  const identity = await getIdentityFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!identity) throw Errors.AUTH_INVALID_TOKEN()

  // path params are passed as strings
  const { id } = req.params
  const project = await projectService.getProject(id, tenant.id, identity)
  // ACCESS CHECK
  project.$requireAccess(identity, 'projects:delete')
  await projectService.delete(project.id)
  rep.code(204).send()
}

/**
 * List a project's entities
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated project
 */
exports.listProjectEntities = async (req, rep) => {
  const identity = await getIdentityFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!identity) throw Errors.AUTH_INVALID_TOKEN()

  // path params are passed as strings
  const { id } = req.params
  const { include } = req.query
  let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  const project = await projectService.getProject(id, tenant.id, identity)
  // ACCESS CHECK
  project.$requireAccess(identity, 'projects:view')
  const entities = await getProjectEntities(id, includes)
  return { entities }
}

async function getProjectEntities(id, includes) {
  const entities = await entityService
    .findAll()
    .include(includes, '[project,groups]')
    .where('projectId', id)
  return entities
}
