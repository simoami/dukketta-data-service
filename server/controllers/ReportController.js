/**
 * API Flow Controller
 * @module
 */
import config from 'config'
import got from 'got'
import packageJson from '../../package.json'

import { getMembershipFromRequest, getTenantFromRequest } from 'lib/common'
import FlowService from 'services/FlowService'
import ProjectService from 'services/ProjectService'
import { requireAuthenticated } from 'services/AuthService'

import Errors from 'lib/errors'

const reportingServiceConfig = config.get('services.reportingService')
const projectService = new ProjectService()
const flowService = new FlowService()

/**
 * Get amortization schedule
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the amortization schedule
 */
exports.getLoanAmortizationSchedule = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  // const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()
  const url = `${reportingServiceConfig.url}/reporting/amortizationSchedule`
  try {
    const { body } = await got.post(url, {
      json: true,
      body: req.body,
      headers: {
        'x-request-id': req.id,
        'user-agent': `${packageJson.name}/${packageJson.version}`
      }
    })
    return {
      amortization: body.data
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
exports.getBalanceSheet = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()
  const { modelType, id } = req.params
  const { period, scope, minYears } = req.query
  let containerData
  let projectId
  if (modelType === 'project') {
    containerData = await getFlowContainersByProjectId(id, scope, tenant.id)
    projectId = containerData.project.id
  } else {
    containerData = await getFlowContainerById(id, tenant.id)
    projectId = containerData.project.id
  }
  const project = await projectService.getProject(projectId, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'reports:view')

  Object.assign(containerData, { minYears: minYears || 0 })
  const url = `${reportingServiceConfig.url}/reporting/balanceSheet/${modelType}?period=${period}`
  try {
    req.log.info(`Fetching report from ${url}`)
    const start = new Date()
    const { body } = await got.post(url, {
      json: true,
      body: containerData,
      headers: {
        'x-request-id': req.id,
        'user-agent': `${packageJson.name}/${packageJson.version}`
      },
      retry: 0
    })
    const {
      report: { date, duration, name }
    } = body
    req.log.info(`Received report data in ${(new Date() - start) / 1000}`, {
      date,
      duration,
      name
    })
    return {
      report: body.report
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
exports.getProfitLoss = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()
  const { modelType, id } = req.params
  const { period, scope, minYears } = req.query
  let containerData
  let projectId
  if (modelType === 'project') {
    containerData = await getFlowContainersByProjectId(id, scope, tenant.id)
    projectId = containerData.project.id
  } else {
    containerData = await getFlowContainerById(id, tenant.id)
    projectId = containerData.project.id
  }
  const project = await projectService.getProject(projectId, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'reports:view')

  Object.assign(containerData, { minYears: minYears || 0 })
  const url = `${reportingServiceConfig.url}/reporting/profitLoss/${modelType}?period=${period}`

  try {
    req.log.info(`Fetching report from ${url}`)
    const start = new Date()
    const { body } = await got.post(url, {
      json: true,
      body: containerData,
      headers: {
        'x-request-id': req.id,
        'user-agent': `${packageJson.name}/${packageJson.version}`
      },
      retry: 0
    })
    const {
      report: { date, duration, name }
    } = body
    req.log.info(`Received report data in ${(new Date() - start) / 1000}`, {
      date,
      duration,
      name
    })
    return {
      report: body.report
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
exports.getCashFlow = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()
  const { modelType, id } = req.params
  const { period, scope, minYears } = req.query
  let containerData
  let projectId
  if (modelType === 'project') {
    containerData = await getFlowContainersByProjectId(id, scope, tenant.id)
    projectId = containerData.project.id
  } else {
    containerData = await getFlowContainerById(id, tenant.id)
    projectId = containerData.group.entity.projectId
  }
  const project = await projectService.getProject(projectId, tenant.id, membership)
  // ACCESS CHECK
  project.$requireAccess(membership, 'reports:view')

  Object.assign(containerData, { minYears: minYears || 0 })
  const url = `${reportingServiceConfig.url}/reporting/cashFlow/${modelType}?period=${period}`
  try {
    req.log.info(`Fetching report from ${url}`)
    const start = new Date()
    const { body } = await got.post(url, {
      json: true,
      body: containerData,
      headers: {
        'x-request-id': req.id,
        'user-agent': `${packageJson.name}/${packageJson.version}`
      },
      retry: 0
    })
    const {
      report: { date, duration, name }
    } = body
    req.log.info(`Received report data in ${(new Date() - start) / 1000}`, {
      date,
      duration,
      name
    })
    return {
      report: body.report
    }
  } catch (err) {
    req.log.error(err)
    const message = err.body && err.body.errors ? err.body.errors.toString() : err.message
    throw Errors.INTERNAL_SERVER_ERROR(`${err.hostname}: ${message}`)
  }
}

async function getFlowContainerById(id, accountId) {
  const flow = await flowService
    .findById(id)
    .withTenant(accountId)
    .include(['group.entity.project'])
  return {
    project: flow.group.entity.project,
    flow: flow
  }
}

async function getFlowContainersByProjectId(id, scope, accountId) {
  const project = await projectService.findById(id).withTenant(accountId)
  const criteria = [
    {
      name: 'group:entity.projectId',
      value: id
    },
    {
      name: 'disabled',
      value: false
    }
  ]
  if (scope) {
    criteria.push({ name: 'group.entityId', value: scope })
  }
  const flows = await flowService
    .findByCriteria(criteria)
    .withTenant(accountId)
    .where('disabled', false)
    .joinEager('group.entity')

  return {
    project,
    flows
  }
}
