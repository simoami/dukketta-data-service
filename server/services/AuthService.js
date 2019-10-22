// implementation of the operations in the openapi specification
import config from 'config'
import assert from 'assert'
import moment from 'moment'
import User from 'models/User'
import Identity from 'models/Identity'
import Auth from 'lib/auth'
import Errors from 'lib/errors'
import UserService from './UserService'
import RoleService from './RoleService'
import ResourceService from './ResourceService'
import { knexSnakeCaseMappers } from 'objection'
import { getIdentityFromRequest } from 'lib/common'
const authConfig = config.get('services.auth')

export default class AuthService {
  /**
   * authentication using user credential
   * @param  {} usernameOrEmail
   * @param  {} password
   * @param  {} expiresIn
   */
  authenticate = async (usernameOrEmail, password, expiresIn) => {
    const lcUsernameOrEmail = String(usernameOrEmail).toLowerCase()
    const identity = await Identity.query()
      .where('username', lcUsernameOrEmail)
      .orWhere('email', lcUsernameOrEmail)
      .first()
      .joinEager('user')
    // .skipUndefined()
    if (!identity || !identity.user.active) {
      throw Errors.AUTH_INVALID_CREDENTIALS()
    }
    let accessFailedCount = identity.accessFailedCount
    if (identity.lockoutSince) {
      if (moment(identity.lockoutSince).add(authConfig.lockoutDuration, 'seconds') > moment()) {
        throw Errors.AUTH_INVALID_CREDENTIALS({
          locked: true,
          attemptsLeft: 0
        })
      } else {
        accessFailedCount = 0
      }
    }
    const result = await Auth.compare(password, identity.password)
    if (!result) {
      accessFailedCount += 1
      const update = {
        accessFailedCount,
        lockoutSince:
          accessFailedCount > authConfig.maxFailedLoginAttempts ? new Date().toISOString() : null
      }
      await identity.$query().patchAndFetch(update)
      throw Errors.AUTH_INVALID_CREDENTIALS({
        locked: !!update.lockoutSince,
        attemptsLeft: Math.max(0, authConfig.maxFailedLoginAttempts - accessFailedCount + 1)
      })
    }

    await identity.$query().patchAndFetch({
      lastLogin: Identity.fn.now(),
      accessFailedCount: 0,
      lockoutSince: null
    })
    const token = await Auth.getToken({ id: identity.userId }, expiresIn)
    const refreshToken = await Auth.getToken(
      { id: identity.userId },
      authConfig.maxTokenRenew,
      Auth.token.REFRESH_TOKEN
    )
    return { token, refreshToken, identity }
  }

  /**
   * Renew access token using a refresh token
   * @param  {} refreshToken
   * @param  {} expiresIn
   */
  renewToken = async (refreshToken, expiresIn) => {
    try {
      const decodedToken = await Auth.decodeToken(refreshToken, Auth.token.REFRESH_TOKEN)
      const token = await Auth.getToken({ id: decodedToken.id }, expiresIn)
      return { token, identity: { userId: decodedToken.id } }
    } catch (err) {
      throw Errors.AUTH_INVALID_TOKEN('invalid refresh token')
    }
  }

  /**
   * Gets if a user has the required authorization to perform a
   * specific action on a given resource
   * @async
   * @param {any} username the user name
   * @param {any} action the action
   * @param {any} resourceName the resource name
   * @returns {boolean} true if authorized
   */
  // canUser = async (username, action, resourceName) => {
  //   const user = await UserService.findByUserName(username)

  //   assert(user.roles instanceof Array, 'user entity should contain roles relation')

  //   // How cool would be to use this functional style?
  //   // return user.roles.some(async role => await exports.canRole(role.name, action, resourceName));
  //   // Native promises do not support Promise.some and array methods do not know how to await...

  //   // imperative way of looking for a role with the proper access rights
  //   for (let i = 0; i < user.roles.length; i++) {
  //     if (await AuthService.canRole(user.roles[i].name, action, resourceName)) {
  //       return true
  //     }
  //   }

  //   return false
  // }

  /**
   * Gets if a role has the required authorization to perform a
   * specific action on a given resource
   * @async
   * @param {string} roleName the role name
   * @param {string} action the action
   * @param {string} resourceName the resource name
   * @returns {boolean} true if authorized
   */
  // canRole = async (roleName, action, resourceName) => {
  //   const getRole = RoleService.findByName(roleName)
  //   const getResource = ResourceService.findByName(resourceName)

  //   const [role, resource] = await Promise.all([getRole, getResource])

  //   // look for permission with provided action pointing to specified resource
  //   const permissions = await role
  //     .$relatedQuery('permissions')
  //     .eager('resource')
  //     .where('action', action)
  //     .andWhere('resourceId', resource.id)

  //   assert(permissions instanceof Array, 'role entity should contain permissions relation')

  //   return permissions.length > 0
  // }

  $isLoggedIn(ctx) {
    return this.$is(ctx.state.user)
  }
}

export const requireAuthenticated = (req, message = 'unauthenticated') => {
  if (getIdentityFromRequest(req) == null) {
    throw Errors.AUTH_INVALID_TOKEN(message)
  }
}
