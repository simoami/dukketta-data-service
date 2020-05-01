import got from 'got'
import config from 'config'
import { injectable } from 'inversify'
import { Errors } from '@lib/errors'
import { IConfigMicroservice } from '@typings/config'
import { KeyValue } from '@typings/globals'
import { IExportService } from './IExportService'
import packageJson from '../../package.json'

@injectable()
export class ExportService implements IExportService {
  public async getBalanceSheetAsCSV(reportData: KeyValue, reqId: string) {
    const exportServiceConfig = config.get<IConfigMicroservice>('services.exportService')
    const url = `${exportServiceConfig.url}/api/v1/reports/balanceSheet/csv`
    return await this.getExport(url, reportData, reqId)
  }

  public async getProfitLossAsCSV(reportData: KeyValue, reqId: string) {
    const exportServiceConfig = config.get<IConfigMicroservice>('services.exportService')
    const url = `${exportServiceConfig.url}/api/v1/reports/profitLoss/csv`
    return await this.getExport(url, reportData, reqId)
  }

  public async getCashFlowAsCSV(reportData: KeyValue, reqId: string) {
    const exportServiceConfig = config.get<IConfigMicroservice>('services.exportService')
    const url = `${exportServiceConfig.url}/api/v1/reports/cashFlow/csv`
    return await this.getExport(url, reportData, reqId)
  }

  private async getExport(url: string, requestBody: KeyValue, reqId: string) {
    try {
      // req.log.info(`Fetching report from ${url}`)
      // const start: number = new Date().getMilliseconds()
      const { body } = await got.post(url, {
        body: JSON.stringify(requestBody),
        headers: {
          'content-type': 'application/json',
          'x-request-id': reqId,
          'user-agent': `${packageJson.name}/${packageJson.version}`,
        },
        responseType: 'text',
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
      return body
    } catch (err) {
      const message = err.body && err.body.errors ? err.body.errors.toString() : err.message
      throw Errors.INTERNAL_SERVER_ERROR(`${err.hostname}: ${message}`)
    }
  }
}
