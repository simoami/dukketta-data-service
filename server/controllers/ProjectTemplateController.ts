/**
 * API Project Template Controller
 * @module
 */

import { getMembershipFromRequest, getTenantFromRequest } from '@lib/common'
import { Errors } from '@lib/errors'
import { requireAuthenticated } from '@services/AuthService'
import { IProjectService } from '@services/IProjectService'
import { IProjectTemplateService } from '@services/IProjectTemplateService'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const projectService = container.get<IProjectService>(TYPES.ProjectService)
const projectTemplateService = container.get<IProjectTemplateService>(TYPES.ProjectTemplateService)

/**
 * Lists project templates for current tenant
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of projects
 */
export const list = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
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
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }

  // path params are passed as strings
  const { id } = req.params
  // const { include } = req.query
  // let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []

  const template = await projectTemplateService.findById(id).where('accountId', tenant.id)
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
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }
  // ACCESS CHECK
  if (!membership.$hasAccess('projects:create')) {
    throw Errors.FORBIDDEN()
  }
  // path params are passed as strings
  const data = req.body
  delete data.createdAt
  delete data.updatedAt
  delete data.createdBy
  delete data.updatedBy

  Object.assign(data, {
    accountId: tenant.id,
    userId: membership.userId,
  })
  const project = await projectService.getProject(data.projectId, tenant, membership)
  if (!project) {
    throw Errors.RESOURCE_NOT_FOUND()
  }

  // ACCESS CHECK
  // user should be able to read a project before
  project.$requireAccess(membership, 'projects:view')

  const projectGraph = await projectService.getProjectGraph(data.projectId)
  const json = JSON.stringify(projectGraph)
  data.data = Buffer.from(json).toString('base64')
  const template = await projectTemplateService.create(data, {
    userId: membership.userId,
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
export const update = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  throw new Error('not implemented')
  // const membership = await getMembershipFromRequest(req)
  // const tenant = getTenantFromRequest(req)
  // if (!membership) {
  //   throw Errors.FORBIDDEN()
  // }

  // // path params are passed as strings
  // const { id } = req.params
  // // TODO support include
  // // const { include } = req.query
  // const data = req.body
  // delete data.accountId
  // delete data.userId
  // delete data.createdAt
  // delete data.updatedAt
  // delete data.createdBy
  // delete data.updatedBy

  // const project = await projectService.getProject(id, tenant, membership)
  // // ACCESS CHECK
  // project.$requireAccess(membership, 'projects:edit')
  // await projectService.patch(project, data, { userId: membership.userId })

  // project.$buildMembers(membership)
  // await project.$enrichAudit()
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
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }

  // path params are passed as strings
  const { id } = req.params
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
