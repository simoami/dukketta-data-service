/**
 * API Project Controller
 * @module
 */
import Joi from 'joi'
import { getMembershipFromRequest, getTenantFromRequest, joiValidate, omit, hashIdToId, getTokenOrKey } from '@lib/common'
import { Errors } from '@lib/errors'
import { Project } from '@models/Project'
import { requireAuthenticated } from '@services/AuthService'
import { IProjectService } from '@services/IProjectService'
import { IMembershipService } from '@services/IMembershipService'
import { can } from '@lib/policy'
import { ProjectScopes } from '@lib/enums'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const projectService = container.get<IProjectService>(TYPES.ProjectService)
const membershipService = container.get<IMembershipService>(TYPES.MembershipService)
/**
 * Lists projects
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of projects
 */

export const list = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.FORBIDDEN()
  const { include, search } = req.query
  const projects = await projectService.getProjects(search, tenant, membership, include)
  return { projects }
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
  const { include } = req.query
  const includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  joiValidate(
    {
      id: Joi.number().required(),
    },
    { id },
  )

  const project = await projectService.getProject(id, tenant, membership, includes)
  if (!project) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:view')
  return { project }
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
  // ACCESS CHECK
  if (!membership.$hasAccess('projects:create')) {
    throw Errors.FORBIDDEN()
  }
  const options: string = req.query.options || ''

  joiValidate<Partial<Project>>(
    {
      name: Joi.string().required(),
      description: Joi.string().allow('', null),
      startPeriod: Joi.string().required(),
      fiscalStartMonth: Joi.number()
        .integer()
        .min(1)
        .max(12),
      forecastYears: Joi.number()
        .integer()
        .min(1)
        .max(10)
        .required(),
      currency: Joi.string()
        .valid('usd', 'eur')
        .required(),
      public: Joi.boolean().required(),
      templateId: Joi.string().allow('', null),
    },
    req.body,
  )

  const data: Partial<Project> = {
    ...(req.body as Project),
    organizationId: tenant.id,
  }

  const templateOptions = {
    copyGroups: options.includes('groups'),
    copyFlows: options.includes('flows'),
    copyData: options.includes('data'),
  }
  const project = await projectService.createItem(data, tenant, membership, templateOptions)
  return { project }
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
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { include } = req.query

  const data = omit(req.body as Project, 'id', 'templateId', 'public')

  joiValidate<Partial<Project>>(
    {
      id: Joi.number().required(),
      name: Joi.string().required(),
      description: Joi.string().allow('', null),
      startPeriod: Joi.string().required(),
      fiscalStartMonth: Joi.number()
        .integer()
        .min(1)
        .max(12),
      forecastYears: Joi.number()
        .integer()
        .min(1)
        .max(10)
        .required(),
      currency: Joi.string()
        .valid('usd', 'eur')
        .required(),
    },
    { ...data, id },
  )

  const project = await projectService.getProject(id, tenant, membership, include)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:edit')

  await projectService.updateItem(project, data, membership)
  return { project }
}

/**
 * Update a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated project
 */
export const transferProject = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const membershipId = parseInt(hashIdToId(req.params.membershipId), 10)

  joiValidate(
    {
      id: Joi.number().required(),
      membershipId: Joi.number().required(),
    },
    { id, membershipId },
  )

  const project = await projectService.getProject(id, tenant, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.TRANSFER_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()
  // project.$requireAccess(membership, 'projects:edit')

  await projectService.transferProject(id, membershipId)
  return {}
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
  joiValidate(
    {
      id: Joi.number().required(),
    },
    { id },
  )

  const project = await projectService.getProject(id, tenant, membership)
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
export const listProjectEntities = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { include } = req.query

  joiValidate(
    {
      id: Joi.number().required(),
    },
    { id },
  )

  const includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  const project = await projectService.getProject(id, tenant, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'projects:view')
  const entities = await projectService.getProjectEntities(id, includes)
  return { entities }
}

/**
 * Change the visibility of a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 */
export const changeVisibility = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { include } = req.query
  const { visible } = req.body

  joiValidate(
    {
      id: Joi.number().required(),
      visible: Joi.boolean().required(),
    },
    { id, visible },
  )

  // ACCESS CHECK
  const project = await projectService.getProject(id, tenant, membership, include)
  project.$requireAccess(membership) // only the owner is allowed to change visibility

  await projectService.changeVisibility(project, visible, membership)
  return { project }
}

/**
 * Add existing members to a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 */
export const addMembers = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }
  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  let { membershipIds } = req.body

  joiValidate(
    {
      id: Joi.number().required(),
      membershipIds: Joi.array()
        .items(Joi.string().required())
        .min(1),
    },
    { id, membershipIds },
  )

  membershipIds = membershipIds.map(id => parseInt(hashIdToId(id), 10))
  // ACCESS CHECK
  const project = await projectService.getProject(id, tenant, membership)
  project.$requireAccess(membership, 'projects:edit') // only project contributors can add a member

  const members = await projectService.addMembers(project, membershipIds, tenant, membership)
  return { members }
}

/**
 * Remove a member from a project
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 */
export const removeMember = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const membershipId = parseInt(hashIdToId(req.params.membershipId), 10)

  joiValidate(
    {
      id: Joi.number().required(),
      membershipId: Joi.number().required(),
    },
    { id, membershipId },
  )

  // ACCESS CHECK
  const project = await projectService.getProject(id, tenant, membership)
  project.$requireAccess(membership, 'projects:edit') // only project contributors can remove a member

  await projectService.removeMember(project, membershipId, membership)
  rep.code(204).send()
}
