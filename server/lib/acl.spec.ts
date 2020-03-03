import { can, isAllowed, Role, Resource, Action } from './acl'
import { UserScopes } from './enums'
// import { User } from '../models/User'
import { Membership } from '../models/Membership'

function getMembership({ id, role = Role.MEMBER, ...props }) {
  const user = new Membership()
  Object.assign(user, {
    id,
    name: 'Simo Moujami',
    email: 'smoujami@dukketta.com',
    active: true,
    role: { slug: role },
    ...props,
  })
  return user
}

// function testPermissionWithUser(options: any) {
//   const permission = getPermission(options)
//   return permission.filter(user)
// }

describe('isAllowed', () => {
  describe('Subject: USER', () => {
    it('any record', () => {
      // MEMBER -> ANY
      expect(
        isAllowed({
          role: Role.MEMBER,
          action: Action.CREATE,
          resource: Resource.USER,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.MEMBER,
          action: Action.READ,
          resource: Resource.USER,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.MEMBER,
          action: Action.UPDATE,
          resource: Resource.USER,
        }),
      ).toBe(false)
      expect(
        isAllowed({
          role: Role.MEMBER,
          action: Action.DELETE,
          resource: Resource.USER,
        }),
      ).toBe(false)
      // ADMIN -> ANY
      expect(
        isAllowed({
          role: Role.ADMIN,
          action: Action.CREATE,
          resource: Resource.USER,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ADMIN,
          action: Action.READ,
          resource: Resource.USER,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ADMIN,
          action: Action.UPDATE,
          resource: Resource.USER,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ADMIN,
          action: Action.DELETE,
          resource: Resource.USER,
        }),
      ).toBe(true)
      // ADMIN -> ACCOUNT_OWNER
      expect(
        isAllowed({
          role: Role.ADMIN,
          action: Action.READ,
          resource: Resource.USER,
          // add role 'account_owner' attribute
        }),
      ).toBe(true)
      // const accountOwnerUser = { role: { slug: 'account_owner' } }
      // expect(isAllowed(Role.ADMIN, Action.CRUD, accountOwnerUser)).toBe(false)

      expect(
        isAllowed({
          role: Role.ACCOUNT_OWNER,
          action: Action.CREATE,
          resource: Resource.USER,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ACCOUNT_OWNER,
          action: Action.READ,
          resource: Resource.USER,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ACCOUNT_OWNER,
          action: Action.UPDATE,
          resource: Resource.USER,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ACCOUNT_OWNER,
          action: Action.DELETE,
          resource: Resource.USER,
        }),
      ).toBe(true)
    })
    it('own record', () => {
      // MEMBER -> OWN
      expect(
        isAllowed({
          role: Role.MEMBER,
          action: Action.CREATE,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.MEMBER,
          action: Action.READ,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.MEMBER,
          action: Action.UPDATE,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.MEMBER,
          action: Action.DELETE,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
      // ADMIN -> OWN
      expect(
        isAllowed({
          role: Role.ADMIN,
          action: Action.CREATE,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ADMIN,
          action: Action.READ,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ADMIN,
          action: Action.UPDATE,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ADMIN,
          action: Action.DELETE,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
      // ACCOUNT_OWNER -> OWN
      expect(
        isAllowed({
          role: Role.ACCOUNT_OWNER,
          action: Action.CREATE,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ACCOUNT_OWNER,
          action: Action.READ,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ACCOUNT_OWNER,
          action: Action.UPDATE,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
      expect(
        isAllowed({
          role: Role.ACCOUNT_OWNER,
          action: Action.DELETE,
          resource: Resource.USER,
          own: true,
        }),
      ).toBe(true)
    })
  })

  describe('can', () => {
    describe('Subject: USER', () => {
      it('any record', async () => {
        const user = getMembership({ id: 1, role: Role.MEMBER })
        const admin = getMembership({ id: 2, role: Role.ADMIN })
        const owner = getMembership({ id: 3, role: Role.ACCOUNT_OWNER })
        expect(await can(user, UserScopes.READ_USER).granted).toBe(true)
        expect(await can(user, UserScopes.UPDATE_USER).granted).toBe(false)
        expect(await can(user, UserScopes.DELETE_USER).granted).toBe(false)
        expect(await can(admin, UserScopes.READ_USER).granted).toBe(true)
        expect(await can(admin, UserScopes.UPDATE_USER).granted).toBe(true)
        expect(await can(admin, UserScopes.DELETE_USER).granted).toBe(true)
        expect(await can(admin, UserScopes.READ_USER, owner).granted).toBe(true)
        expect(await can(admin, UserScopes.UPDATE_USER, owner).granted).toBe(false)
        expect(await can(admin, UserScopes.DELETE_USER, owner).granted).toBe(false)
        expect(await can(owner, UserScopes.READ_USER).granted).toBe(true)
        expect(await can(owner, UserScopes.UPDATE_USER).granted).toBe(true)
        expect(await can(owner, UserScopes.DELETE_USER).granted).toBe(true)
        expect(await can(owner, UserScopes.READ_USER, owner).granted).toBe(true)
        expect(await can(owner, UserScopes.UPDATE_USER, owner).granted).toBe(true)
        expect(await can(owner, UserScopes.DELETE_USER, owner).granted).toBe(true)
      })
      it('own record', async () => {
        const user = getMembership({ id: 1, role: Role.MEMBER })
        const admin = getMembership({ id: 2, role: Role.ADMIN })
        const owner = getMembership({ id: 3, role: Role.ACCOUNT_OWNER })
        expect(await can(user, UserScopes.READ_USER, user).granted).toBe(true)
        expect(await can(user, UserScopes.UPDATE_USER, user).granted).toBe(true)
        expect(await can(user, UserScopes.DELETE_USER, user).granted).toBe(true)
        expect(await can(admin, UserScopes.READ_USER, admin).granted).toBe(true)
        expect(await can(admin, UserScopes.UPDATE_USER, admin).granted).toBe(true)
        expect(await can(admin, UserScopes.DELETE_USER, admin).granted).toBe(true)
        expect(await can(owner, UserScopes.READ_USER, owner).granted).toBe(true)
        expect(await can(owner, UserScopes.UPDATE_USER, owner).granted).toBe(true)
        expect(await can(owner, UserScopes.DELETE_USER, owner).granted).toBe(true)
      })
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

// describe('Permission', () => {
//   it('getPermissions should allow a user to read his facebook, email and google', () => {
//     const shouldBeAllowed = {
//       role: Role.MEMBER,
//       action: Action.READ,
//       own: true,
//       resource: Resource.USER,
//     }
//     const filteredUser = testPermissionWithUser(shouldBeAllowed)
//     expect(filteredUser).toHaveProperty('email')
//     expect(filteredUser).not.toHaveProperty('name')
//   })

//   it('getPermissions should deny normal users to read private data from others', () => {
//     const shouldBeDenied = { role: Role.MEMBER, action: Action.READ, resource: Resource.USER }
//     const filteredUser = testPermissionWithUser(shouldBeDenied)
//     const { id, name } = user
//     expect(filteredUser).toEqual({ id, name })
//   })
// })
