/**
 * API Project Controller
 * @module
 */
import Joi from 'joi'
import {
  getMembershipFromRequest,
  getTenantFromRequest,
  joiValidate,
  omit,
  hashIdToId,
  getTokenOrKey,
  filterAsync,
} from '@lib/common'
import { Errors } from '@lib/errors'
import { Project } from '@models/Project'
import { requireAuthenticated } from '@services/AuthService'
import { IProjectService } from '@services/IProjectService'
import { IMembershipService } from '@services/IMembershipService'
import { INotificationService, PubSubOperation } from '@services/INotificationService'
import { can } from '@lib/policy'
import { ProjectScopes } from '@lib/enums'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const projectService = container.get<IProjectService>(TYPES.ProjectService)
const membershipService = container.get<IMembershipService>(TYPES.MembershipService)
const notificationService = container.get<INotificationService>(TYPES.NotificationService)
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
  const organization = getTenantFromRequest(req)
  const { include, search } = req.query
  let projects = await projectService.getProjects(search, organization, membership, include)
  projects = await filterAsync(projects, async project => {
    return await can(getTokenOrKey(req))
      .access(ProjectScopes.READ_PROJECTS, project)
      .of(req.tenant?.id).granted
  })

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
  const organization = getTenantFromRequest(req)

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

  const project = await projectService.getProject(id, organization, membership, includes)
  if (!project) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()
  return { project }
}

/**
 * Get the parent project owning the specified flow id
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the project
 */
export const getProjectByFlowId = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  // path params are passed as strings
  const flowId = parseInt(hashIdToId(req.params.flowId), 10)
  const { include } = req.query
  const includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  joiValidate(
    {
      flowId: Joi.number().required(),
    },
    { flowId },
  )

  const project = await projectService.getProjectByFlowId(
    flowId,
    organization,
    membership,
    includes,
  )
  if (!project) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()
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
  const organization = getTenantFromRequest(req)
  const options: string = req.query.options || ''

  const templateId = req.body.templateId ? parseInt(hashIdToId(req.body.templateId), 10) : undefined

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
      visibility: Joi.string()
        .valid('private', 'team', 'collaborators')
        .required(),
      templateId: Joi.number()
        .integer()
        .allow(null),
    },
    { ...req.body, templateId },
  )

  const data: Partial<Project> = {
    ...(req.body as Project),
    organizationId: organization.id,
    templateId,
  }

  const templateOptions = {
    copyGroups: options.includes('groups'),
    copyFlows: options.includes('flows'),
    copyData: options.includes('data'),
  }

  await can(getTokenOrKey(req))
    .access(ProjectScopes.CREATE_PROJECTS)
    .of(req.tenant?.id)
    .orThrow()

  const project = await projectService.createProject(
    data,
    organization,
    membership,
    templateOptions,
  )
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.CREATE, organization.id)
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
  const organization = getTenantFromRequest(req)
  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { include } = req.query

  const data = omit(req.body as Project, 'id', 'templateId', 'visibility')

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

  const project = await projectService.getProject(id, organization, membership, include)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  await projectService.updateProject(project, data, membership)
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.UPDATE, organization.id)
  return { project }
}

/**
 * Transfer a project to a new owner
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated project
 */
export const transferProject = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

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

  const project = await projectService.getProject(id, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.TRANSFER_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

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
  const organization = getTenantFromRequest(req)

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  joiValidate(
    {
      id: Joi.number().required(),
    },
    { id },
  )

  const project = await projectService.getProject(id, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.DELETE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  await projectService.deleteProject(project)
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.DELETE, organization.id)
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
  const organization = getTenantFromRequest(req)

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
  const project = await projectService.getProject(id, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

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
  const organization = getTenantFromRequest(req)

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { include } = req.query
  const { visibility } = req.body

  joiValidate(
    {
      id: Joi.number().required(),
      visibility: Joi.string()
        .valid(['private', 'team', 'collaborators'])
        .required(),
    },
    { id, visibility },
  )

  const project = await projectService.getProject(id, organization, membership, include)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    // unlike EDIT, DELETE permission required owner. and only owner can switch visibility
    .access(ProjectScopes.DELETE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  await projectService.changeVisibility(project, visibility, membership)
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
  const organization = getTenantFromRequest(req)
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
  const project = await projectService.getProject(id, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  const members = await projectService.addMembers(project, membershipIds, organization, membership)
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
  const organization = getTenantFromRequest(req)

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

  const project = await projectService.getProject(id, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  await projectService.removeMember(project, membershipId, membership)
  rep.code(204).send()
}
