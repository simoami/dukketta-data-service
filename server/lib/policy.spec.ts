import 'module-alias/register'
import 'reflect-metadata'
import { RolePolicy } from './policy'
import { MembershipRole, OrgScopes } from './enums'
import { User } from '../models/User'
import { Membership } from '../models/Membership'
import { Role } from '../models/Role'

let MEMBERSHIP_PK = 1

const AccountOwnerRole = {
  ...new Role(),
  id: 1,
  slug: MembershipRole.ACCOUNT_OWNER,
}
const AdminRole = {
  ...new Role(),
  id: 2,
  slug: MembershipRole.ADMIN,
}
const MemberRole = {
  ...new Role(),
  id: 3,
  slug: MembershipRole.MEMBER,
}

function getMembership({ id, role, organizationId = 1, ...props }): Membership {
  const membership = new Membership()
  const user = new User()

  Object.assign(user, {
    id,
    name: 'Simo Moujami',
    email: 'smoujami@dukketta.com',
    active: true,
  })
  Object.assign(membership, {
    id: MEMBERSHIP_PK++,
    accepted: true,
    userId: id,
    roleId: role.id,
    organizationId,
    user,
    role,
    ...props,
  })
  return membership
}

// const user = { id: 1, name: 'Simo', email: 'smoujami@dukketta.com', name: 'Simo Moujami' }

// function testPermissionWithUser(role, action, subject) {
//   const ability = getAbility(role)
//   return filter(ability, action, subject)
// }

// function getUser() {
//   const user = new User()
//   Object.assign(user, {
//     id: 1,
//     name: 'Simo Moujami',
//     email: 'smoujami@dukketta.com',
//     active: true,
//   })
//   return user
// }
// function getOwnerUser() {
//   const user = new User()
//   Object.assign(user, {
//     id: 1,
//     name: 'Simo Moujami',
//     email: 'smoujami@dukketta.com',
//     active: true,
//     role: { slug: 'account_owner' },
//   })
//   return user
// }

