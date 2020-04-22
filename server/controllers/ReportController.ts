/**
 * API Flow Controller
 * @module
 */
import got from 'got'
import config from 'config'
import { getMembershipFromRequest, getTenantFromRequest, hashIdToId, getTokenOrKey } from '@lib/common'
import { Errors } from '@lib/errors'
import { requireAuthenticated } from '@services/AuthService'
import { IFlowService } from '@services/IFlowService'
import { IProjectService } from '@services/IProjectService'
import { IMembershipService } from '@services/IMembershipService'
import { can } from '@lib/policy'
import { ProjectScopes } from '@lib/enums'
import { IConfigMicroservice } from '../typings/config'
import packageJson from '../../package.json'

import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const reportingServiceConfig = config.get<IConfigMicroservice>('services.reportingService')
const projectService = container.get<IProjectService>(TYPES.ProjectService)
const flowService = container.get<IFlowService>(TYPES.FlowService)
const membershipService = container.get<IMembershipService>(TYPES.MembershipService)

/**
 * Get amortization schedule
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the amortization schedule
 */
export const getLoanAmortizationSchedule = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  // const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }
  const url = `${reportingServiceConfig.url}/reporting/amortizationSchedule`
  try {
    const { body } = await got.post(url, {
      json: true,
      body: req.body,
      headers: {
        'x-request-id': req.id,
        'user-agent': `${packageJson.name}/${packageJson.version}`,
      },
    })
    return {
      amortization: body.data,
    }
  } catch (err) {
    req.log.error(err)
    const message = err.body && err.body.errors ? err.body.errors.toString() : err.message
    throw Errors.INTERNAL_SERVER_ERROR(`${err.hostname}: ${message}`)
  }
}

/**
 * Get the balance sheet report
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the report
 */
export const getBalanceSheet = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }
  const { modelType } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears } = req.query
  const scopeId = scope ? parseInt(hashIdToId(scope), 10) : undefined
  let containerData
  let projectId
  if (modelType === 'project') {
    containerData = await getFlowContainersByProjectId(id, scopeId, tenant.id)
    projectId = containerData.project.id
  } else {
    containerData = await getFlowContainerById(id, tenant.id)
    projectId = containerData.project.id
  }
  const project = await projectService.getProject(projectId, tenant, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_REPORTS, project)
    .of(req.tenant?.id)
    .orThrow()

  Object.assign(containerData, { minYears: minYears || 0 })
  const url = `${reportingServiceConfig.url}/reporting/balanceSheet/${modelType}?period=${period}`
  try {
    req.log.info(`Fetching report from ${url}`)
    const start: number = new Date().getMilliseconds()
    const { body } = await got.post(url, {
      json: true,
      body: containerData,
      headers: {
        'x-request-id': req.id,
        'user-agent': `${packageJson.name}/${packageJson.version}`,
      },
      retry: 0,
    })
    const {
      report: { date, duration, name },
    } = body
    req.log.info(`Received report data in ${(new Date().getMilliseconds() - start) / 1000}`, {
      date,
      duration,
      name,
    })
    return {
      report: body.report,
    }
  } catch (err) {
    req.log.error(err)
    const message = err.body && err.body.errors ? err.body.errors.toString() : err.message
    throw Errors.INTERNAL_SERVER_ERROR(`${err.hostname}: ${message}`)
  }
}

/**
 * Get the profit & loss report
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the report
 */
export const getProfitLoss = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }
  const { modelType } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears } = req.query
  const scopeId = scope ? parseInt(hashIdToId(scope), 10) : undefined
  let containerData
  let projectId
  if (modelType === 'project') {
    containerData = await getFlowContainersByProjectId(id, scopeId, tenant.id)
    projectId = containerData.project.id
  } else {
    containerData = await getFlowContainerById(id, tenant.id)
    projectId = containerData.project.id
  }
  const project = await projectService.getProject(projectId, tenant, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_REPORTS, project)
    .of(req.tenant?.id)
    .orThrow()

  Object.assign(containerData, { minYears: minYears || 0 })
  const url = `${reportingServiceConfig.url}/reporting/profitLoss/${modelType}?period=${period}`

  try {
    req.log.info(`Fetching report from ${url}`)
    const start: number = new Date().getMilliseconds()
    const { body } = await got.post(url, {
      json: true,
      body: containerData,
      headers: {
        'x-request-id': req.id,
        'user-agent': `${packageJson.name}/${packageJson.version}`,
      },
      retry: 0,
    })
    const {
      report: { date, duration, name },
    } = body
    req.log.info(`Received report data in ${(new Date().getMilliseconds() - start) / 1000}`, {
      date,
      duration,
      name,
    })
    return {
      report: body.report,
    }
  } catch (err) {
    req.log.error(err)
    const message = err.body && err.body.errors ? err.body.errors.toString() : err.message
    throw Errors.INTERNAL_SERVER_ERROR(`${err.hostname}: ${message}`)
  }
}

/**
 * Get the cash flow report
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the report
 */
export const getCashFlow = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }
  const { modelType } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears } = req.query
  const scopeId = scope ? parseInt(hashIdToId(scope), 10) : undefined
  let containerData
  let projectId
  if (modelType === 'project') {
    containerData = await getFlowContainersByProjectId(id, scopeId, tenant.id)
    projectId = containerData.project.id
  } else {
    containerData = await getFlowContainerById(id, tenant.id)
    projectId = containerData.project.id
  }
  const project = await projectService.getProject(projectId, tenant, membership)
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_REPORTS, project)
    .of(req.tenant?.id)
    .orThrow()

  Object.assign(containerData, { minYears: minYears || 0 })
  const url = `${reportingServiceConfig.url}/reporting/cashFlow/${modelType}?period=${period}`
  try {
    req.log.info(`Fetching report from ${url}`)
    const start: number = new Date().getMilliseconds()
    const { body } = await got.post(url, {
      json: true,
      body: containerData,
      headers: {
        'x-request-id': req.id,
        'user-agent': `${packageJson.name}/${packageJson.version}`,
      },
      retry: 0,
    })
    const {
      report: { date, duration, name },
    } = body
    req.log.info(`Received report data in ${(new Date().getMilliseconds() - start) / 1000}`, {
      date,
      duration,
      name,
    })
    return {
      report: body.report,
    }
  } catch (err) {
    req.log.error(err)
    const message = err.body && err.body.errors ? err.body.errors.toString() : err.message
    throw Errors.INTERNAL_SERVER_ERROR(`${err.hostname}: ${message}`)
  }
}

async function getFlowContainerById(id, organizationId) {
  const flow = await flowService
    .findById(id)
    .withTenant(organizationId)
    .include(['group.entity.project'])
  return {
    project: flow.group.entity.project,
    flow,
  }
}

async function getFlowContainersByProjectId(id, scope, organizationId) {
  const project = await projectService.findById(id).withTenant(organizationId)
  const criteria = [
    {
      name: 'group:entity.projectId',
      value: id,
    },
    {
      name: 'disabled',
      value: false,
    },
  ]
  if (scope) {
    criteria.push({ name: 'group.entityId', value: scope })
  }
  const flows = await flowService
    .findByCriteria(criteria)
    .withTenant(organizationId)
    .withGraphJoined('group.entity')

  return {
    project,
    flows,
  }
}
