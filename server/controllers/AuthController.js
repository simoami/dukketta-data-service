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
  maxAge: 1 * 24 * 60 * 60, // expires in one day
  secure: true, // warm & fuzzy feelings
  httpOnly: true, // prevent javascript from messing with it
  sameSite: true // don't allow violations of RFC 6265
}
internals.refreshTokenCookieOptions = {
  domain: authConfig.domain,
  path: '/api/v1/auth/refresh',
  maxAge: 7 * 24 * 60 * 60, // expires in seven days
  secure: true, // warm & fuzzy feelings
  httpOnly: true, // prevent javascript from messing with it
  sameSite: true // don't allow violations of RFC 6265
}
internals.loggedInCookieOptions = {
  ...internals.tokenCookieOptions,
  httpOnly: false
}

internals.loginResponse = {
  success: true,
  message: 'logged in'
}

internals.tokenRenewResponse = {
  success: true,
  message: 'token refreshed'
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

/**
 * Login a user
 * @async
 * @param {Request} request the request object
 * @param {Reply} rep the request object
 * @returns {Response} the response object containing the jwt token
 */
exports.login = async (req, rep) => {
  const { username, email, password } = req.body
  const stateless = req.headers['x-access-type'] !== 'web'
  const ttl = stateless ? authConfig.renewIn : authConfig.expiresIn
  try {
    const { token, refreshToken, identity } = await authService.authenticate(
      username || email,
      password,
      ttl
    )

    if (stateless) {
      // api uses stateless auth (no cookies) and hence does not require csrf protection
      return rep
        .header('Server-Authorization', token)
        .send({ token, refreshToken, maxAge: ttl, email: identity.email, userId: identity.userId })
    }

    return rep
      .setCookie('token', token, internals.tokenCookieOptions) // store token in cookie for server side rendered pages
      .setCookie('refreshToken', refreshToken, internals.refreshTokenCookieOptions) // store refresh token in cookie as well
      .setCookie('loggedIn', true, internals.loggedInCookieOptions) // clear stored token
      .header('Server-Authorization', token) // send token in auth header for ajax requests
      .send(internals.loginResponse)
  } catch (error) {
    if (Errors.AUTH_INVALID_CREDENTIALS.match(error)) {
      req.log.debug({ username }, 'login failure')
    }
    return error
  }
}

/**
 * Logout a user
 * @param {Request} request the request object
 * @param {Reply} rep the request object
 * @returns {Response} the response object
 */
exports.logout = function(req, rep) {
  const stateless = req.headers['x-access-type'] !== 'web'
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
 * Obtain access token from a refresh token
 * @param {Request} req the request object
 * @param {Reply} rep the request object
 * @returns {Response} the response object containing the jwt token
 */
exports.refresh = async (req, rep) => {
  req.log.info('refresh token grant')
  const stateless = req.headers['x-access-type'] !== 'web'
  let refreshToken
  if (req.body && req.body.refreshToken) {
    refreshToken = req.body.refreshToken
  } else if (req.headers && req.headers['x-refresh-token']) {
    refreshToken = req.headers['x-refresh-token']
  } else if (req.cookies && req.cookies.refreshToken) {
    refreshToken = req.cookies.refreshToken
  }
  if (!refreshToken) throw Errors.AUTH_INVALID_TOKEN('refresh token missing')
  try {
    const ttl = stateless ? authConfig.renewIn : authConfig.expiresIn
    const { token, identity } = await authService.renewToken(refreshToken, ttl)
    if (stateless) {
      // api uses stateless auth (no cookies) and hence does not require csrf protection
      return rep
        .header('Server-Authorization', token)
        .send({ token, refreshToken, maxAge: ttl, email: identity.email, userId: identity.userId })
    }

    return rep
      .setCookie('token', token, internals.tokenCookieOptions) // store token in cookie for server side rendered pages
      .setCookie('loggedIn', true, internals.loggedInCookieOptions) // clear stored token
      .header('Server-Authorization', token) // send token in auth header for ajax requests
      .send(internals.tokenRenewResponse)
  } catch (error) {
    req.log.debug('token refresh failure')
    return error
  }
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
