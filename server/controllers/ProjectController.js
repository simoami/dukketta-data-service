/**
 * API Project Controller
 * @module
 */

import { raw } from 'objection'
import config from 'config'
import { getMembershipFromRequest, getTenantFromRequest } from 'lib/common'
import ProjectService from 'services/ProjectService'
import EntityService from 'services/EntityService'
import MemberService from 'services/MemberService'
import ProjectTemplateService from 'services/ProjectTemplateService'
import ProjectMembershipService from 'services/ProjectMembershipService'
import RoleService from 'services/RoleService'
import MailService from 'services/MailService'
import { requireAuthenticated } from 'services/AuthService'
import Errors from 'lib/errors'

const projectService = new ProjectService()
const entityService = new EntityService()
const membershipService = new MemberService()
const projectTemplateService = new ProjectTemplateService()
const projectMembershipService = new ProjectMembershipService()
const roleService = new RoleService()
const mailService = new MailService()

const ROLE_OWNER = 'project_owner'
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
      '[entities.groups.flows,projectMemberships.[user,role.permissions]]'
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

  const isPublic = data.public

  Object.assign(data, {
    accountId: tenant.id,
    public: isPublic
  })

  let inserted
  if (!data.templateId) {
    inserted = await projectService.create(data, { user: membership })
  } else {
    const template = await projectTemplateService.findById(data.templateId)
    const templateData = JSON.parse(new Buffer(template.data, 'base64').toString('ascii'))
    inserted = await projectService.createFromTemplate(data, templateData, { user: membership })
  }
  // If project was created as public, add and notify team members.
  if (isPublic) {
    const members = await membershipService
      .findAll()
      .withTenant(tenant.id)
      .where('grantRoleOnNewProjects', true)
      .andWhere('id', '!=', membership.id)

    const role = await roleService.getRoleBySlug(ROLE_COLLABORATOR)
    const projectMembers = members.map(m => ({
      projectId: inserted.id,
      membershipId: m.id,
      roleId: role.id
    }))
    await projectMembershipService.create(projectMembers, { user: membership })
  }

  const project = await projectService.getProject(inserted.id, tenant.id, membership)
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

/**
 * Add existing members to a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated project
 */
exports.addMembers = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id } = req.params
  const { members: selection } = req.body

  const project = await projectService.getProject(id, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:edit') // only project contributors can add a member
  const existingMembers = project.projectMemberships.map(m => m.membershipId)
  // load/filter target members to ensure they are allowed to be team members
  let filteredMembers = await membershipService
    .findAll()
    .withTenant(tenant.id)
    .whereIn('id', selection)
    .whereNotIn('id', existingMembers)
    .eager('[user,role.permissions]')

  if (!filteredMembers.length) {
    return { members: [] }
  }

  const role = await roleService.getRoleBySlug(ROLE_COLLABORATOR)
  const projectMembers = filteredMembers.map(member => ({
    projectId: id,
    membershipId: member.id,
    roleId: role.id
  }))
  await projectMembershipService.create(projectMembers, { user: membership })

  const members = filteredMembers.map(m => {
    m = m.toJSON()
    return {
      id: m.id,
      userId: m.user.id,
      accountEmail: m.accountEmail,
      firstName: m.user.firstName,
      lastName: m.user.lastName,
      fullName: m.user.fullName,
      title: m.user.title,
      language: m.user.language,
      role: {
        name: m.role.name,
        slug: m.role.slug
      }
    }
  })
  // build project link
  const url = `${tenant.baseUrl}/projects/${project.id}`

  // send email notifications
  const mailTasks = members.map(m => {
    return mailService.send({
      to: {
        name: m.firstName,
        email: m.accountEmail
      },
      templateId: 'd-3826b64ac8044010bf20352560613405',
      subject: `Shared project: ${project.name}`,
      values: {
        name: m.firstName,
        owner: membership.user.firstName,
        projectName: project.name,
        projectLink: url
      }
    })
  })
  await Promise.all(mailTasks)
  return { members }
}

/**
 * Remove a member from a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated project
 */
exports.removeMember = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  // path params are passed as strings
  const { id, memberId } = req.params

  const project = await projectService.getProject(id, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:edit') // only project contributors can remove a member

  const member = project.projectMemberships.filter(m => m.membershipId === memberId)[0]
  if (!member) {
    throw Errors.VALIDATION_ERROR('not a member of the project')
  }
  if (member.role.slug === ROLE_OWNER) {
    throw Errors.AUTH_UNAUTHORIZED('owner cannot be removed from the project')
  }
  await projectMembershipService.delete(member.id, { user: membership })

  // send email notifications
  // await mailService.send({
  //   to: {
  //     name: member.user.firstName,
  //     email: member.accountEmail
  //   },
  //   templateId: 'd-3826b64ac8044010bf20352560613405',
  //   subject: `Shared project: ${project.name}`,
  //   values: {
  //     name: m.firstName,
  //     owner: membership.user.firstName,
  //     projectName: project.name,
  //     projectLink: url
  //   }
  // })
  rep.code(204).send()
}

function getProjectEntities(id, includes) {
  return entityService
    .findAll()
    .include(includes, '[project,groups]')
    .where('projectId', id)
}
