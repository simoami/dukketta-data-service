import got from 'got'
import config from 'config'
import { injectable } from 'inversify'
import { Errors } from '@lib/errors'
import { IConfigMicroservice } from '@typings/config'
import { KeyValue } from '@typings/globals'
import { lazyInject } from '../inversify.config'
import { IReportService } from './IReportService'
import { TYPES } from '../typings/inversify'
import { IProjectService } from './IProjectService'
import { IFlowService } from './IFlowService'
import packageJson from '../../package.json'

@injectable()
export class ReportService implements IReportService {
  @lazyInject(TYPES.ProjectService) private projectService: IProjectService
  @lazyInject(TYPES.FlowService) private flowService: IFlowService

  async getBalanceSheetReport(
    modelType: 'project' | 'flow',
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
    return await this.getFSReport(url, requestBody, reqId)
  }

  async getProfitLossReport(
    modelType: 'project' | 'flow',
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
    return await this.getFSReport(url, requestBody, reqId)
  }

  async getCashFlowReport(
    modelType: 'project' | 'flow',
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
    return await this.getFSReport(url, requestBody, reqId)
  }

  private async getRequestBody(
    modelType: 'project' | 'flow',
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

  private async getFSReport(url: string, requestBody: KeyValue, reqId: string) {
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
}
