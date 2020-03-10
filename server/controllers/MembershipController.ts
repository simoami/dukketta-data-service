/**
 * API Membership Controller
 * @controller
 */

import Joi from 'joi'
import { getMembershipFromRequest, getTenantFromRequest, joiValidate, getIdentityFromRequest, hashIdToId } from '@lib/common'
import { MembershipRole } from '@lib/enums'
import { Errors } from '@lib/errors'
import { requireAuthenticated } from '@services/AuthService'
import { IMembershipService, InvitePayload } from '@services/IMembershipService'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const membershipService = container.get<IMembershipService>(TYPES.MembershipService)

/**
 * Lists account users
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of users
 */
export const list = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  if (!membership) {
    throw Errors.FORBIDDEN()
  }

  const { include } = req.query
  const includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  includes.push('role.permissions', 'user')

  const memberships = await membershipService.getMembershipsForOrganization(tenant.id, req.query, includes)

  return { memberships }
  // const members = memberships.map(m => {
  //   let data = m.toJSON()
  //   const user = data.user
  //   data = {
  //     ...data,
  //     name: user && user.name,
  //     title: user && user.title,
  //     language: user && user.language,
  //     lastLogin: user.lastLogin,
  //     // email: user.email,
  //     username: user.username,
  //     status: user.active,
  //   }
  //   delete data.user
  //   return data
  // })
  return { memberships }
}

// /**
//  * Create a new user
//  * @async
//  * @param {Request} request the request object
//  * @returns {Response} the response object containing the updated user
//  */
// export const create = async (req: FastifyRequest, rep: FastifyReply) => {
//   const data = await UserService.add(request.payload)

//   // make sure the password is not sent in the response
//   delete data.password

//   return h.response(data).created('/user/' + data.id)
// }

/**
 * Reactivate an inactive user
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the updated user
 */
export const reactivate = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  // ACCESS CHECK
  if (!membership || !membership.$hasAccess('users:manage')) {
    throw Errors.FORBIDDEN()
  }
  const id = parseInt(hashIdToId(req.params.id), 10)
  const member = await membershipService
    .findById(id)
    .withTenant(tenant.id)
    .withArchived()
    .withGraphJoined('role')
  if (!member) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  if (member.role.slug === MembershipRole.ACCOUNT_OWNER) {
    throw Errors.FORBIDDEN(
      "Unable to reactive a user that is an account owner. Delegate current ownership to another user or change this member's role prior to reactivation",
    )
  }
  await membershipService.patch(member, { deletedAt: null }, { userId: membership.userId }).withArchived()
  return member
}

/**
 * Deactivate a user
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the updated user
 */
export const deactivate = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const tenant = getTenantFromRequest(req)
  // ACCESS CHECK
  if (!membership || !membership.$hasAccess('users:manage')) {
    throw Errors.FORBIDDEN()
  }
  const id = parseInt(hashIdToId(req.params.id), 10)
  const member = await membershipService
    .findById(id)
    .withTenant(tenant.id)
    .withGraphJoined('role')
  if (!member) {
    throw Errors.RESOURCE_NOT_FOUND()
  }
  if (member.role.slug === MembershipRole.ACCOUNT_OWNER) {
    throw Errors.FORBIDDEN('Unable to deactive the account owner. Delegate ownership to another user prior to deactivating this member')
  }
  if (membership.id === id) {
    throw Errors.FORBIDDEN(
      'Unable to deactivate the current user. Log back in as the owner or another admin of the accoun to deactivate this member',
    )
  }

  await membershipService
    .findById(id)
    .withTenant(tenant.id)
    .delete()
  // rep.code(204).send()
  return member
}

/**
 * Delete a user
 * @async
 * @param {Request} request the request object
 */
export const destroy = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const tokenUserId = getIdentityFromRequest(req)
  // const tenant = getTenantFromRequest(req)
  const id = parseInt(hashIdToId(req.params.id), 10)
  joiValidate(
    {
      id: Joi.number().required(),
    },
    { id },
  )
  // ACCESS CHECK
  // const organizationId = membership ? membership.organizationId : targetMembership.organizationId

  // only an admin can remove a membership within an org or a member can leave (self remove) from an org
  // await canOrThrow(
  //   userId,
  //   OrgScopes.DELETE_ORG_MEMBERSHIPS,
  //   "organization",
  //   organizationId
  // )
  await membershipService.deleteMembership(id, tokenUserId)
  rep.code(204).send()
}

// /**
//  * Update a user
//  * @async
//  * @param {Request} request the request object
//  * @returns {Response} the response object containing the updated user
//  */
// export const update = async function(req, res) {
//   const userId = getIdentityFromRequest(req)
//   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

//   const id = parseInt(hashIdToId(req.params.id), 10)
//   const payload = req.body
//   delete payload.id
//   delete payload.createdAt
//   delete payload.updatedAt
//   delete payload.sortOrder
//   // delete payload.memberships
//   // delete payload.currentMembership
//   delete payload.active

//   let user = await this.findById(id)
//   if (!user) return rep.notFound('User not found')
//   // TODO check permissions
//   await this.patch(user, payload, { userId: membership.userId })
//   return user
// }

/**
 * Invite new members
 * @async
 * @param {Request} request the request object
 */
export const invite = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)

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

  // ACCESS CHECK
  if (!membership || !membership.$hasAccess('users:manage')) {
    throw Errors.FORBIDDEN()
  }
  // await canOrThrow(
  //   userId,
  //   OrgScopes.CREATE_ORG_MEMBERSHIPS,
  //   "organization",
  //   organizationId
  // )

  const recipientsAdded = await membershipService.inviteMembersToOrganization(
    membership.user.id,
    recipients,
    role || MembershipRole.MEMBER,
    membership.organization,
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
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  const { password } = req.body
  // ACCESS CHECK
  if (!membership || !membership.$hasAccess('users:manage')) {
    throw Errors.FORBIDDEN()
  }
  const id = parseInt(hashIdToId(req.params.id), 10)
  const targetId = parseInt(hashIdToId(req.body.targetId), 10)
  joiValidate(
    {
      id: Joi.number().required(),
      targetId: Joi.number().required(),
      password: Joi.string()
        .min(4)
        .required(),
    },
    { id, targetId, password },
  )
  // await canOrThrow(
  //   userId,
  //   OrgScopes.CREATE_ORG_MEMBERSHIPS,
  //   "organization",
  //   organizationId
  // )
  await membershipService.transferOwnership(id, targetId, password, membership.organization.id)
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
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req, membershipService)
  // ACCESS CHECK
  if (!membership || !membership.$hasAccess('users:manage')) {
    throw Errors.FORBIDDEN()
  }
  const id = parseInt(hashIdToId(req.params.id), 10)
  joiValidate(
    {
      id: Joi.number().required(),
    },
    { id },
  )
  // await canOrThrow(
  //   userId,
  //   OrgScopes.READ_ORG_MEMBERSHIPS,
  //   "organization",
  //   organizationId
  // )
  await membershipService.resendInvite(membership.user.id, id)
  rep.code(204).send()
}
