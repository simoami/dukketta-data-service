/**
 * Authentication utils
 */

import Bcrypt from 'bcrypt'
import cryptoRandomString from 'crypto-random-string'
import ipRangeCheck from 'ip-range-check'
import { decode, Secret, sign, SignOptions, verify } from 'jsonwebtoken'
import Util from 'util'
import config from 'config'
import moment from 'moment'
import { User } from '@models/User'
import { ApiKey } from '@models/ApiKey'
import { IRequestLocals } from '@plugins/locals'
import { KeyValue } from '@typings/globals'
import { IConfigAuthService } from '../typings/config'
import { Token } from './enums'
import { removeFalsyValues, includesDomainInCommaList } from './common'
import { Errors } from './errors'

export interface TokenResponse {
  id: number
  ipAddress?: string
  version?: number
}
export interface ApiKeyResponse {
  id: number
  organizationId: number
  scopes: string
  jti: string
  sub: Token
  exp: number
  ipRestrictions?: string
  referrerRestrictions?: string
  version?: number
}

export interface UserPayload extends User {
  email?: string
}

// export interface TokenResponse {
//   id: number
//   iat?: number
//   exp?: number
//   aud?: string[]
//   loggedInAt?: any
//   version?: number
//   ipAddress?: string
// }
type SignAsync = (
  payload: string | number | object | Buffer,
  secretOrPrivateKey: Secret,
  options?: SignOptions,
) => Promise<string>

const signAsync: SignAsync = Util.promisify(sign)

const authConfig = config.get<IConfigAuthService>('services.auth')

// const validate = async (decoded, request) => {
//   try {
//     const user = await UserService.findById(decoded.id)

//     validateTokenVersion(decoded)

//     const credentials = {
//       id: user.id,
//       username: user.username,
//       email: user.email,
//       scope: user.roles.map(role => role.name)
//     }

//     if (credentials.scope.indexOf('admin') !== -1) {
//       credentials.admin = true
//     }

//     request.log.debug({ credentials }, 'jwt valid')
//     return { isValid: true, credentials }
//   } catch (err) {
//     request.log.debug({ decoded, err }, 'jwt invalid')
//     return { isValid: false }
//   }
// }

// /**
//  * Validates if the provided JWT has the current token version
//  * @param {object} decodedToken the decoded JWT as an object
//  */

// const validateTokenVersion = decodedToken => {
//   if (decodedToken.version !== authConfig.version) {
//     const err = new Error(
//       `invalid token version. Was ${decodedToken.version}, expected ${authConfig.version}`
//     )
//     err.statusCode = 401
//     throw err
//   }
// }

export const REGEX = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_.+/=]*$/

/**
 * Hashes a password
 * @async
 * @param {string} password the password to hash
 * @returns {string} the password hash
 */
export const hashPassword = async password => {
  try {
    return await Bcrypt.hash(password, 10)
  } catch (err) {
    throw new Error('Encryption error')
  }
}

/**
 * Checks a password against a password hash
 * @async
 * @param {string} password the password to check
 * @param {string} hash the hash to be checked to
 * @returns {boolean} the check result
 */
export const comparePassword = async (password, hash) => {
  try {
    return await Bcrypt.compare(password, hash)
  } catch (err) {
    throw new Error('Encryption error')
  }
}

/**
 * Gets the id from a jwt token
 * @param {string} token the jwt token
 * @returns {number} the token id
 */
export const getId = token => {
  return (decode(token) as any).id
}

/**
 * Gets a signed jwt token
 * @param {object} payload the token payload
 * @param {boolean|number|string} expiresIn expressed in seconds or a string describing a time span or false if token never expires
 * @param {string} tokenType the type of token to sign
 * @returns {Promise<string>} the token
 */
export const generateToken = (
  payload: Record<string, any>,
  expiresIn: string | number,
  subject = Token.AUTH_TOKEN,
) => {
  const secret = Buffer.from(authConfig.secret, 'base64')
  payload.version = payload.version || authConfig.version
  // if (subject === Token.AUTH_TOKEN && !payload.loggedInAt) {
  //   payload.iat = Math.floor(Date.now() / 1000) // same as jwt implementation
  //   // payload.loggedInAt = payload.iat
  // }
  const options: { [key: string]: any } = {
    expiresIn,
    subject,
    issuer: authConfig.jwtIssuer,
    jwtid: cryptoRandomString({ length: 12 }),
  }
  return signAsync(payload, secret, options)
}

/**
 * Verifies and decodes a jwt token
 * @param {string} token the jwt token
 * @param {string} subject the jwt token type
 */
export const decodeToken = <T>(token, subject = Token.AUTH_TOKEN): T => {
  const secret = Buffer.from(authConfig.secret, 'base64')
  return (verify(token, secret, { subject }) as any) as T
}

