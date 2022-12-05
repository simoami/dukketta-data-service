import Boom from '@hapi/boom'
import { KeyValue } from '@typings/globals'
// import * as Errors from './errors' // used to store mapping between error messages and http codes

interface IError {
  message: string
  statusCode: number
}

const isObject = obj => obj != null && typeof obj === 'object'

const boomFromStr = (message: string, statusCode = 500): Boom =>
  boomFromObj({ message, statusCode })

function boomFromObj(error: { message: string; statusCode: number }): Boom {
  return (message, code?: string | KeyValue, data?: KeyValue) => {
    if (!data && isObject(message)) {
      // case of ('User not found', { })
      data = message as KeyValue
      message = null
    }
    if (!data && isObject(code)) {
      // case of ('User not found', { })
      data = code as KeyValue
      code = null
    }
    const options: KeyValue = {
      statusCode: error.statusCode,
      data: { ...data },
    }
    if (code) {
      options.error = code
      options.code = code
    }
    return new Boom(message || error.message, options)
  }
}

function wrapError(error: IError | string): Boom {
  const isString = typeof error === 'string'
  const wrappedError: Boom = isString
    ? boomFromStr(error as string)
    : boomFromObj(error as { message: string; statusCode: number })
  wrappedError.match = match => {
    if (match instanceof Error && match.message) {
      return isString ? error === match.message : (error as IError).message === match.message
    }
    return false
  }
  return wrappedError
}

export const Errors = {
  VALIDATION_ERROR: wrapError({
    message: 'invalid data',
    statusCode: 400,
  }),
  AUTH_INVALID_CREDENTIALS: wrapError({
    message: 'invalid user credentials',
    statusCode: 401,
  }),
  AUTH_INVALID_TOKEN: wrapError({
    message: 'invalid token',
    statusCode: 401,
  }),
  REFERRER_CHECK_FAIL: wrapError({
    message: 'referrer-check-fail',
    statusCode: 401,
  }),
  IP_RANGE_CHECK_FAIL: wrapError({
    message: 'ip-range-check-fail',
    statusCode: 401,
  }),
  FORBIDDEN: wrapError({
    message: 'operation not allowed',
    statusCode: 403,
  }),
  AUTH_ERROR: wrapError('authentication error'),
  AUTH_CRYPT_ERROR: wrapError('encryption error'),
  SUBSCRIPTION_NOT_FOUND: wrapError({
    message: 'subscription not found',
    statusCode: 404,
  }),
  INVOICE_NOT_FOUND: wrapError({
    message: 'invoice not found',
    statusCode: 404,
  }),
  RESOURCE_NOT_FOUND: wrapError({
    message: 'resource not found',
    statusCode: 404,
  }),
  RESOURCE_DUPLICATE: wrapError({
    message: 'resource already exists',
    statusCode: 409,
  }),
  RESOURCE_RELATION: wrapError({
    message: 'resource contains associated resources',
    statusCode: 409,
  }),
  RESOURCE_STATE: wrapError({
    message: 'resource is not in a valid state for this action',
    statusCode: 409,
  }),
  RESOURCE_FETCH: wrapError('error fetching resource'),
  RESOURCE_DELETE: wrapError('error deleting resource'),
  RESOURCE_INSERT: wrapError('error creating resource'),
  RESOURCE_UPDATE: wrapError('error updating resource'),
  MAILER_ERROR: wrapError('mailer error'),
  CONFIG_ERROR: wrapError('config validation error'),
  DISPOSABLE_EMAIL: wrapError({
    message: 'disposable emails not allowed',
    statusCode: 422,
  }),
  RESOURCE_LIMIT: wrapError({
    message: 'max number of resources reached',
    statusCode: 422,
  }),
  TOO_MANY_REQUESTS: wrapError({
    message: 'too many requests',
    statusCode: 429,
  }),
  INTERNAL_SERVER_ERROR: wrapError('internal server error'),
}
// let pkg: {}

// function init() {
//   for (const error in Errors) {
//     const errorObj = Errors[error]
//     const isString = typeof errorObj === 'string'

//     // create new errors by invoking error property: throw NSError.RESOURCE_NOT_FOUND()
//     pkg[error] = isString ? boomFromStr(errorObj) : boomFromObj(errorObj)

//     // assert error types by invoking match method: NSError.AUTH.match(error)
//     pkg[error].match = match => {
//       if (match instanceof Error && match.message) {
//         return isString ? errorObj === match.message : errorObj.message === match.message
//       }
//       return false
//     }
//   }
// }

// /**
//  * Creates a new boom error object
//  * @param {any} error
//  * @returns {Error} the bom decorated error object
//  */
// pkg.create = (error: boom) => {
//   let errorWrap: boom = {}

//   // do nothing if error is boom
//   if (error.isBoom) {
//     errorWrap = error
//   }

//   // catch lib errors (eg. knex) and attach error message for proper logging
//   if (!error.isBoom && error instanceof Error) {
//     errorWrap = boom.boomify(error)
//   }

//   if (typeof error === 'string') {
//     errorWrap = boom.badImplementation(error)
//   }

//   // every other attempt at boom decorating failed
//   if (!errorWrap.isBoom) {
//     errorWrap = boom.badImplementation('unknown error', error)
//   }

//   errorWrap.data = errorWrap.data || {}

//   return errorWrap
// }

// init()

// export default pkg
