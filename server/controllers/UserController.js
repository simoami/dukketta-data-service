/**
 * API User Controller
 * @module
 */

import { getIdentityFromRequest, getMembershipFromRequest, getTenantFromRequest } from 'lib/common'
import UserService from 'services/UserService'
import MembershipService from 'services/MembershipService'
import AccountService from 'services/AccountService'
import { requireAuthenticated } from 'services/AuthService'
import Errors from 'lib/errors'

const userService = new UserService()
const accountService = new AccountService()
const membershipService = new MembershipService()

/**
 * Lists users
 * @async
 * @param {Request} request the request object
 * @param {Toolkit} h the response toolkit
 * @returns {Response} the response object containing the list of users
 */
exports.list = async (req, rep) => {
  console.error('List to be implemented')
  throw new Error('list() to be implemented')
  // const [count, users] = await Promise.all([
  //   UserService.count(request.query),
  //   UserService.list(request.query)
  // ])

  // return h.paginate(users, count)
}

/**
 * Gets a user profile
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the user
 */
exports.getProfile = async (req, rep) => {
  requireAuthenticated(req)
  const tenant = getTenantFromRequest(req)
  const userId = getIdentityFromRequest(req)

  const user = await userService.getProfile(userId)
  if (!user) throw Errors.AUTH_INVALID_TOKEN('User in session not found')
  const memberships = (user.memberships || []).map(m => {
    return {
      id: m.id,
      accountEmail: m.accountEmail,
      accountPhone: m.accountPhone,
      account: {
        id: m.account.id,
        name: m.account.name,
        subdomain: m.account.subdomain,
        baseUrl: m.account.baseUrl,
        logoUrl: null,
        maxForecastYears: m.account.maxForecastYears,
        maxProjects: m.account.maxProjects,
        maxUsers: m.account.maxUsers,
        features: m.account.features
      },
      role: m.role.slug,
      permissions: m.role.permissions.map(p => p.slug)
    }
  })
  const { email, username, emailVerified, phoneVerified } = user.identity || {}
  const profile = {
    ...user,
    username,
    email,
    emailVerified,
    phoneVerified,
    memberships,
    currentMembership: tenant ? memberships.find(m => m.account.id === tenant.id) : null
  }
  delete profile.identity

  return {
    profile
  }
}

/**
 * Update profile
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the updated profile
 */
exports.updateProfile = async (req, rep) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)

  const { password, ...payload } = req.body
  delete payload.id
  delete payload.createdAt
  delete payload.updatedAt
  delete payload.createdBy
  delete payload.updatedBy
  delete payload.sortOrder
  delete payload.memberships
  delete payload.currentMembership
  delete payload.active
  delete payload.email

  let user = await userService.findById(userId)
  if (!user) throw Errors.AUTH_INVALID_TOKEN('User in session not found')

  await userService.patch(user, payload)

  if (password) {
    await userService.changePassword(id, password)
  }

  return exports.getProfile(req, res)
  // user = await user
  //   .$query()
  //   .omit(['password'])
  //   .include(include, '[roles]')
  // return { user }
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
