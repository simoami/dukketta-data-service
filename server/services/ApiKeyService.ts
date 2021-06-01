// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import config from 'config'
import moment from 'moment'
import { ApiKey } from '@models/ApiKey'
import { KeyValue } from '@typings/globals'
import { generateName } from '@lib/common'
import { apiKeyToken } from '@lib/jwt'
import { IConfigAuthService } from '@typings/config'
import { PersistenceService } from './PersistenceService'
import { IApiKeyService } from './IApiKeyService'

const authConfig = config.get<IConfigAuthService>('services.auth')

@injectable()
export class ApiKeyService extends PersistenceService<ApiKey> implements IApiKeyService {
  public model = ApiKey

  /**
   * Get all api keys that the user belongs to
   */
  public getApiKeysByOrganizationId = async organizationId => {
    const apiKeys = await this.findAll().where('organizationId', organizationId)
    // .andWhere('active', true)
    return apiKeys
  }

  public getApiKey = async (apiKeyId: number, organizationId: number): Promise<ApiKey> => {
    return this.findById(apiKeyId).withTenant(organizationId)
  }

  public createApiKey = async (apiKey: Partial<ApiKey>): Promise<ApiKey> => {
    if (!apiKey.name) {
      apiKey.name = generateName()
    }
    apiKey.expiresAt = apiKey.expiresAt || moment(authConfig.apiKeyMaxExpiry).toISOString()
    apiKey.jwtApiKey = 'token' // await apiKeyToken(apiKey)
    const key = await this.create(apiKey)
    key.jwtApiKey = await apiKeyToken(key)
    await key.$query().patch()
    // queueWebhook(organizationId, Webhooks.CREATE_API_KEY, apiKey);
    return key
  }

  public patchApiKey = async (
    id: number,
    organizationId: number,
    data: Partial<ApiKey>,
  ): Promise<ApiKey> => {
    const apiKey = await this.getApiKey(id, organizationId)
    // if (apiKey.jwtApiKey) await invalidateToken(apiKey.jwtApiKey);
    const exists = p => typeof p !== 'undefined'
    if (exists(data.scopes) || exists(data.ipRestrictions) || exists(data.referrerRestrictions)) {
      data.jwtApiKey = await apiKeyToken({ ...apiKey, ...data })
    }
    return await this.model.query().patchAndFetchById(id, data)
  }

  public deleteApiKey = async (id: number, organizationId: number): Promise<void> => {
    await this.delete(id).withTenant(organizationId)
    // queueWebhook(organizationId, Webhooks.DELETE_ORGANIZATION);
  }

  public getApiKeyLogs = async (
    organizationId: number,
    apiKeyId: number,
    query: KeyValue,
  ): Promise<any[]> => {
    console.log('getApiKeyLogs', organizationId, apiKeyId, query)
    return []
  }
}
