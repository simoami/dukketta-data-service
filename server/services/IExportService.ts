import { KeyValue } from '@typings/globals'

export interface IExportService {
  getBalanceSheetAsCSV(reportData: KeyValue, reqId: string): {}
  getProfitLossAsCSV(reportData: KeyValue, reqId: string): {}
  getCashFlowAsCSV(reportData: KeyValue, reqId: string): {}
}
