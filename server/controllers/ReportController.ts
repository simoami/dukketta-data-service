/**
 * API Flow Controller
 * @module
 */
import got from 'got'
import config from 'config'
import { getMembershipFromRequest, getTenantFromRequest, hashIdToId, getTokenOrKey } from '@lib/common'
import { Errors } from '@lib/errors'
import { requireAuthenticated } from '@services/AuthService'
import { IProjectService } from '@services/IProjectService'
import { IMembershipService } from '@services/IMembershipService'
import { IReportService } from '@services/IReportService'
import { IExportService } from '@services/IExportService'
import { can } from '@lib/policy'
import { ProjectScopes } from '@lib/enums'
import { Project } from '@models/Project'
import { IConfigMicroservice } from '../typings/config'
import packageJson from '../../package.json'

import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const reportingServiceConfig = config.get<IConfigMicroservice>('services.reportingService')
const projectService = container.get<IProjectService>(TYPES.ProjectService)
const membershipService = container.get<IMembershipService>(TYPES.MembershipService)
const reportService = container.get<IReportService>(TYPES.ReportService)
const exportService = container.get<IExportService>(TYPES.ExportService)

/**
 * Get amortization schedule
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the amortization schedule
 */
export const getLoanAmortizationSchedule = async (req: FastifyRequest) => {
  requireAuthenticated(req)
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
  const { modelType } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears } = req.query
  const scopeId = scope ? parseInt(hashIdToId(scope), 10) : undefined
  let project: Project
  if (modelType === 'project') {
    project = await projectService.getProject(id, tenant, membership)
  } else {
    project = await projectService.getProjectByFlowId(id, tenant, membership)
  }
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_REPORTS, project)
    .of(req.tenant?.id)
    .orThrow()

  return reportService.getBalanceSheetReport(modelType, id, scopeId, period, minYears, req.tenant?.id, req.id)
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
  const { modelType } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears } = req.query
  const scopeId = scope ? parseInt(hashIdToId(scope), 10) : undefined
  let project: Project
  if (modelType === 'project') {
    project = await projectService.getProject(id, tenant, membership)
  } else {
    project = await projectService.getProjectByFlowId(id, tenant, membership)
  }
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_REPORTS, project)
    .of(req.tenant?.id)
    .orThrow()

  return reportService.getProfitLossReport(modelType, id, scopeId, period, minYears, req.tenant?.id, req.id)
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
  const { modelType } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears } = req.query
  const scopeId = scope ? parseInt(hashIdToId(scope), 10) : undefined
  let project: Project
  if (modelType === 'project') {
    project = await projectService.getProject(id, tenant, membership)
  } else {
    project = await projectService.getProjectByFlowId(id, tenant, membership)
  }
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_REPORTS, project)
    .of(req.tenant?.id)
    .orThrow()

  return reportService.getCashFlowReport(modelType, id, scopeId, period, minYears, req.tenant?.id, req.id)
}

/**
 * Get the balance sheet cvs export
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the report
 */
export const getBalanceSheetCsvExport = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  const { modelType } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears } = req.query
  const scopeId = scope ? parseInt(hashIdToId(scope), 10) : undefined
  let project: Project
  if (modelType === 'project') {
    project = await projectService.getProject(id, tenant, membership)
  } else {
    project = await projectService.getProjectByFlowId(id, tenant, membership)
  }
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_REPORTS, project)
    .of(req.tenant?.id)
    .orThrow()

  const reportData = await reportService.getBalanceSheetReport(modelType, id, scopeId, period, minYears, req.tenant?.id, req.id)
  const rawOutput = await exportService.getBalanceSheetAsCSV(reportData, req.id)
  const filename = 'report-bs-project.csv'
  rep.header('Content-Disposition', `attachment; filename=${filename}`)
  rep.header('Content-type', 'text/csv')
  rep.send(rawOutput)
}

/**
 * Get the profit and loss cvs export
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the report
 */
export const getProfitLossCsvExport = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  const { modelType } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears } = req.query
  const scopeId = scope ? parseInt(hashIdToId(scope), 10) : undefined
  let project: Project
  if (modelType === 'project') {
    project = await projectService.getProject(id, tenant, membership)
  } else {
    project = await projectService.getProjectByFlowId(id, tenant, membership)
  }
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_REPORTS, project)
    .of(req.tenant?.id)
    .orThrow()

  const reportData = await reportService.getProfitLossReport(modelType, id, scopeId, period, minYears, req.tenant?.id, req.id)
  const rawOutput = await exportService.getProfitLossAsCSV(reportData, req.id)
  const filename = 'report-pl-project.csv'
  rep.header('Content-Disposition', `attachment; filename=${filename}`)
  rep.header('Content-type', 'text/csv')
  rep.send(rawOutput)
}

/**
 * Get the cash flow cvs export
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the report
 */
export const getCashFlowCsvExport = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  const { modelType } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears } = req.query
  const scopeId = scope ? parseInt(hashIdToId(scope), 10) : undefined
  let project: Project
  if (modelType === 'project') {
    project = await projectService.getProject(id, tenant, membership)
  } else {
    project = await projectService.getProjectByFlowId(id, tenant, membership)
  }
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_REPORTS, project)
    .of(req.tenant?.id)
    .orThrow()

  const reportData = await reportService.getCashFlowReport(modelType, id, scopeId, period, minYears, req.tenant?.id, req.id)
  const rawOutput = await exportService.getCashFlowAsCSV(reportData, req.id)
  const filename = 'report-cf-project.csv'
  rep.header('Content-Disposition', `attachment; filename=${filename}`)
  rep.header('Content-type', 'text/csv')
  rep.send(rawOutput)
}
