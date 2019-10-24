/**
 * Authentication utils
 */

const Util = require('util')
import JWT from 'jsonwebtoken'
import Bcrypt from 'bcrypt'
import config from 'config'
const authConfig = config.get('services.auth')
// const UserService = require('modules/authorization/services/user')
// const NSError = require('errors/nserror')

const internals = {}

internals.validate = async (decoded, request) => {
  try {
    const user = await UserService.findById(decoded.id)

    internals.validateTokenVersion(decoded)

    const credentials = {
      id: user.id,
      username: user.username,
      email: user.email,
      scope: user.roles.map(role => role.name)
    }

    if (credentials.scope.indexOf('admin') !== -1) {
      credentials.admin = true
    }

    request.log.debug({ credentials }, 'jwt valid')
    return { isValid: true, credentials }
  } catch (err) {
    request.log.debug({ decoded, err }, 'jwt invalid')
    return { isValid: false }
  }
}

/**
 * Validates if the provided JWT has the current token version
 * @param {object} decodedToken the decoded JWT as an object
 */

internals.validateTokenVersion = decodedToken => {
  if (decodedToken.version !== authConfig.version) {
    const err = new Error(
      `invalid token version. Was ${decodedToken.version}, expected ${authConfig.version}`
    )
    err.statusCode = 401
    throw err
  }
}

/**
 * Plugin registration function
 * @async
 * @param {Hapi.Server} server the hapi server
 */
const register = async server => {
  if (!authConfig.secret || authConfig.secret.length === 0) {
    throw new Error('AUTH_SECRET environment variable is empty')
  }

  // register the hapi-auth-jwt2 authentication plugin
  await server.register(AuthJWT)

  // base64 encoded
  const secret = Buffer.from(authConfig.secret, 'base64')

  server.auth.strategy('jwt', 'jwt', {
    key: secret,
    validate: internals.validate,
    verifyOptions: { algorithms: ['HS256'], audience: exports.token.AUTH_TOKEN }
  })

  // define the default auth strategy for every route
  // routes that don't require authentication should explicitly have their auth property set to false
  server.auth.default('jwt')

  server
    .logger()
    .child({ plugin: exports.plugin.name })
    .debug('started')
}

exports.token = {
  AUTH_TOKEN: 'dukketta:auth',
  REFRESH_TOKEN: 'dukketta:refresh-token',
  SIGNUP: 'dukketta:signup',
  VERIFY: 'dukketta:verify',
  PASSWORD_RESET: 'dukketta:password-reset',
  REGEX: /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_.+/=]*$/
}

/**
 * Hashes a password
 * @async
 * @param {string} password the password to hash
 * @returns {string} the password hash
 */
exports.crypt = async password => {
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
exports.compare = async (password, hash) => {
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
exports.getId = token => {
  return JWT.decode(token).id
}

/**
 * Gets a signed jwt token
 * @param {object} payload the token payload
 * @param {boolean|number|string} expiresIn expressed in seconds or a string describing a time span or false if token never expires
 * @param {string} tokenType the type of token to sign
 * @returns {Promise<string>} the token
 */
exports.getToken = (payload, expiresIn = 3600, tokenType = exports.token.AUTH_TOKEN) => {
  const secret = Buffer.from(authConfig.secret, 'base64')
  const sign = Util.promisify(JWT.sign)

  payload.version = payload.version || authConfig.version

  if (tokenType === exports.token.AUTH && !payload.loggedInAt) {
    payload.iat = Math.floor(Date.now() / 1000) // same as jwt implementation
    payload.loggedInAt = payload.iat
  }

  let options = { audience: [tokenType] }
  if (expiresIn) {
    options.expiresIn = expiresIn
  }

  return sign(payload, secret, options)
}

/**
 * Verifies and decodes a jwt token
 * @param {string} token the jwt token
 * @param {type} token the jwt token type
 */
exports.decodeToken = (token, type = exports.token.AUTH_TOKEN) => {
  const decode = Util.promisify(JWT.verify)
  const secret = Buffer.from(authConfig.secret, 'base64')

  return decode(token, secret, {
    audience: [type]
  })
}

/**
 * Generates a signed JWT based on information present in another.
 * @param {string} token the JWT to be renewed
 * @returns {Promise<string>} the renewed JWT
 */

// exports.renewToken = async token => {
//   const { id, loggedInAt } = JWT.decode(token)
//   const expiresIn = authConfig.maxAge || 3600

//   // iat value is in seconds according to the JWT RFC
//   // due to that, loggedInAt is a value in seconds as well
//   const nonRenewableAt = (authConfig.maxTokenRenew || 60 * 60) + loggedInAt
//   let now = Math.floor(Date.now() / 1000)

//   if (now > nonRenewableAt) {
//     throw NSError.AUTH_INVALID_TOKEN('non renewable token')
//   }

//   return await exports.getToken({ id }, expiresIn)
// }

// exports.plugin = {
//   name: 'auth',
//   // pkg: Package,
//   register
// }
