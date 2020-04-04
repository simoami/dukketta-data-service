/**
 * API Key Controller
 * @module
 */

import Joi from 'joi'
import { IApiKeyService } from '@services/IApiKeyService'
import { requireAuthenticated } from '@services/AuthService'
import { joiValidate, getTokenOrKey, hashIdToId } from '@lib/common'
import { OrgScopes } from '@lib/enums'
import { can } from '@lib/policy'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const apiKeyService = container.get<IApiKeyService>(TYPES.ApiKeyService)

/**
 * Lists api keys
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of api keys
 */
export const listApiKeys = async (req: FastifyRequest) => {
  await can(getTokenOrKey(req))
    .access(OrgScopes.READ_ORG_API_KEYS)
    .of(req.tenant?.id)
    .orThrow()
  const apiKeys = await apiKeyService.getApiKeysByOrganizationId(req.tenant?.id)
  return { apiKeys }
}

/**
 * Create a new org
 * @async
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the created org
 */
export const createApiKey = async (req: FastifyRequest) => {
  requireAuthenticated(req)

  joiValidate(
    {
      name: Joi.string(),
      description: Joi.string(),
      scopes: Joi.string(),
      ipRestrictions: Joi.string(),
      referrerRestrictions: Joi.string(),
    },
    req.body,
  )

  await can(getTokenOrKey(req))
    .access(OrgScopes.CREATE_ORG_API_KEYS)
    .of(req.tenant?.id)
    .orThrow()

  const payload = {
    ...req.body,
    organizationId: req.tenant?.id,
    active: true,
  }
  const apiKey = await apiKeyService.createApiKey(payload)
  return { apiKey }
}

export const getApiKey = async (req: FastifyRequest) => {
  const id = parseInt(hashIdToId(req.params.id), 10)
  joiValidate({ id: Joi.number().required() }, { id })
  await can(getTokenOrKey(req))
    .access(OrgScopes.READ_ORG_API_KEYS, await apiKeyService.findById(id))
    .of(req.tenant?.id)
    .orThrow()

  // await canOrThrow(userId, OrgScopes.READ_ORG, "apiKey", id))
  const apiKey = await apiKeyService.findById(id)
  return { apiKey }
}

export const patchApiKey = async (req: FastifyRequest) => {
  const id = parseInt(hashIdToId(req.params.id), 10)
  joiValidate({ id: Joi.number().required() }, { id })

  joiValidate(
    {
      name: Joi.string().optional(),
      subdomain: Joi.string()
        .min(2)
        .max(16)
        .regex(/^[0-9a-z]+$/i, 'combination of alpha-numeric characters')
        .optional()
        .allow(''),
      forceTwoFactor: Joi.boolean().optional(),
      autoJoinDomain: Joi.boolean().optional(),
      onlyAllowDomain: Joi.boolean().optional(),
      ipRestrictions: Joi.string().optional(),
      logoUrl: Joi.string().optional(),
    },
    req.body,
  )
  await can(getTokenOrKey(req))
    .access(OrgScopes.UPDATE_ORG_API_KEYS, await apiKeyService.findById(id))
    .of(req.tenant?.id)
    .orThrow()
  const apiKey = await apiKeyService.patchApiKey(id, req.body)
  return { apiKey }
}

// @Delete(":id")
export const deleteApiKey = async (req: FastifyRequest) => {
  const id = parseInt(hashIdToId(req.params.id), 10)
  joiValidate({ id: Joi.number().required() }, { id })
  await can(getTokenOrKey(req))
    .access(OrgScopes.DELETE_ORG_API_KEYS, await apiKeyService.findById(id))
    .of(req.tenant?.id)
    .orThrow()
  await apiKeyService.deleteApiKey(id)
  return { success: true, message: 'api-key-deleted' }
}

// @Get(":apiKeyId/logs")
export const getApiKeyLogs = async (req: FastifyRequest) => {
  const id = parseInt(hashIdToId(req.params.id), 10)

  joiValidate({ id: Joi.number().required() }, { id })
  // joiValidate(
  //   {
  //     id: Joi.string().required(),
  //     apiKeyId: Joi.string().required(),
  //   },
  //   { id, apiKeyId },
  // )
  await can(getTokenOrKey(req))
    .access(OrgScopes.READ_ORG_API_KEY_LOGS, await apiKeyService.findById(id))
    .of(req.tenant?.id)
    .orThrow()

  const logs = apiKeyService.getApiKeyLogs(req.tenant?.id, id, req.query)
  return { logs }
}
