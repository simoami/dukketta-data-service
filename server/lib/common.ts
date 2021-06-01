import cryptoRandomString from 'crypto-random-string'
import Joi from 'joi'
import slugify from 'slugify'
import Hashids from 'hashids/cjs'
import anonymize from 'ip-anonymize'
import { isMatch } from 'matcher'
import config from 'config'
import crypto from 'crypto'
import { FastifyRequest } from 'fastify'
import generate from 'project-name-generator'
import { Errors } from '@lib/errors'
import { Membership } from '@models/Membership'
import { Organization } from '@models/Organization'
import { IMembershipService } from '@services/IMembershipService'
import { ApiKeyResponse } from './jwt'
import { Token } from './enums'

const hashIds = new Hashids(
  config.get<string>('hashIds'),
  6,
  'abcdefghijklmnopqrstuvwxyz1234567890',
)

export const getTenantFromRequest = (req: FastifyRequest): Organization => {
  return req.tenant
}

// TODO this is actually fetching a tenant specific membership data.
// doesn't work for global/unauth app routes. rename for clarity
export const getMembershipFromRequest = async (
  req: FastifyRequest,
  service: IMembershipService,
): Promise<Membership> => {
  const id = req.accessToken && req.accessToken.id
  const tenant = getTenantFromRequest(req)
  if (!id || !tenant) return null
  const membership = await service.getMembershipForUserOrganization(id, tenant.id)
  return membership
}

export const getIdentityFromRequest = (req: FastifyRequest): number => {
  const { accessToken } = req
  if (!accessToken) return undefined
  return accessToken.id
}

export const getTokenOrKey = (req: FastifyRequest): number | ApiKeyResponse => {
  const { accessToken } = req
  if (!accessToken) return undefined
  if ('sub' in accessToken && accessToken.sub == Token.API_KEY) {
    return accessToken as ApiKeyResponse
  }
  return accessToken.id
}

export function copy(obj: object, include = [], exclude = []) {
  return Object.keys(obj || {}).reduce((target, k) => {
    if (exclude.length) {
      if (exclude.indexOf(k) < 0) {
        target[k] = obj[k]
      }
    } else if (include.indexOf(k) > -1) {
      target[k] = obj[k]
    }
    return target
  }, {})
}

/**
 * validate a request parameter
 * @param {*} schemaMap the validation schema object
 * @param {*} data The data to validate
 *
 *    joiValidate(
 *      { id: Joi.string().required() },
 *      { id }
 *    );
 */
export const joiValidate = <T>(schemaMap: Joi.SchemaMap, data: T): boolean => {
  const schema = Joi.object().keys(schemaMap)
  const result = schema.validate<T>(data)
  if (result.error) {
    const message = Array.isArray(result.error.details)
      ? result.error.details.map(d => d.message).join('. ')
      : result.error.message
    throw Errors.VALIDATION_ERROR(message)
  }
  return true
}

export const createSlug = (name: string): string =>
  `${slugify(name, {
    lower: true,
  }).replace(/'|"/g, '')}-${cryptoRandomString({ length: 5 })}`

/**
 * Pick specific props from an object of a given type.
 * Example:
 *    pick(this.props, 'excludeProp1', 'excludeProp2')
 */
export function pick<T extends Record<string, any>, K extends keyof T>(
  obj: T,
  ...keysToPick: K[]
): Pick<T, K> {
  if (!obj) return obj
  return Object.keys(obj).reduce((acc, key) => {
    if (keysToPick.includes(key as K)) {
      acc[key] = obj[key]
    }
    return acc
  }, {} as Pick<T, K>)
}

/**
 * Omit specific props from an object of a given type.
 * Example:
 *    omit<SomeType>(data, 'excludeProp1', 'excludeProp2')
 */
export function omit<T extends Record<string, any>, K extends keyof T>(
  obj: T,
  ...keysToOmit: K[]
): Omit<T, K> {
  return Object.keys(obj).reduce((acc, key) => {
    if (!keysToOmit.includes(key as K)) {
      acc[key] = obj[key]
    }
    return acc
  }, {} as Omit<T, K>)
}

/**
 * Encode a plain string id to a hashid
 * @param id The plain id to encode
 */
export const generateHashId = (id: number) =>
  id && !isNaN(id) ? `${config.get<string>('hashIdPrefix')}${hashIds.encode(id)}` : ''

/**
 * Decode a hashid back to a plain string id
 * @param {number | string} id the hash id to decode
 * @returns {string} The decoded id
 */
export const hashIdToId = (id: number | string): string => {
  if (!id) return ''
  if (typeof id === 'number') return id.toString()
  const hashIdPrefix = config.get<string>('hashIdPrefix')
  if (!hashIdPrefix || id.startsWith(hashIdPrefix)) {
    const numberId = parseInt(hashIds.decode(id.replace(hashIdPrefix, '')).join(''))
    if (isNaN(numberId)) {
      const newId = parseInt(id)
      if (isNaN(newId)) {
        return id
      } else {
        return newId.toString()
      }
    } else {
      return numberId.toString()
    }
  }
  return id
}

/**
 * Filter object by removing keys with falsy values
 * @param value Object to filter
 */
export const removeFalsyValues = (obj: any) => {
  if (obj && typeof obj === 'object') {
    const newObj = {}
    Object.keys(obj).forEach(prop => {
      if (obj[prop]) {
        newObj[prop] = obj[prop]
      }
    })
    return newObj
  }
  return obj
}

/**
 * Check if a domain hostname matches one of the domain patterns in the list
 * @param commaList comma separated string list of domains to match against
 * @param value the hostname to look up
 */
export const includesDomainInCommaList = (commaList: string, value: string) => {
  const list = commaList.split(',').map(item => item.trim())
  let includes = false
  list.forEach(item => {
    if (item === value || isMatch(value, `*.${item}`)) includes = true
  })
  return includes
}

/**
 * Capitalize a string
 * @param s The string to capitalize
 */
export const capitalize = (s: string): string => {
  if (typeof s !== 'string') return ''
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/**
 * Capitalize a full name
 * @param s The string to capitalize
 */
export const capitalizeFullName = (s: string): string => {
  if (typeof s !== 'string') return ''
  return s
    .split(/\s+/)
    .map(s => capitalize(s))
    .join(' ')
}

/**
 * Creates an md5 hash out of the supplied string
 * @param s The string to hash
 */
export const md5 = (s: string): string =>
  crypto
    .createHash('md5')
    .update(s)
    .digest('hex')

/**
 * Convert camel case to underscore
 */
export function camelToUnderscore(key) {
  return key
    .replace(/([A-Z])/g, '_$1')
    .replace('-', '_')
    .toLowerCase()
}

/**
 * Anonymize an ip address
 * @param ipAddress the v4 or v6 IP address to anonymize
 */
export function anonymizeIpAddress(ip: string): string {
  return anonymize(ip) || ip
}

export function isApiKeyResponse(token) {
  if (typeof token !== 'object') return false
  return (token as ApiKeyResponse).sub == Token.API_KEY
}

export function generateName() {
  const name = generate({ words: 2, alliterative: true }).spaced
  return capitalizeFullName(name)
}

export function mapAsync<T, U>(
  array: T[],
  callbackfn: (value: T, index: number, array: T[]) => Promise<U>,
): Promise<U[]> {
  return Promise.all(array.map(callbackfn))
}

export async function filterAsync<T>(
  array: T[],
  callbackfn: (value: T, index: number, array: T[]) => Promise<boolean>,
): Promise<T[]> {
  const filterMap = await mapAsync(array, callbackfn)
  return array.filter((_value, index) => filterMap[index])
}
