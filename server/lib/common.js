import MembershipService from '../services/MembershipService'

const membershipService = new MembershipService()

export const getIdentityFromRequest = async req => {
  const id = req.accessToken && req.accessToken.id
  const tenant = getTenantFromRequest(req)
  if (!id || !tenant) return null
  const member = await membershipService.getProfile(id, tenant.id)
  return member
}

export const getTenantFromRequest = req => {
  return req.tenant
}
