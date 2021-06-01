import got from 'got'
import config from 'config'
import { injectable } from 'inversify'
import slugify from 'slugify'
import { Errors } from '@lib/errors'
import { IConfigMicroservice } from '@typings/config'
import { KeyValue } from '@typings/globals'
import { downloadToken, decodeToken } from '@lib/jwt'
import { Token } from '@lib/enums'
import { Organization } from '@models/Organization'
import { lazyInject } from '../inversify.config'
import { IReportService } from './IReportService'
import { TYPES } from '../typings/inversify'
import { IProjectService } from './IProjectService'
import { IFlowService } from './IFlowService'
import packageJson from '../../package.json'
import { IExportService } from './IExportService'

export type ReportModelType = 'project' | 'flow'
export type ReportFormat = 'json' | 'csv' | 'xls' | 'pdf'
export type ReportType = 'profitLoss' | 'cashFlow' | 'balanceSheet'
interface DownloadReportPayload {
  id: number
  reportType: ReportType
  modelType: ReportModelType
  format: ReportFormat
  period: string
  scopeId?: number
  minYears?: number
  organizationId: number
}

@injectable()
export class ReportService implements IReportService {
  @lazyInject(TYPES.ProjectService) private projectService: IProjectService
  @lazyInject(TYPES.FlowService) private flowService: IFlowService
  @lazyInject(TYPES.ExportService) private exportService: IExportService

  async getBalanceSheetReport(
    modelType: ReportModelType,
    id: number,
    scopeId: number,
    period: string,
    minYears: number,
    organizationId: number,
    reqId: string,
  ) {
    const reportingServiceConfig = config.get<IConfigMicroservice>('services.reportingService')
    const url = `${reportingServiceConfig.url}/reporting/balanceSheet/${modelType}?period=${period}`
    const requestBody = await this.getRequestBody(modelType, id, scopeId, minYears, organizationId)
    return await this.fetchReport(url, requestBody, reqId)
  }

  async getProfitLossReport(
    modelType: ReportModelType,
    id: number,
    scopeId: number,
    period: string,
    minYears: number,
    organizationId: number,
    reqId: string,
  ) {
    const reportingServiceConfig = config.get<IConfigMicroservice>('services.reportingService')
    const url = `${reportingServiceConfig.url}/reporting/profitLoss/${modelType}?period=${period}`
    const requestBody = await this.getRequestBody(modelType, id, scopeId, minYears, organizationId)
    return await this.fetchReport(url, requestBody, reqId)
  }

  async getCashFlowReport(
    modelType: ReportModelType,
    id: number,
    scopeId: number,
    period: string,
    minYears: number,
    organizationId: number,
    reqId: string,
  ) {
    const reportingServiceConfig = config.get<IConfigMicroservice>('services.reportingService')
    const url = `${reportingServiceConfig.url}/reporting/cashFlow/${modelType}?period=${period}`
    const requestBody = await this.getRequestBody(modelType, id, scopeId, minYears, organizationId)
    return await this.fetchReport(url, requestBody, reqId)
  }

  private async getRequestBody(
    modelType: ReportModelType,
    id: number,
    scopeId: number,
    minYears: number,
    organizationId: number,
  ): Promise<KeyValue> {
    let requestBody
    if (modelType === 'project') {
      requestBody = await this.getFlowContainersByProjectId(id, scopeId, organizationId)
    } else {
      requestBody = await this.getFlowContainerById(id, organizationId)
    }
    Object.assign(requestBody, { minYears: minYears || 0 })
    return { ...requestBody, minYears: minYears || 0 }
  }

  private async fetchReport(url: string, requestBody: KeyValue, reqId: string) {
    try {
      // req.log.info(`Fetching report from ${url}`)
      // const start: number = new Date().getMilliseconds()
      const { body } = await got.post(url, {
        json: true,
        body: requestBody,
        headers: {
          'x-request-id': reqId,
          'user-agent': `${packageJson.name}/${packageJson.version}`,
        },
        retry: 0,
      })
      // const {
      //   report: { date, duration, name },
      // } = body
      // req.log.info(`Received report data in ${(new Date().getMilliseconds() - start) / 1000}`, {
      //   date,
      //   duration,
      //   name,
      // })
      return {
        report: body.report,
      }
    } catch (err) {
      const message = err.body && err.body.errors ? err.body.errors.toString() : err.message
      throw Errors.INTERNAL_SERVER_ERROR(`${err.hostname}: ${message}`)
    }
  }

  private async getFlowContainerById(id: number, organizationId: number) {
    const flow = await this.flowService
      .findById(id)
      .withTenant(organizationId)
      .include(['group.entity.project'])
    return {
      project: flow.group.entity.project,
      flow,
    }
  }

  private async getFlowContainersByProjectId(id: number, scope: number, organizationId: number) {
    const project = await this.projectService.findById(id).withTenant(organizationId)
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
    const flows = await this.flowService
      .findByCriteria(criteria)
      .withTenant(organizationId)
      .withGraphJoined('group.entity')

    return {
      project,
      flows,
    }
  }

  public async getSignedDownloadUrlForReport(
    id: number,
    reportType: ReportType,
    modelType: ReportModelType,
    format: ReportFormat,
    period: string,
    tenant: Organization,
    scopeId?: number,
    minYears?: number,
  ): Promise<string> {
    const token = await downloadToken({
      id,
      reportType,
      modelType,
      format,
      period,
      scopeId,
      minYears,
      organizationId: tenant.id,
    })
    const baseUrl = tenant.baseUrl
    const restApiRoot = config.get<string>('restApiRoot')
    const downloadPath = `${restApiRoot}/v1/reports/download`
    const url = `${baseUrl}${downloadPath}?token=${token}`
    return url
  }

  async getReportDownloadByToken(token: string, reqId: string) {
    const details = (await decodeToken(token, Token.DOWNLOAD)) as DownloadReportPayload
    const { id, reportType, modelType, format, period, scopeId, minYears, organizationId } = details

    const output = await this.getFormattedReport(
      id,
      reportType,
      modelType,
      format,
      period,
      organizationId,
      reqId,
      scopeId,
      minYears,
    )
    const filename = slugify(`report-${reportType}-${modelType}.${format}`, {
      lower: true,
    })
    return { output, filename }
  }

  async getFormattedReport(
    id: number,
    reportType: ReportType,
    modelType: ReportModelType,
    format: ReportFormat,
    period: string,
    organizationId: number,
    reqId: string,
    scopeId?: number,
    minYears?: number,
    includeMeta?: boolean,
  ) {
    const reportingServiceConfig = config.get<IConfigMicroservice>('services.reportingService')
    const url = `${reportingServiceConfig.url}/reporting/${reportType}/${modelType}?period=${period}`
    const requestBody = await this.getRequestBody(modelType, id, scopeId, minYears, organizationId)
    const reportData = await this.fetchReport(url, requestBody, reqId)
    const output =
      format === 'csv'
        ? await this.exportService.getExportAsCSV(reportType, reportData, includeMeta, reqId)
        : null
    return output
  }
}
