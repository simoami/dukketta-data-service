/**
 * API Membership Controller
 * @controller
 */

import Joi from 'joi'
import { joiValidate, getIdentityFromRequest, hashIdToId, getTokenOrKey } from '@lib/common'
import { MembershipRole, OrgScopes } from '@lib/enums'
import { requireAuthenticated } from '@services/AuthService'
import { IMembershipService, InvitePayload } from '@services/IMembershipService'
import { can } from '@lib/policy'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const membershipService = container.get<IMembershipService>(TYPES.MembershipService)

/**
 * Lists memberships
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of users
 */
export const list = async (req: FastifyRequest) => {
  await can(getTokenOrKey(req))
    .access(OrgScopes.READ_ORG_MEMBERSHIPS)
    .of(req.tenant?.id)
    .orThrow()

  const { include } = req.query
  const includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  includes.push('role.permissions', 'user')

  const memberships = await membershipService.getMembershipsForOrganization(
    req.tenant?.id,
    req.query,
    includes,
  )
  return { memberships }
}

/**
 * Update a membership
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the updated user
 */
export const patchMembership = async function(req) {
  const id = parseInt(hashIdToId(req.params.id), 10)
  const { roleId } = req.body
  const payload = {
    ...req.body,
  }
  if (roleId) {
    payload.roleId = parseInt(hashIdToId(roleId), 10)
  }

  joiValidate(
    {
      roleId: Joi.number().optional(),
      grantRoleOnNewProjects: Joi.bool().optional(),
    },
    payload,
  )
  await can(getTokenOrKey(req))
    .access(
      OrgScopes.UPDATE_ORG_MEMBERSHIPS,
      await membershipService.getMembership(id, req.tenant?.id),
    )
    .of(req.tenant?.id)
    .orThrow()

  const membership = await membershipService.patchMembership(id, req.tenant?.id, payload)
  return { membership }
}

/**
 * Reactivate an inactive membership
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the updated user
 */
export const reactivate = async (req: FastifyRequest, rep: FastifyReply) => {
  // requireAuthenticated(req)
  const id = parseInt(hashIdToId(req.params.id), 10)
  await can(getTokenOrKey(req))
    .access(
      OrgScopes.UPDATE_ORG_MEMBERSHIPS,
      await membershipService.getMembership(id, req.tenant?.id),
    )
    .of(req.tenant?.id)
    .orThrow()

  // const targetMembership = await membershipService
  //   .findById(id)
  //   .withTenant(tenant.id)
  //   .withArchived()
  //   .withGraphJoined('role')
  // if (!targetMembership) {
  //   throw Errors.RESOURCE_NOT_FOUND()
  // }
  // if (targetMembership.role.slug === MembershipRole.ACCOUNT_OWNER) {
  //   throw Errors.FORBIDDEN(
  //     "Unable to reactive a user that is an account owner. Delegate current ownership to another user or change this member's role prior to reactivation",
  //   )
  // }
  await membershipService.reactivateMembership(id, req.tenant?.id)
  rep.code(204).send()
}

/**
 * Deactivate a membership
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the updated user
 */
export const deactivate = async (req: FastifyRequest, rep: FastifyReply) => {
  // const membership = await getMembershipFromRequest(req, membershipService)
  const id = parseInt(hashIdToId(req.params.id), 10)

  await can(getTokenOrKey(req))
    .access(
      OrgScopes.DELETE_ORG_MEMBERSHIPS,
      await membershipService.getMembership(id, req.tenant?.id),
    )
    .of(req.tenant?.id)
    .orThrow()
  // const targetMembership = await membershipService
  //   .findById(id)
  //   .withTenant(tenant.id)
  //   .withGraphJoined('role')
  // if (!targetMembership) {
  //   throw Errors.RESOURCE_NOT_FOUND()
  // }
  // if (targetMembership.role.slug === MembershipRole.ACCOUNT_OWNER) {
  //   throw Errors.FORBIDDEN('Unable to deactive the account owner. Delegate ownership to another user prior to deactivating this member')
  // }
  // if (membership.id === id) {
  //   throw Errors.FORBIDDEN(
  //     'Unable to deactivate the current user. Log back in as the owner or another admin of the accoun to deactivate this member',
  //   )
  // }

  await membershipService.deactivateMembership(id, req.tenant?.id)
  rep.code(204).send()
}

