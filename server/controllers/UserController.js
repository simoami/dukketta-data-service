/**
 * API User Controller
 * @module
 */

import UserService from 'services/UserService'
import MembershipService from 'services/MembershipService'
import AccountService from 'services/AccountService'

// const userService = new UserService()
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
  const [count, users] = await Promise.all([
    UserService.count(request.query),
    UserService.list(request.query)
  ])

  return h.paginate(users, count)
}

/**
 * Gets a user profile
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the user
 */
exports.getProfile = async (req, rep) => {
  const token = req.accessToken
  const tenant = req.tenant

  if (!token) {
    return rep.unauthorized()
  }
  if (!tenant) {
    return rep.forbidden('tenant unidentified')
  }

  const member = await membershipService.getProfile(token.id, tenant.id)
  // const user = await userService.getProfile(token.id)
  if (!member) return rep.unauthorized('User in session not found')
  const accounts = await accountService.getAccountsByUser(token.id)
  const profile = {
    ...member,
    accounts: accounts.map(a => ({ id: a.id, name: a.name, subdomain: a.subdomain }))
  }
  return {
    profile
  }
}

/**
 * Gets a user
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the user
 */
exports.get = (req, rep) => {
  // path params are passed as strings
  const id = Number.parseInt(req.params.id)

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
exports.update = async function(request) {
  // path params are passed as strings
  const [id, payload] = [Number.parseInt(request.params.id), request.payload]

  const data = await UserService.update(id, payload)

  // make sure the password is not sent in the response
  delete data.password

  return data
}
