export interface IReportService {
  getBalanceSheetReport(
    modelType: 'project' | 'flow',
    id: number,
    scopeId: number,
    period: string,
    minYears: number,
    organizationId: number,
    reqId: string,
  ): {}
  getProfitLossReport(
    modelType: 'project' | 'flow',
    id: number,
    scopeId: number,
    period: string,
    minYears: number,
    organizationId: number,
    reqId: string,
  ): {}
  getCashFlowReport(
    modelType: 'project' | 'flow',
    id: number,
    scopeId: number,
    period: string,
    minYears: number,
    organizationId: number,
    reqId: string,
  ): {}
}