/**
 * Delete a user
 * @async
 * @param {Request} request the request object
 */
export const destroy = async (req: FastifyRequest, rep: FastifyReply) => {
  const id = parseInt(hashIdToId(req.params.id), 10)
  joiValidate(
    {
      id: Joi.number().required(),
    },
    { id },
  )
  await can(getTokenOrKey(req))
    .access(
      OrgScopes.DELETE_ORG_MEMBERSHIPS,
      await membershipService.getMembership(id, req.tenant?.id),
    )
    .of(req.tenant?.id)
    .orThrow()
  await membershipService.deleteMembership(id, req.tenant?.id)
  rep.code(204).send()
}

/**
 * Invite new members
 * @async
 * @param {Request} request the request object
 */
export const invite = async (req: FastifyRequest) => {
  const tokenUserId = getIdentityFromRequest(req)
  const { recipients, addToExistingProjects, addToFutureProjects, role }: InvitePayload = req.body

  joiValidate(
    {
      recipients: Joi.array()
        .items(
          Joi.object().keys({
            name: Joi.string()
              .min(1)
              .required(),
            email: Joi.string()
              .email()
              .required(),
          }),
        )
        .min(1),
      addToExistingProjects: Joi.boolean(),
      addToFutureProjects: Joi.boolean(),
      role: Joi.string(),
    },
    {
      recipients,
      addToExistingProjects,
      addToFutureProjects,
      role,
    },
  )

  await can(getTokenOrKey(req))
    .access(OrgScopes.CREATE_ORG_MEMBERSHIPS)
    .of(req.tenant?.id)
    .orThrow()

  const recipientsAdded = await membershipService.inviteMembersToOrganization(
    tokenUserId,
    recipients,
    role || MembershipRole.MEMBER,
    req.tenant?.id,
    req.locals,
    addToExistingProjects,
    addToFutureProjects,
  )
  return {
    recipientsAdded,
  }
}

/**
 * Transfer ownership to another user
 * @async
 * @param {Request} request the request object
 */
export const transferOwnership = async (req: FastifyRequest, rep: FastifyReply) => {
  const { password } = req.body
  const sourceId = parseInt(hashIdToId(req.params.id), 10)
  const targetId = parseInt(hashIdToId(req.body.targetId), 10)

  joiValidate(
    {
      sourceId: Joi.number().required(),
      targetId: Joi.number().required(),
      password: Joi.string()
        .min(4)
        .required(),
    },
    { sourceId, targetId, password },
  )

  await can(getTokenOrKey(req))
    .access(
      OrgScopes.UPDATE_ORG_MEMBERSHIPS,
      await membershipService.getMembership(sourceId, req.tenant?.id),
    )
    .of(req.tenant?.id)
    .orThrow()

  await membershipService.transferOwnership(sourceId, targetId, password, req.tenant?.id)
  rep.code(204).send()
}

/**
 * Join a pending membership
 * @async
 * @param {Request} request the request object
 */
export const joinMembership = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const tokenUserId = getIdentityFromRequest(req)
  const id = parseInt(hashIdToId(req.params.id), 10)
  joiValidate(
    {
      id: Joi.number().required(),
    },
    { id },
  )
  // await canOrThrow(
  //   userId,
  //   OrgScopes.JOIN_ORG_MEMBERSHIPS, // new one?
  //   "organization",
  //   organizationId
  // )
  await membershipService.joinMembership(id, tokenUserId)
  rep.code(204).send()
}

/**
 * Reinvite a user in pending state
 * @async
 * @param {Request} request the request object
 */
export const reinvite = async (req: FastifyRequest, rep: FastifyReply) => {
  const tokenUserId = getIdentityFromRequest(req)
  const id = parseInt(hashIdToId(req.params.id), 10)
  joiValidate(
    {
      id: Joi.number().required(),
    },
    { id },
  )
  await can(getTokenOrKey(req))
    .access(OrgScopes.CREATE_ORG_MEMBERSHIPS)
    .of(req.tenant?.id)
    .orThrow()
  await membershipService.resendInvite(id, tokenUserId)
  rep.code(204).send()
}
