/**
 * API Organization Controller
 * @module
 */

import Joi from 'joi'
import { requireAuthenticated } from '@services/AuthService'
import { getIdentityFromRequest, joiValidate, getTokenOrKey } from '@lib/common'
import { IOrganizationService } from '@services/IOrganizationService'
import { OrgScopes } from '@lib/enums'
import { can } from '@lib/policy'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const organizationService = container.get<IOrganizationService>(TYPES.OrganizationService)

/**
 * Lists organizations
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of organizations
 */
export const listOrganizations = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const token = req.accessToken
  const organizations = await organizationService.getOrganizationsByUser(token.id)
  return {
    organizations: organizations.map(a => ({
      id: a.id,
      name: a.name,
      subdomain: a.subdomain,
      baseUrl: a.baseUrl,
      logoUrl: a.logoUrl,
      maxProjects: a.maxProjects,
      maxUsers: a.maxUsers,
      maxForecastYears: a.maxForecastYears,
      features: a.features,
    })),
  }
}

/**
 * Create a new org
 * @async
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the created org
 */
export const createOrganization = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const { name, subdomain } = req.body

  const data = {
    name,
    subdomain,
  }

  joiValidate(
    {
      name: Joi.string().required(),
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
    data,
  )
  // restrict ownership to a single organization
  // const ownerMemberships = await membershipService.getMembershipsAsOwner(userId)
  // if (ownerMemberships.length > 0) {
  //   throw Errors.RESOURCE_LIMIT('maximum allowed organizations reached')
  // }
  const organization = await organizationService.createOrganization(userId, data)

  return { organization }
}

export const getOrganization = async (req: FastifyRequest) => {
  const organizationId = await organizationService.getIdBySubdomain(req.params.id)
  joiValidate({ organizationId: Joi.number().required() }, { organizationId })
  await can(getTokenOrKey(req))
    .access(OrgScopes.READ_ORG, await organizationService.findById(organizationId))
    .of(req.tenant?.id)
    .orThrow()

  // await canOrThrow(userId, OrgScopes.READ_ORG, "organization", id))
  const organization = await organizationService.findById(organizationId)
  return { organization }
}

export const patchOrganization = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  // const userId = getIdentityFromRequest(req)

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
  const id = await organizationService.getIdBySubdomain(req.params.id)
  joiValidate({ id: Joi.number().required() }, { id })
  await can(getTokenOrKey(req))
    .access(OrgScopes.UPDATE_ORG, await organizationService.findById(id))
    .of(req.tenant?.id)
    .orThrow()
  const organization = await organizationService.patchOrganization(id, req.body)
  return { organization }
}

// @Delete(":id")
export const deleteOrganization = async (req: FastifyRequest) => {
  // const userId = getIdentityFromRequest(req)
  const organizationId = await organizationService.getIdBySubdomain(req.params.id)
  joiValidate({ organizationId: Joi.string().required() }, { organizationId })
  await can(getTokenOrKey(req))
    .access(OrgScopes.DELETE_ORG, await organizationService.findById(organizationId))
    .of(req.tenant?.id)
    .orThrow()
  await organizationService.deleteOrganization(organizationId)
  return { success: true, message: 'organization-deleted' }
}

export const checkOrganizationExists = async (req: FastifyRequest) => {
  const { subdomain } = req.body
  joiValidate(
    {
      subdomain: Joi.string()
        .min(3)
        .max(16)
        .regex(/^[0-9a-z]+$/i, 'combination of alpha-numeric characters'),
    },
    { subdomain },
  )
  const exists = await organizationService.checkOrganizationExists(subdomain)
  return { exists }
}
