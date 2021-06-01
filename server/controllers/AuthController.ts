/**
 * API Auth controller
 * @module
 */

import Joi from 'joi'
import config from 'config'
import { joiValidate } from '@lib/common'
import { Errors } from '@lib/errors'
import { Token } from '@lib/enums'
import { IAuthService } from '@services/IAuthService'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'
import { IConfigAuthService } from '../typings/config'

const authConfig = config.get<IConfigAuthService>('services.auth')
const authService = container.get<IAuthService>(TYPES.AuthService)

const tokenCookieOptions = {
  domain: authConfig.domain,
  path: '/',
  maxAge: 1 * 24 * 60 * 60, // expires in one day
  secure: true, // warm & fuzzy feelings
  httpOnly: true, // prevent javascript from messing with it
  sameSite: true, // don't allow violations of RFC 6265
}
const refreshTokenCookieOptions = {
  domain: authConfig.domain,
  path: '/api/v1/auth/refresh',
  maxAge: 7 * 24 * 60 * 60, // expires in seven days
  secure: true, // warm & fuzzy feelings
  httpOnly: true, // prevent javascript from messing with it
  sameSite: true, // don't allow violations of RFC 6265
}
const loggedInCookieOptions = {
  ...tokenCookieOptions,
  httpOnly: false,
}

const tokenRenewResponse = {
  success: true,
  message: 'token refreshed',
}

const logoutResponse = {
  success: true,
  message: 'logged out',
}

const resetResponse = {
  success: true,
  message: 'password reset',
}

// const updatePassword = {
//   success: true,
//   message: 'password update'
// }

/**
 * Register new user
 * @param {Request} req the request object
 * @param {Reply} rep the request object
 * @returns {Response} the response object containing confirmation of the registration
 */
export const register = async (req: FastifyRequest) => {
  const user = req.body
  const email = req.body.email
  joiValidate(
    {
      email: Joi.string()
        .email()
        .required(),
      name: Joi.string().required(),
      username: Joi.string(),
      password: Joi.string().min(4),
      avatar: Joi.string()
        .allow('')
        .allow(null),
    },
    user,
  )
  delete user.email
  return await authService.register(user, email, req.locals)
}

/**
 * Login a user
 * @async
 * @param {Request} request the request object
 * @param {Reply} rep the request object
 * @returns {Response} the response object containing the jwt token
 */
export const login = async (req: FastifyRequest, rep: FastifyReply) => {
  const { email, password } = req.body

  joiValidate(
    {
      email: Joi.string(),
      password: Joi.string()
        .min(4)
        .required(),
    },
    { email, password },
  )

  // const stateless = req.headers['x-access-type'] !== 'web'
  try {
    const loginResponse = await authService.authenticate(email, password, req.locals)
    const { token, refresh, twoFactorToken } = loginResponse
    // if (stateless) {
    //   // api uses stateless auth (no cookies) and hence does not require csrf protection
    //   return rep.header('Server-Authorization', token).send({
    //     token,
    //     refreshToken,
    //     maxAge: ttl,
    //     email: user.email,
    //     userId: user.id,
    //   })
    // }
    if (twoFactorToken) {
      // no response cookies when using 2fa
      return loginResponse
    }

    return (
      rep
        .setCookie('token', token, tokenCookieOptions) // store token in cookie for server side rendered pages
        .setCookie('refreshToken', refresh, refreshTokenCookieOptions) // store refresh token in cookie as well
        .setCookie('loggedIn', 'true', loggedInCookieOptions) // clear stored token
        // .header('Server-Authorization', token) // send token in auth header for ajax requests
        .send(loginResponse)
    )
  } catch (error) {
    if (Errors.AUTH_INVALID_CREDENTIALS.match(error)) {
      req.log.debug('login failure', { error, email })
    }
    return error
  }
}

/**
 * Login a user
 * @async
 * @param {Request} request the request object
 * @param {Reply} rep the request object
 * @returns {Response} the response object containing the jwt token
 */