describe('RolePolicy', () => {
  const member = getMembership({ id: 1, role: MemberRole })
  const admin = getMembership({ id: 2, role: AdminRole })
  const owner = getMembership({ id: 3, role: AccountOwnerRole })
  const memberPolicy = new RolePolicy(member.userId, () => Promise.resolve(member))
  const adminPolicy = new RolePolicy(admin.userId, () => Promise.resolve(admin))
  const ownerPolicy = new RolePolicy(owner.userId, () => Promise.resolve(owner))
  describe('Subject: Membership', () => {
    it('any record', async () => {
      // MEMBER -> ANY
      await expect(memberPolicy.access(OrgScopes.CREATE_ORG_MEMBERSHIPS).granted).resolves.toBe(
        false,
      )
      await expect(memberPolicy.access(OrgScopes.READ_ORG_MEMBERSHIPS).granted).resolves.toBe(false)
      await expect(memberPolicy.access(OrgScopes.UPDATE_ORG_MEMBERSHIPS).granted).resolves.toBe(
        false,
      )
      await expect(
        memberPolicy.access(OrgScopes.DELETE_ORG_MEMBERSHIPS, admin).granted,
      ).resolves.toBe(false)
      await expect(
        memberPolicy.access(OrgScopes.DELETE_ORG_MEMBERSHIPS, member).granted,
      ).resolves.toBe(true)
      // ADMIN -> ANY
      await expect(adminPolicy.access(OrgScopes.CREATE_ORG_MEMBERSHIPS).granted).resolves.toBe(true)
      await expect(adminPolicy.access(OrgScopes.READ_ORG_MEMBERSHIPS).granted).resolves.toBe(true)
      await expect(adminPolicy.access(OrgScopes.UPDATE_ORG_MEMBERSHIPS).granted).resolves.toBe(true)
      await expect(
        adminPolicy.access(OrgScopes.DELETE_ORG_MEMBERSHIPS, member).granted,
      ).resolves.toBe(true)
      await expect(
        adminPolicy.access(OrgScopes.DELETE_ORG_MEMBERSHIPS, admin).granted,
      ).resolves.toBe(true)
      await expect(
        adminPolicy.access(OrgScopes.DELETE_ORG_MEMBERSHIPS, owner).granted,
      ).resolves.toBe(false)
      // ADMIN -> ACCOUNT_OWNER
      await expect(ownerPolicy.access(OrgScopes.CREATE_ORG_MEMBERSHIPS).granted).resolves.toBe(true)
      await expect(ownerPolicy.access(OrgScopes.READ_ORG_MEMBERSHIPS).granted).resolves.toBe(true)
      await expect(ownerPolicy.access(OrgScopes.UPDATE_ORG_MEMBERSHIPS).granted).resolves.toBe(true)
      await expect(
        ownerPolicy.access(OrgScopes.DELETE_ORG_MEMBERSHIPS, admin).granted,
      ).resolves.toBe(true)
      await expect(
        ownerPolicy.access(OrgScopes.DELETE_ORG_MEMBERSHIPS, owner).granted,
      ).resolves.toBe(false)
    })
  })

  describe('can', () => {
    it('Subject: USER', async () => {
      // expect((await can(user, UserScopes.READ_USER, user)).granted).toBe(true)
      // expect((await can(user, UserScopes.UPDATE_USER, user)).granted).toBe(true)
      // expect((await can(user, UserScopes.DELETE_USER, user)).granted).toBe(true)
      // expect((await can(user, UserScopes.READ_USER, admin)).granted).toBe(true)
      // expect((await can(user, UserScopes.UPDATE_USER, admin)).granted).toBe(false)
      // expect((await can(user, UserScopes.DELETE_USER, admin)).granted).toBe(false)
      // expect((await can(admin, UserScopes.READ_USER, user)).granted).toBe(true)
      // expect((await can(admin, UserScopes.UPDATE_USER, user)).granted).toBe(true)
      // expect((await can(admin, UserScopes.DELETE_USER, user)).granted).toBe(true)
      // expect((await can(admin, UserScopes.READ_USER, admin)).granted).toBe(true)
      // expect((await can(admin, UserScopes.UPDATE_USER, admin)).granted).toBe(true)
      // expect((await can(admin, UserScopes.DELETE_USER, admin)).granted).toBe(true)
      // expect((await can(admin, UserScopes.READ_USER, owner)).granted).toBe(true)
      // expect((await can(admin, UserScopes.UPDATE_USER, owner)).granted).toBe(false)
      // expect((await can(admin, UserScopes.DELETE_USER, owner)).granted).toBe(false)
      // expect((await can(owner, UserScopes.READ_USER)).granted).toBe(true)
      // expect((await can(owner, UserScopes.UPDATE_USER)).granted).toBe(true)
      // expect((await can(owner, UserScopes.DELETE_USER)).granted).toBe(true)
      // expect((await can(owner, UserScopes.READ_USER, owner)).granted).toBe(true)
      // expect((await can(owner, UserScopes.UPDATE_USER, owner)).granted).toBe(true)
      // expect((await can(owner, UserScopes.DELETE_USER, owner)).granted).toBe(true)
    })
  })

  // describe('filter()', () => {
  //   it('getPermissions should allow a user to read his email and username', () => {
  //     // own: true
  //     const filteredUser = testPermissionWithUser(Role.MEMBER, Action.READ, Subject.USER)
  //     expect(filteredUser).toHaveProperty('email')
  //     expect(filteredUser).not.toHaveProperty('username')
  //   })
  //   it('getPermissions should deny normal users to read private data from others', () => {
  //     const filteredUser = testPermissionWithUser(Role.MEMBER, Action.READ, Subject.USER)
  //     const { id, name } = user
  //     expect(filteredUser).toEqual({ id, name })
  //   })
  // })
})
