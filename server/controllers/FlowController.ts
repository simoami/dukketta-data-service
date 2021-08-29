/**
 * API Flow Controller
 * @module
 */

import Joi from 'joi'
import {
  getMembershipFromRequest,
  getTenantFromRequest,
  hashIdToId,
  omit,
  joiValidate,
  getTokenOrKey,
} from '@lib/common'
import { Errors } from '@lib/errors'
import { requireAuthenticated } from '@services/AuthService'
import { IFlowService } from '@services/IFlowService'
import { IProjectService } from '@services/IProjectService'
import { IGroupService } from '@services/IGroupService'
import { Flow } from '@models/Flow'
import { IMembershipService } from '@services/IMembershipService'
import { INotificationService, PubSubOperation } from '@services/INotificationService'
import { can } from '@lib/policy'
import { ProjectScopes } from '@lib/enums'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const projectService = container.get<IProjectService>(TYPES.ProjectService)
const flowService = container.get<IFlowService>(TYPES.FlowService)
const groupService = container.get<IGroupService>(TYPES.GroupService)
const membershipService = container.get<IMembershipService>(TYPES.MembershipService)
const notificationService = container.get<INotificationService>(TYPES.NotificationService)

/**
 * Lists flows
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of flows
 */
// export const list = async (req: FastifyRequest, rep: FastifyReply) => {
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
//     .modifyGraph('flowMembership', builder => {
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
export const get = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)
  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { include } = req.query
  const flow = await flowService
    .findById(id)
    .withTenant(organization.id)
    .include(include, '[group.entity.project,entity.project,project]')
  if (!flow) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProjectByFlowId(flow.id, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  return { flow }
}

/**
 * Create a new flow
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the created flow
 */
export const create = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  joiValidate<Flow>(
    {
      name: Joi.string().required(),
      description: Joi.string().allow('', null),
      type: Joi.string(),
      cashFlow: Joi.string(),
      profitLoss: Joi.string(),
      profitLossSubcategory: Joi.string().allow(''),
      balanceSheet: Joi.string(),
      balanceSheetSubcategory: Joi.string().allow(''),
      pricing: Joi.object().keys({
        cash: Joi.array().items(Joi.number().required()),
        recognition: Joi.array().items(Joi.number().required()),
        invoice: Joi.array().items(Joi.number().required()),
      }),
      forecast: Joi.object().keys({
        price: Joi.array()
          .items(Joi.number())
          .optional(),
        quantity: Joi.array()
          .items(Joi.number())
          .optional(),
      }),
      seasonality: Joi.array().items(Joi.number().required()),
      loanData: Joi.object().keys({
        loanType: Joi.string(),
        loanAmount: Joi.number(),
        loanTerm: Joi.number(),
        interestRate: Joi.number(),
        paymentsPerYear: Joi.number(),
        compoundFrequency: Joi.number(),
        extraPayment: Joi.number(),
        finalAmount: Joi.number(),
        interestOnlyPeriod: Joi.number(),
        processAsFunding: Joi.boolean(),
      }),
      startOffset: Joi.number(),
      disabled: Joi.boolean(),
      source: Joi.string(),
      sortOrder: Joi.number(),
      groupId: Joi.string(),
    },
    req.body,
  )

  // TODO validate model
  const data = req.body as Flow
  data.groupId = parseInt(hashIdToId(data.groupId), 10)
  data.organizationId = organization.id

  const group = await groupService
    .findById(data.groupId)
    .withTenant(organization.id)
    .withGraphFetched('entity')

  if (!group) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProject(group.entity.projectId, organization, membership)
  // ACCESS CHECK
  // create a group means you can edit the project
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  const flow = await flowService.create(data)
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.UPDATE, organization.id)
  return { flow }
}

/**
 * Update a flow
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the updated flow
 */
