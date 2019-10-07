// implementation of the operations in the openapi specification
import Account from 'models/Account'
import PersistentService from './PersistentService'
import { getMembershipFromRequest } from 'lib/common'

export default class AccountService extends PersistentService {
  static model = Account

  getAccountsByUser = async userId => {
    const accounts = await this.model
      .query()
      .omit(['apiKey'])
      .joinRelation('[memberships]')
      // .where('memberships.accountId', '=', 'accounts.id')
      .where('accounts.active', true)
      .where('memberships.userId', '=', userId)
    return accounts
  }
  getAccounts = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const accounts = await this.findAll(req.query)
      .include(req.query.include, '[flows]')
      .where('accounts.userId', '=', userId)
    return { accounts }
  }

  getAccountById = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const { include } = req.query
    const account = await this.findById(id).include(include, '[flows]')

    if (!account) return rep.notFound('Account not found')
    if (account.userId !== userId) return rep.forbidden()
    return { account }
  }

  createAccount = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const body = {
      ...req.body,
      projectId: entity.projectId,
      userId, // force add the userId to prevent manipulation of target users
      createdBy: userId
    }
    delete body.createdAt
    delete body.updatedAt
    delete body.updatedBy

    const account = await this.create(body)
    return { account }
  }

  updateAccountById = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const { include } = req.query
    const body = {
      ...req.body,
      updatedBy: userId
    }
    delete body.id
    delete body.userId
    delete body.projectId
    delete body.entityId
    delete body.createdAt
    delete body.updatedAt
    delete body.createdBy

    let account = await this.findById(id)
    if (!account) return rep.notFound('Account not found')
    if (account.userId !== userId) return rep.forbidden()

    await this.patch(account, body)
    account = await account.$query().include(include, '[flows]')
    return { account }
  }

  deleteAccountById = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const account = await this.findById(id)
    if (!account) return rep.notFound('Account not found')
    if (account.userId !== userId) return rep.forbidden()
    await this.remove(id)
    // rep.status(204).send()
    return {}
  }
}