export const login2FA = async (req: FastifyRequest, rep: FastifyReply) => {
  const { code, token: mfaToken } = req.body

  joiValidate(
    {
      code: Joi.string()
        .required()
        .min(5),
      token: Joi.string().required(),
    },
    { code, token: mfaToken },
  )

  try {
    const loginResponse = await authService.login2FA(code, mfaToken)
    const { token, refresh } = loginResponse
    // if (stateless) {
    //   // api uses stateless auth (no cookies) and hence does not require csrf protection
    //   return rep.header('Server-Authorization', token).send({
    //     token,
    //     refreshToken,
    //     maxAge: ttl,
    //     email: user.email,
    //     userId: user.id,
    //   })
    // }

    return (
      rep
        .setCookie('token', token, tokenCookieOptions) // store token in cookie for server side rendered pages
        .setCookie('refreshToken', refresh, refreshTokenCookieOptions) // store refresh token in cookie as well
        .setCookie('loggedIn', 'true', loggedInCookieOptions) // clear stored token
        // .header('Server-Authorization', token) // send token in auth header for ajax requests
        .send(loginResponse)
    )
  } catch (error) {
    if (Errors.AUTH_INVALID_CREDENTIALS.match(error)) {
      req.log.debug('login failure', error)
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
export const logout = (req: FastifyRequest, rep: FastifyReply) => {
  const stateless = req.headers['x-access-type'] !== 'web'
  if (stateless) {
    return logoutResponse
  }
  const newTokenCookieOptions = { ...tokenCookieOptions, maxAge: 0 }
  const newRefreshTokenCookieOptions = { ...refreshTokenCookieOptions, maxAge: 0 }
  const newLoggedInCookieOptions = { ...loggedInCookieOptions, maxAge: 0 }
  return rep
    .setCookie('token', '', newTokenCookieOptions) // clear stored token
    .setCookie('refreshToken', '', newRefreshTokenCookieOptions) // clear stored refresh token
    .setCookie('loggedIn', '', newLoggedInCookieOptions) // clear stored token
    .send(logoutResponse)
}

/**
 * Obtain access token from a refresh token
 * @param {Request} req the request object
 * @param {Reply} rep the request object
 * @returns {Response} the response object containing the jwt token
 */
export const refresh = async (req: FastifyRequest, rep: FastifyReply) => {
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
  if (!refreshToken) {
    throw Errors.AUTH_INVALID_TOKEN('refresh token missing')
  }
  try {
    const ttl = stateless ? authConfig.renewIn : authConfig.expiresIn
    const { token, userId } = await authService.renewToken(refreshToken, ttl)
    if (stateless) {
      // api uses stateless auth (no cookies) and hence does not require csrf protection
      return rep
        .header('Server-Authorization', token)
        .send({ token, refreshToken, maxAge: ttl, userId })
    }

    return rep
      .setCookie('token', token, tokenCookieOptions) // store token in cookie for server side rendered pages
      .setCookie('loggedIn', 'true', loggedInCookieOptions) // clear stored token
      .header('Server-Authorization', token) // send token in auth header for ajax requests
      .send(tokenRenewResponse)
  } catch (error) {
    req.log.debug('token refresh failure')
    return error
  }
}

/**
 * Sends email with password reset link
 * @param {Request} request the request object
 * @param {Reply} reply the response toolkit
 * @returns {Response} the response object
 */
export const resetPasswordRequest = async (req: FastifyRequest) => {
  const { email } = req.body

  joiValidate(
    {
      email: Joi.string()
        .email()
        .required(),
    },
    { email },
  )

  await authService.sendPasswordReset(email)
  req.log.info({ email }, 'password reset')
  return resetResponse
}

/**
 * Sets the new user password using the recovery token sent via email link
 * @param {Request} req the request object
 * @param {Reply} rep the request object
 * @returns {Response} the response object
 */
export const resetPasswordRecover = async (req: FastifyRequest) => {
  const { authorization } = req.headers
  const headerToken = authorization ? authorization.replace('Bearer ', '') : null
  const { token = headerToken, password } = req.body
  joiValidate(
    {
      token: Joi.string().required(),
      password: Joi.string()
        .min(4)
        .required(),
    },
    { token, password },
  )
  try {
    await authService.updatePassword(password, token, Token.RESET_PASSWORD)
    return { success: true, message: 'auth-recover-success' }
  } catch (error) {
    req.log.debug({ message: error.message }, 'password update failure')
    throw error
  }
}

export const verifyToken = async (req: FastifyRequest) => {
  const token = req.body.token || req.params.token
  const subject = req.body.subject as Token
  joiValidate(
    {
      token: Joi.string().required(),
      subject: Joi.string().required(),
    },
    { token, subject },
  )
  const data = await authService.verifyToken(token, subject)
  return { success: true, data }
}

/**
 * Validate a user email via token a token
 * @param {Request} req the request object
 * @param {Reply} rep the request object
 * @returns {Response} the response object containing confirmation of the registration
 */
export const verifyEmail = async (req: FastifyRequest) => {
  const token = req.body.token || req.params.token
  joiValidate({ token: Joi.string().required() }, { token })
  await authService.verifyEmail(token, req.log)
  return { success: true, message: 'auth-verify-email-success' }
}

/**
 * Validate a user email via token a token
 * @param {Request} req the request object
 * @param {Reply} rep the request object
 * @returns {Response} the response object containing confirmation of the registration
 */
export const acceptInvite = async (req: FastifyRequest) => {
  const token = req.body.token || req.params.token
  joiValidate({ token: Joi.string().required() }, { token })
  await authService.acceptInvite(token, req.log)
  return { success: true, message: 'auth-accept-invite-success' }
}

/**
 * Approve a new user location
 * @param {Request} req the request object
 * @param {Reply} rep the request object
 * @returns {Response} the response object containing confirmation of the registration
 */
export const approveLocation = async (req: FastifyRequest) => {
  const token = req.body.token || req.params.token
  joiValidate({ token: Joi.string().required() }, { token })
  await authService.approveLocation(token, req.locals, req.log)
  return { success: true, message: 'auth-approve-location-success' }
}
