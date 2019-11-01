/**
 * API User Controller
 * @module
 */

import { getIdentityFromRequest, getMembershipFromRequest, getTenantFromRequest } from 'lib/common'
import MemberService from 'services/MemberService'
import UserService from 'services/UserService'
import AccountService from 'services/AccountService'
import { requireAuthenticated } from 'services/AuthService'
import Errors from 'lib/errors'

const membershipService = new MemberService()

/**
 * Lists account users
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of users
 */
exports.list = async (req, rep) => {
  requireAuthenticated(req)
  const membership = await getMembershipFromRequest(req)
  const tenant = getTenantFromRequest(req)
  if (!membership) throw Errors.AUTH_UNAUTHORIZED()

  const { include } = req.query
  let includes = include ? include.replace(/[\[\]]/g, '').split(',') : []
  includes.push('role.permissions', 'user.identity')

  let members = await membershipService
    .findAll(req.query)
    .withTenant(tenant.id)
    .include(includes, '[user.identity,role.permissions]')
  members = members.map(m => {
    let data = m.toJSON()
    data = {
      ...data,
      firstName: data.user.firstName,
      lastName: data.user.lastName,
      fullName: data.user.fullName,
      title: data.user.title,
      language: data.user.language,
      lastLogin: data.user.identity.lastLogin,
      email: data.user.identity.email,
      username: data.user.identity.username,
      status: data.user.identity ? 'active' : 'pending'
    }
    delete data.user
    return data
  })
  return { members }
}

/**
 * Gets a user
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the user
 */
exports.get = (req, rep) => {
  // path params are passed as strings
  const { id } = req.params.id

  return UserService.findById(id)
}

/**
 * Create a new user
 * @async
 * @param {Request} request the request object
 * @param {Toolkit} h the response toolkit
 * @returns {Response} the response object containing the created user
 */
exports.create = async (req, rep) => {
  const data = await UserService.add(request.payload)

  // make sure the password is not sent in the response
  delete data.password

  return h.response(data).created('/user/' + data.id)
}

/**
 * Delete a user
 * @async
 * @param {Request} request the request object
 * @param {Toolkit} h the response toolkit
 * @returns {Response} the response object
 */
exports.delete = async (req, rep) => {
  await UserService.delete(request.params.id)

  return h.response().code(204)
}

/**
 * Update a user
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the updated user
 */
exports.update = async function(req, res) {
  const userId = getMembershipFromRequest(req)
  if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  const { id } = req.params
  const payload = req.body
  delete payload.id
  delete payload.createdAt
  delete payload.updatedAt
  delete payload.createdBy
  delete payload.updatedBy
  delete payload.sortOrder
  // delete payload.memberships
  // delete payload.currentMembership
  delete payload.active

  let user = await this.findById(id)
  if (!user) return rep.notFound('User not found')
  // TODO check permissions
  await this.patch(user, payload)
  return user
}
