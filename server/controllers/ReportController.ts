/**
 * API Flow Controller
 * @module
 */
import got from 'got'
import config from 'config'
import Joi from 'joi'

import {
  getMembershipFromRequest,
  getTenantFromRequest,
  hashIdToId,
  getTokenOrKey,
  joiValidate,
} from '@lib/common'
import { Errors } from '@lib/errors'
import { requireAuthenticated } from '@services/AuthService'
import { IProjectService } from '@services/IProjectService'
import { IMembershipService } from '@services/IMembershipService'
import { IReportService } from '@services/IReportService'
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
  const { modelType, format } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears, meta } = req.query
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

  if (format === 'json') {
    return reportService.getBalanceSheetReport(
      modelType,
      id,
      scopeId,
      period,
      minYears,
      req.tenant?.id,
      req.id,
    )
  } else {
    return reportService.getFormattedReport(
      id,
      'balanceSheet',
      modelType,
      format,
      period,
      tenant.id,
      req.id,
      scopeId,
      minYears,
      meta,
    )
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
  const { modelType, format } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears, meta } = req.query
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

  if (format === 'json') {
    return reportService.getProfitLossReport(
      modelType,
      id,
      scopeId,
      period,
      minYears,
      req.tenant?.id,
      req.id,
    )
  } else {
    return reportService.getFormattedReport(
      id,
      'profitLoss',
      modelType,
      format,
      period,
      tenant.id,
      req.id,
      scopeId,
      minYears,
      meta,
    )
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
  const { modelType, format } = req.params
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { period, scope, minYears, meta } = req.query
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

  if (format === 'json') {
    return reportService.getCashFlowReport(
      modelType,
      id,
      scopeId,
      period,
      minYears,
      req.tenant?.id,
      req.id,
    )
  } else {
    return reportService.getFormattedReport(
      id,
      'cashFlow',
      modelType,
      format,
      period,
      tenant.id,
      req.id,
      scopeId,
      minYears,
      meta,
    )
  }
}

/**
 * Get a report as downloadable file by token
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the report
 */
export const downloadReport = async (req: FastifyRequest, rep: FastifyReply) => {
  const { token } = req.query
  const { output, filename } = await reportService.getReportDownloadByToken(token, req.id)
  rep.header('Content-Disposition', `attachment; filename=${filename}`)
  rep.header('Content-type', 'text/csv')
  rep.send(output)
}

/**
 * Sign download link
 * @param {Request} req the request object
 */
export const getSignedUrlForDownload = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const tenant = getTenantFromRequest(req)
  const { reportType, modelType, period, scope, format, minYears } = req.body
  const id = parseInt(hashIdToId(req.body.id), 10)
  const scopeId = scope ? parseInt(hashIdToId(scope), 10) : undefined

  joiValidate(
    {
      reportType: Joi.string()
        .valid('profitLoss', 'cashFlow', 'balanceSheet')
        .required(),
      modelType: Joi.string()
        .valid('project', 'flow')
        .required(),
      format: Joi.string()
        .valid('csv', 'xls')
        .required(),
      period: Joi.alternatives()
        .try([Joi.string(), Joi.number()])
        .optional(),
      scopeId: Joi.number().optional(),
      minYears: Joi.number().optional(),
    },
    { reportType, modelType, format, period, scopeId, minYears },
  )

  let project: Project
  if (modelType === 'project') {
    project = await projectService.getProject(id, tenant)
  } else {
    project = await projectService.getProjectByFlowId(id, tenant)
  }
  // ACCESS CHECK
  await can(getTokenOrKey(req))
    .access(ProjectScopes.READ_REPORTS, project)
    .of(req.tenant?.id)
    .orThrow()

  const signedUrl = await reportService.getSignedDownloadUrlForReport(
    id,
    reportType,
    modelType,
    format,
    period,
    tenant,
    scopeId,
    minYears,
  )
  return { url: signedUrl }
}
