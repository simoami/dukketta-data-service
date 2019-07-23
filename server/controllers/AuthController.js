/**
 * API Auth controller
 * @module
 */

import config from 'config'
import AuthService from 'services/AuthService'
import UserService from 'services/UserService'
import Errors from 'lib/errors'

const authConfig = config.get('services.auth')
const authService = new AuthService()
const userService = new UserService()

const internals = {}
internals.tokenCookieOptions = {
  domain: authConfig.domain,
  path: '/',
  secure: true, // warm & fuzzy feelings
  httpOnly: true, // prevent javascript from messing with it
  sameSite: true // don't allow violations of RFC 6265
}
internals.loggedInCookieOptions = {
  ...internals.tokenCookieOptions,
  maxAge: 1 * 24 * 60 * 60, // expires in one day
  httpOnly: false
}

internals.loginResponse = {
  success: true,
  message: 'logged in'
}

internals.logoutResponse = {
  success: true,
  message: 'logged out'
}

internals.resetResponse = {
  success: true,
  message: 'password reset'
}

internals.updatePassword = {
  success: true,
  message: 'password update'
}

const stateless = false

/**
 * Login a user
 * @async
 * @param {Request} request the request object
 * @param {Toolkit} h the response toolkit
 * @returns {Response} the response object containing the jwt token
 */
exports.login = async (req, rep) => {
  const { username, email, password } = req.body
  const ttl = stateless ? authConfig.renewIn : authConfig.expiresIn
  try {
    const { token, identity } = await authService.authenticate(username || email, password, ttl)

    // const maxAge = authConfig.maxAge
    // return { token, maxAge, email: identity.email, userId: identity.userId }

    if (stateless) {
      // api uses stateless auth (no cookies) and hence does not require csrf protection
      return (
        rep
          .header('Server-Authorization', loginData.token)
          // .send(internals.loginResponse)
          .send({ token, maxAge: ttl, email: identity.email, userId: identity.userId })
      )
    }

    return (
      rep
        .setCookie('token', token, internals.tokenCookieOptions) // store token in cookie for server side rendered pages
        .setCookie('loggedIn', true, internals.loggedInCookieOptions) // clear stored token
        // .send(internals.loginResponse)
        .send({ token, maxAge: ttl, email: identity.email, userId: identity.userId })
        .header('Server-Authorization', token)
    ) // send token in auth header for ajax requests
  } catch (error) {
    if (Errors.AUTH_INVALID_CREDENTIALS.match(error)) {
      req.log.debug({ username }, 'login failure')
    }
    // return rep.unauthorized('Invalid credentials')
    return error
  }
}

/**
 * Logout a user
 * @param {Request} request the request object
 * @param {Toolkit} h the response toolkit
 * @returns {Response} the response object
 */
exports.logout = function(req, rep) {
  if (stateless) {
    return internals.logoutResponse
  }
  const tokenCookieOptions = Object.assign({}, internals.tokenCookieOptions)
  const loggedInCookieOptions = Object.assign({}, internals.loggedInCookieOptions)
  tokenCookieOptions.maxAge = 0
  loggedInCookieOptions.maxAge = 0
  return rep
    .setCookie('token', null, tokenCookieOptions) // clear stored token
    .setCookie('loggedIn', false, loggedInCookieOptions) // clear stored token
    .send(internals.logoutResponse)
}

/**
 * Renew user authentication
 * @param {Request} request the request object
 * @param {Toolkit} h the response toolkit
 * @returns {Response} the response object containing the jwt token
 */
exports.renew = async (req, rep) => {
  const splitAuthorizationHeader = request.headers.authorization.split(' ')

  // Authorization Header syntax: [type] <credentials>
  const credentials =
    splitAuthorizationHeader.length === 1
      ? splitAuthorizationHeader[0]
      : splitAuthorizationHeader[1]

  const token = await Auth.renewToken(credentials)
  return h.response(internals.loginResponse).header('Server-Authorization', token)
}

/**
 * Sends email with password reset link
 * @param {Request} request the request object
 * @param {Toolkit} h the response toolkit
 * @returns {Response} the response object
 */
exports.passwordReset = async (req, rep) => {
  try {
    await userService.sendPasswordResetEmail(request.headers.origin, request.payload.email)

    request.logger.info({ email: request.payload.email }, 'password reset')
    return h.response(internals.resetResponse)
  } catch (error) {
    request.logger.debug({ email: request.payload.email }, 'password reset failure')
    return error
  }
}

/**
 * Updates the user password
 * @param {Request} request the request object
 * @param {Toolkit} h the response toolkit
 * @returns {Response} the response object
 */
exports.passwordUpdate = async (req, rep) => {
  let id, user

  try {
    // make sure we got a valid token before rendering registration form
    id = (await Auth.decodeToken(request.query.token, Auth.token.PASSWORD_RESET)).id
    user = await userService.findById(id)
  } catch (error) {
    request.logger.debug({ message: error.message }, 'password update failure')
    throw Errors.AUTH_UNAUTHORIZED('Authentication Failure')
  }

  if (!user.active || user.email !== request.payload.email) {
    request.logger.debug('password update failed for inactive user')
    throw Errors.AUTH_UNAUTHORIZED()
  }

  await userService.update(id, request.payload)
  request.logger.info({ user: user }, 'password update')

  return h.response(internals.updatePassword)
}
