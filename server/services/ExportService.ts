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
  public async getExportAsCSV(
    reportType: 'profitLoss' | 'cashFlow' | 'balanceSheet',
    reportData: KeyValue,
    includeMeta = true,
    reqId: string,
  ) {
    const exportServiceConfig = config.get<IConfigMicroservice>('services.exportService')
    const url = `${exportServiceConfig.url}/api/v1/reports/${reportType}/csv?include_meta=${includeMeta}`
    return await this.fetchExport(url, reportData, reqId)
  }

  private async fetchExport(url: string, requestBody: KeyValue, reqId: string) {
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
