/**
 * API Project Template Controller
 * @module
 */

import { getMembershipFromRequest, getTenantFromRequest, hashIdToId, getTokenOrKey } from '@lib/common'
import { Errors } from '@lib/errors'
import { requireAuthenticated } from '@services/AuthService'
import { IProjectService } from '@services/IProjectService'
import { IProjectTemplateService } from '@services/IProjectTemplateService'
import { ProjectTemplate } from '@models/ProjectTemplate'
import { IMembershipService } from '@services/IMembershipService'
import { ProjectScopes } from '@lib/enums'
import { can } from '@lib/policy'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const projectService = container.get<IProjectService>(TYPES.ProjectService)
const projectTemplateService = container.get<IProjectTemplateService>(TYPES.ProjectTemplateService)
const membershipService = container.get<IMembershipService>(TYPES.MembershipService)

/**
 * Lists project templates for current tenant
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of projects
 */
export const list = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }
  const { search } = req.query
  const templates = await projectTemplateService.getTemplates(search, tenant, membership)
  return { templates }
}

/**
 * Gets a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the project
 */
export const get = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  // const { include } = req.query
  // let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []

  const template = await projectTemplateService.findById(id).where('organizationId', tenant.id)
  if (!template) {
    throw Errors.RESOURCE_NOT_FOUND()
  }

  return { template }
}

/**
 * Create a new project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the created project
 */
export const create = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }
  // path params are passed as strings
  const data = req.body as ProjectTemplate
  data.projectId = parseInt(hashIdToId(data.projectId), 10)
  data.organizationId = tenant.id
  data.userId = membership.userId

  const project = await projectService.getProject(data.projectId, tenant, membership)
  if (!project) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  // ACCESS CHECK
  // user should be able to read a project before
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  const projectGraph = await projectService.getProjectGraph(data.projectId)
  const json = JSON.stringify(projectGraph)
  data.data = Buffer.from(json).toString('base64')
  const template = await projectTemplateService.create(data, {
    userId: membership.userId,
  })
  return { template }
}

/**
 * Update a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated project
 */
export const update = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  throw new Error('not implemented')
  // const membership = await getMembershipFromRequest(req, membershipService)
  // const tenant = getTenantFromRequest(req)
  // if (!membership) {
  //   throw Errors.FORBIDDEN()
  // }

  // // path params are passed as strings
  // const id = parseInt(hashIdToId(req.params.id), 10)
  // // TODO support include
  // // const { include } = req.query
  // const data = req.body
  // delete data.organizationId
  // delete data.userId
  // delete data.createdAt
  // delete data.updatedAt

  // const project = await projectService.getProject(id, tenant, membership)
  // // ACCESS CHECK
  // await can(getTokenOrKey(req))
  //   .access(ProjectScopes.UPDATE_PROJECTS, project)
  //   .of(req.tenant?.id)
  //   .orThrow()
  //
  // await projectService.patch(project, data, { userId: membership.userId })

  // project.$buildMembers(membership)
  // return { project }
}

/**
 * Delete a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object
 */
export const destroy = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const template = await projectTemplateService.findById(id).withTenant(tenant.id)
  if (!template) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  if (template.userId !== membership.userId) {
    throw Errors.FORBIDDEN
  }
  await projectTemplateService.delete(id)
  rep.code(204).send()
}
