import Errors from './errors.json' // used to store mapping between error messages and http codes
import Boom from '@hapi/boom'

let pkg = {}

function boomFromStr(error) {
  return (message, data) => {
    if (!data && message != null && typeof message == 'object') {
      data = message
      message = null
    }
    return Boom.badImplementation(message || error, Object.assign({}, data))
  }
}

function boomFromObj(error) {
  return (message, data) => {
    if (!data && message != null && typeof message == 'object') {
      data = message
      message = null
    }
    return new Boom(message || error.message, {
      statusCode: error.statusCode,
      data: Object.assign({}, data)
    })
  }
}

function init() {
  for (let error in Errors) {
    let errorObj = Errors[error]
    let isString = typeof errorObj === 'string'

    // create new errors by invoking error property: throw NSError.RESOURCE_NOT_FOUND()
    pkg[error] = isString ? boomFromStr(errorObj) : boomFromObj(errorObj)

    // assert error types by invoking match method: NSError.AUTH.match(error)
    pkg[error].match = match => {
      if (match instanceof Error && match.message) {
        return isString ? errorObj === match.message : errorObj.message === match.message
      }
      return false
    }
  }
}

init()

/**
 * Creates a new boom error object
 * @param {any} error
 * @returns {Error} the bom decorated error object
 */
pkg.create = error => {
  let errorWrap = {}

  // do nothing if error is boom
  if (error.isBoom) {
    errorWrap = error
  }

  // catch lib errors (eg. knex) and attach error message for proper logging
  if (!error.isBoom && error instanceof Error) {
    errorWrap = Boom.boomify(error)
  }

  if (typeof error === 'string') {
    errorWrap = Boom.badImplementation(error)
  }

  // every other attempt at boom decorating failed
  if (!errorWrap.isBoom) {
    errorWrap = Boom.badImplementation('unknown error', error)
  }

  errorWrap.data = errorWrap.data || {}

  return errorWrap
}

export default pkg
