import MembershipService from '../services/MembershipService'

const membershipService = new MembershipService()

// TODO this is actually fetching a tenant specific membership data.
// doesn't work for global app routes. rename for clarity
export const getMembershipFromRequest = async req => {
  const id = req.accessToken && req.accessToken.id
  const tenant = getTenantFromRequest(req)
  if (!id || !tenant) return null
  const membership = await membershipService.getProfile(id, tenant.id)
  return membership
}

export const getTenantFromRequest = req => {
  return req.tenant
}

export const getIdentityFromRequest = req => {
  return req.accessToken && req.accessToken.id
}

export function copy(obj, include = [], exclude = []) {
  return Object.keys(obj || {}).reduce((target, k) => {
    if (exclude.length) {
      if (exclude.indexOf(k) < 0) target[k] = obj[k]
    } else if (include.indexOf(k) > -1) target[k] = obj[k]
    return target
  }, {})
}
