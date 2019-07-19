// implementation of the operations in the openapi specification
import config from 'config'

import Membership from 'models/Membership'
import PersistentService from './PersistentService'

const authConfig = config.get('services.auth')

export default class MembershipService extends PersistentService {
  static model = Membership

  // findByAccount = async accountId => {
  //   const member = await this.findById({ accountId })
  //   return member
  // }

  getProfile = async (id, accountId) => {
    if (!id) return null
    const member = await this.findByCriteria([
      {
        name: 'memberships.userId',
        value: id
      },
      { name: 'memberships.accountId', value: accountId }
      // { name: 'accounts.enabled', value: true }
    ])
      .eager('[account,user,role.permissions]')
      .modifyEager('account', builder => builder.where('active', true))
      .modifyEager('user', builder => builder.where('active', true))
      .first()

    // const user = await userService.getProfile(token.id)
    return member
    // const profile = {
    //   ...member.user,
    //   membershipId: member.id,
    //   isOwner: member.role && member.role.slug === 'account_owner',
    //   currentAccount: member.account,
    //   permissions: member.role ? member.role.permissions.map(p => p.slug) : []
    // }
    // return profile
  }
}