export const update = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  // TODO support include
  const { include } = req.query
  const includes = include ? include.replace(/[\[\]]/g, '').split(',') : []

  const data = omit(
    req.body as Flow,
    'id',
    'groupId',
    'organizationId',
    'group',
    'createdAt',
    'updatedAt',
  )

  joiValidate<Partial<Flow>>(
    {
      id: Joi.number().required(),
      name: Joi.string()
        .required()
        .optional(),
      description: Joi.string()
        .allow('', null)
        .optional(),
      type: Joi.string().optional(),
      cashFlow: Joi.string().optional(),
      profitLoss: Joi.string().optional(),
      profitLossSubcategory: Joi.string()
        .allow('')
        .optional(),
      balanceSheet: Joi.string().optional(),
      balanceSheetSubcategory: Joi.string()
        .allow('')
        .optional(),
      pricing: Joi.object()
        .keys({
          cash: Joi.array().items(Joi.number().required()),
          recognition: Joi.array().items(Joi.number().required()),
          invoice: Joi.array().items(Joi.number().required()),
        })
        .optional(),
      forecast: Joi.object()
        .keys({
          price: Joi.array()
            .items(Joi.number())
            .optional(),
          quantity: Joi.array()
            .items(Joi.number())
            .optional(),
        })
        .optional(),
      seasonality: Joi.array()
        .items(Joi.number().required())
        .optional(),
      loanData: Joi.object()
        .keys({
          loanType: Joi.string(),
          loanAmount: Joi.number(),
          loanTerm: Joi.number(),
          interestRate: Joi.number(),
          paymentsPerYear: Joi.number(),
          compoundFrequency: Joi.number(),
          extraPayment: Joi.number(),
          finalAmount: Joi.number(),
          interestOnlyPeriod: Joi.number(),
          processAsFunding: Joi.boolean(),
        })
        .allow(null)
        .optional(),
      startOffset: Joi.number().optional(),
      disabled: Joi.boolean().optional(),
      source: Joi.string().optional(),
      sortOrder: Joi.number().optional(),
      groupId: Joi.string().optional(),
    },
    { ...data, id },
  )

  const project = await projectService.getProjectByFlowId(id, organization, membership)
  if (!project) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  const flow = await flowService
    .findById(id)
    .withTenant(organization.id)
    .include(['group.entity'].concat(includes || []), '[group.entity.project]')
  await flowService.patch(flow, data, { userId: membership.userId })
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.UPDATE, organization.id)
  return { flow }
}

/**
 * Delete a flow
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
  const project = await projectService.getProjectByFlowId(id, organization, membership)
  if (!project) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  await flowService.delete(id)
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.UPDATE, organization.id)
  rep.code(204).send()
}

/**
 * Duplicate an existing flow
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the created flow
 */
export const duplicate = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  const flowId = parseInt(hashIdToId(req.params.id), 10)
  const { name, description } = req.body

  joiValidate<{ flowId: number; name: string; description?: string }>(
    {
      flowId: Joi.number().required(),
      name: Joi.string()
        .min(1)
        .max(80)
        .required(),
      description: Joi.string()
        .max(255)
        .allow('')
        .allow(null),
    },
    { flowId, name, description },
  )

  const project = await projectService.getProjectByFlowId(flowId, organization, membership)
  if (!project) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  // ACCESS CHECK
  // create a group means you can edit the project
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()

  const flow = await flowService.duplicateFlow(flowId, name, description)
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.UPDATE, organization.id)
  return { flow }
}

export const rearrange = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const organization = getTenantFromRequest(req)

  // path params are passed as strings
  const id = parseInt(hashIdToId(req.params.id), 10)
  const groupId = parseInt(hashIdToId(req.query.groupId) || '0', 10)
  const position = parseInt(req.query.position, 10)

  joiValidate(
    {
      id: Joi.number().required(),
      position: Joi.number().required(),
      groupId: Joi.number(),
    },
    { id, position, groupId: groupId },
  )

  const flow = await flowService.findById(id).withTenant(organization.id)

  if (!flow) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  const project = await projectService.getProjectByFlowId(id, organization, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.UPDATE_PROJECTS, project)
    .of(req.tenant?.id)
    .orThrow()
  if (groupId && groupId !== flow.groupId) {
    // check that the target group belongs to the current project
    const group = await groupService
      .findById(groupId)
      .withTenant(organization.id)
      .withGraphFetched('entity')
    if (group.entity.projectId !== project.id)
      throw Errors.FORBIDDEN(
        `target group '${req.query.groupId}' does not exist in the current project`,
      )
  }

  const groupIdOrDefault = groupId || flow.groupId
  await flowService.rearrange(id, groupIdOrDefault, position, organization.id)
  await notificationService.notifyProjectUpdate(project.id, PubSubOperation.UPDATE, organization.id)
  rep.code(204).send()
}
