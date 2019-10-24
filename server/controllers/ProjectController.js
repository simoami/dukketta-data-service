/**
 * API Project Controller
 * @module
 */

import { raw } from 'objection'
import { getMembershipFromRequest, getTenantFromRequest } from 'lib/common'
import ProjectService from 'services/ProjectService'
import EntityService from 'services/EntityService'
import MembershipService from 'services/MembershipService'
import ProjectTemplateService from 'services/ProjectTemplateService'
import ProjectMembershipService from 'services/ProjectMembershipService'
import RoleService from 'services/RoleService'
import { requireAuthenticated } from 'services/AuthService'
import Errors from 'lib/errors'

const projectService = new ProjectService()
const entityService = new EntityService()
const membershipService = new MembershipService()
const projectTemplateService = new ProjectTemplateService()
const projectMembershipService = new ProjectMembershipService()
const roleService = new RoleService()

const ROLE_COLLABORATOR = 'collaborator'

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
  let projects = await projectService
    .findAll(req.query)
    .withTenant(tenant.id)
    .include(
      [include, 'projectMemberships.[user,role.permissions]'],
      '[entities,projectMemberships.[user,role.permissions]]'
    )
    .modifyEager('entities', qb => qb.orderBy('createdAt'))
  // .modifyEager('projectMembership', builder => {
  //   builder.where('membershipId', membership.id)
  // })

  // ACCESS CHECK
  projects = projects.filter(project => project.$canAccess(membership, 'projects:view'))
  projects.forEach(p => p.$buildMembers(membership))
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
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id } = req.params
  const { include } = req.query
  let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []

  const project = await projectService.getProject(id, tenant.id, membership, includes)
  if (!project) throw Errors.RESOURCE_NOT_FOUND()

  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:view')

  project.$buildMembers(membership)
  await project.$enrichAudit()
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
  delete data.deletedAt

  Object.assign(data, {
    accountId: tenant.id,
    public: false // force create private projects
  })

  let inserted
  if (!data.templateId) {
    inserted = await projectService.create(data, { user: membership })
  } else {
    const template = await projectTemplateService.findById(data.templateId)
    const templateData = JSON.parse(new Buffer(template.data, 'base64').toString('ascii'))
    inserted = await projectService.createFromTemplate(data, templateData, { user: membership })
  }
  const project = await projectService.getProject(inserted.id, tenant.id, membership)
  const members = await membershipService
    .findAll()
    .withTenant(tenant.id)
    .where('grantRoleOnNewProjects', true)
    .andWhere('id', '!=', membership.id)

  const role = await roleService.getRoleBySlug(ROLE_COLLABORATOR)
  const projectMembers = members.map(m => ({
    projectId: project.id,
    membershipId: m.id,
    roleId: role.id
  }))
  await projectMembershipService.query().insert(projectMembers)

  project.$buildMembers(membership)
  await project.$enrichAudit()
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
  delete data.members
  delete data.isOwner
  delete data.createdAt
  delete data.updatedAt
  delete data.createdBy
  delete data.updatedBy
  delete data.deletedAt
  delete data.public

  let project = await projectService.getProject(id, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:edit')
  data.version = raw('version + 1')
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
  const project = await projectService.getProject(id, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:delete')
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
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id } = req.params
  const { include } = req.query
  let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  const project = await projectService.getProject(id, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:view')
  const entities = await getProjectEntities(id, includes)
  return { entities }
}

/**
 * Change the visibility of a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated project
 */
exports.changeVisibility = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id } = req.params
  // TODO support include
  const { include } = req.query
  const { visible } = req.body

  let project = await projectService.getProject(id, tenant.id, membership)
  if (project.public === visible) {
    throw Errors.VALIDATION_ERROR('visibility is already in the requested state')
  }
  // ACCESS CHECK
  project.$requireAccess(membership) // only the owner is allowed to change visibility
  await projectService.patch(
    project,
    { public: visible, version: raw('version + 1') },
    { user: membership }
  )
  project.$buildMembers(membership)
  await project.$enrichAudit()
  return { project }
}

function getProjectEntities(id, includes) {
  return entityService
    .findAll()
    .include(includes, '[project,groups]')
    .where('projectId', id)
}