// /**
//  * Generates a signed JWT based on information present in another.
//  * @param {string} token the JWT to be renewed
//  * @returns {Promise<string>} the renewed JWT
//  */

// export const renewToken = async token => {
//   const { id, loggedInAt } = JWT.decode(token)
//   const expiresIn = authConfig.maxAge || 3600

//   // iat value is in seconds according to the JWT RFC
//   // due to that, loggedInAt is a value in seconds as well
//   const nonRenewableAt = (authConfig.maxTokenRenew || 60 * 60) + loggedInAt
//   let now = Math.floor(Date.now() / 1000)

//   if (now > nonRenewableAt) {
//     throw Errors.AUTH_INVALID_TOKEN('non renewable token')
//   }

//   return await getToken({ id }, expiresIn)
// }

// Application specific token generators

/**
 * Generate a new email verification token
 */
export const emailVerificationToken = (id: number) =>
  generateToken({ id }, authConfig.emailVerificationExpiry, Token.EMAIL_VERIFY)

/**
 * Generate a password reset token
 */
export const passwordResetToken = (id: number) =>
  generateToken({ id }, authConfig.passwordResetExpiry, Token.RESET_PASSWORD)

/**
 * Generate a password token for new users
 */
export const newPasswordToken = (id: number) =>
  generateToken({ id }, authConfig.newPasswordExpiry, Token.RESET_PASSWORD)

/**
 * Generate a new login JWT
 */
export const loginToken = (user: Partial<UserPayload>) =>
  generateToken(user, authConfig.expiresIn, Token.AUTH_TOKEN)

/**
 * Generate a new 2FA JWT
 */
export const twoFactorToken = (user: User) =>
  generateToken({ id: user.id }, authConfig.expiresIn, Token.TWO_FACTOR)

/**
 * Generate a password reset token
 */
export const acceptInviteToken = (id: number | string) =>
  generateToken({ id }, authConfig.acceptInviteExpiry, Token.MEMBER_ACTIVATION)

/**
 * Generate a download token
 */
export const downloadToken = (obj: KeyValue) =>
  generateToken(obj, authConfig.downloadExpiry, Token.DOWNLOAD)

/**
 * Generate an API key JWT
 */
export const apiKeyToken = (apiKey: Partial<ApiKey>) => {
  const createApiKey = removeFalsyValues(apiKey)
  delete createApiKey.createdAt
  delete createApiKey.jwtApiKey
  delete createApiKey.updatedAt
  delete createApiKey.name
  delete createApiKey.description
  delete createApiKey.expiresAt
  delete createApiKey.active
  return generateToken(
    createApiKey,
    (apiKey.expiresAt ? moment(apiKey.expiresAt).valueOf() : authConfig.apiKeyMaxExpiry) -
      moment().valueOf(),
    Token.API_KEY,
  )
}
// /**
//  * Generate an access token
//  */
// export const accessToken = (accessToken: AccessToken) => {
//   const createAccessToken = removeFalsyValues(accessToken)
//   delete createAccessToken.createdAt
//   delete createAccessToken.jwtAccessToken
//   delete createAccessToken.updatedAt
//   delete createAccessToken.name
//   delete createAccessToken.description
//   delete createAccessToken.expiresAt
//   return generateToken(
//     createAccessToken,
//     (accessToken.expiresAt ? new Date(accessToken.expiresAt).getTime() : authConfig.apiKeyMaxExpiry) - new Date().getTime(),
//     Token.ACCESS_TOKEN,
//   )
// }

/**
 * Generate a new approve location JWT
 */
export const approveLocationToken = (id: number, ipAddress: string) =>
  generateToken({ id, ipAddress }, authConfig.approvedLocationExpiry, Token.APPROVE_LOCATION)

/**
 * Generate a new refresh JWT
 */
export const refreshToken = (id: number) =>
  generateToken({ id }, authConfig.maxTokenRenew, Token.REFRESH_TOKEN)

export const checkReferrerRestrictions = (apiKey: ApiKeyResponse, domain: string) => {
  if (!apiKey.referrerRestrictions || !domain) return
  if (!includesDomainInCommaList(apiKey.referrerRestrictions, domain))
    throw Errors.REFERRER_CHECK_FAIL()
}

export const checkIpRestrictions = (apiKey: ApiKeyResponse, locals: IRequestLocals) => {
  if (!apiKey.ipRestrictions) return
  if (
    !ipRangeCheck(
      locals.ipAddress,
      apiKey.ipRestrictions.split(',').map(range => range.trim()),
    )
  )
    throw Errors.IP_RANGE_CHECK_FAIL()
}
