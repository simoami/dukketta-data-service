/**
 * API Account Controller
 * @module
 */

import AccountService from 'services/AccountService'
import { requireAuth } from 'services/AuthService'

const accountService = new AccountService()

/**
 * Lists accounts
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of accounts
 */
exports.list = async (req, rep) => {
  // requireAuth(req.accessToken)

  const token = req.accessToken
  if (!token) {
    return rep.unauthorized()
  }
  const accounts = await accountService.getAccountsByUser(token.id)
  return {
    accounts: accounts.map(a => ({
      id: a.id,
      name: a.name,
      subdomain: a.subdomain,
      baseUrl: a.baseUrl,
      logoUrl: a.logoUrl,
      maxProjects: a.maxProjects,
      maxUsers: a.maxUsers,
      maxForecastYears: a.maxForecastYears,
      features: a.features
    }))
  }
}
