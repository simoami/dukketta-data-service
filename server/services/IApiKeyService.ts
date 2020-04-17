import { ApiKey } from '@models/ApiKey'
import { KeyValue } from '@typings/globals'
import { IPersistenceService } from './IPersistenceService'

export interface IApiKeyService extends IPersistenceService<ApiKey> {
  /**
   * Get all api keys that the user belongs to
   */
  getApiKeysByOrganizationId: (organizationId: number) => Promise<ApiKey[]>
  getApiKey: (id: number, organizationId: number) => Promise<ApiKey>
  createApiKey: (data: Partial<ApiKey>) => Promise<ApiKey>
  patchApiKey: (id: number, organizationId: number, data: Partial<ApiKey>) => Promise<ApiKey>
  deleteApiKey: (id: number, organizationId: number) => Promise<void>
  getApiKeyLogs: (organizationId: number, apiKeyId: number, query: KeyValue) => Promise<any[]>
}
