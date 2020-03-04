import 'module-alias/register'
import 'reflect-metadata'
import { isAllowed, Role, Subject, Action, can } from './policy'
import { UserScopes } from './enums'
import { User } from '../models/User'

function getMembership({ id, role = Role.MEMBER, ...props }) {
  const user = new User()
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

describe('isAllowed', () => {
  describe('Subject: USER', () => {
    const user = getMembership({ id: 1, role: Role.MEMBER })
    const admin = getMembership({ id: 2, role: Role.ADMIN })
    const owner = getMembership({ id: 3, role: Role.ACCOUNT_OWNER })

    it('any record', () => {
      // MEMBER -> ANY
      expect(isAllowed({ user, action: Action.CREATE, subject: Subject.USER })).toBe(true)
      expect(isAllowed({ user, action: Action.READ, subject: Subject.USER })).toBe(true)
      expect(isAllowed({ user, action: Action.UPDATE, subject: Subject.USER })).toBe(false)
      expect(isAllowed({ user, action: Action.DELETE, subject: Subject.USER })).toBe(false)
      // ADMIN -> ANY
      expect(isAllowed({ user: admin, action: Action.CREATE, subject: user })).toBe(true)
      expect(isAllowed({ user: admin, action: Action.READ, subject: user })).toBe(true)
      expect(isAllowed({ user: admin, action: Action.UPDATE, subject: user })).toBe(true)
      expect(isAllowed({ user: admin, action: Action.DELETE, subject: user })).toBe(true)
      // ADMIN -> ACCOUNT_OWNER
      expect(isAllowed({ user: admin, action: Action.READ, subject: owner })).toBe(true)
      expect(isAllowed({ user: owner, action: Action.CREATE, subject: user })).toBe(true)
      expect(isAllowed({ user: owner, action: Action.READ, subject: user })).toBe(true)
      expect(isAllowed({ user: owner, action: Action.UPDATE, subject: user })).toBe(true)
      expect(isAllowed({ user: owner, action: Action.DELETE, subject: user })).toBe(true)
    })
    it('own record', () => {
      // MEMBER -> OWN
      expect(isAllowed({ user, action: Action.CREATE, subject: user })).toBe(true)
      expect(isAllowed({ user, action: Action.READ, subject: user })).toBe(true)
      expect(isAllowed({ user, action: Action.UPDATE, subject: user })).toBe(true)
      expect(isAllowed({ user, action: Action.DELETE, subject: user })).toBe(true)
      // ADMIN -> OWN
      expect(isAllowed({ user: admin, action: Action.CREATE, subject: admin })).toBe(true)
      expect(isAllowed({ user: admin, action: Action.READ, subject: admin })).toBe(true)
      expect(isAllowed({ user: admin, action: Action.UPDATE, subject: admin })).toBe(true)
      expect(isAllowed({ user: admin, action: Action.DELETE, subject: admin })).toBe(true)
      // ACCOUNT_OWNER -> OWN
      expect(isAllowed({ user: owner, action: Action.CREATE, subject: owner })).toBe(true)
      expect(isAllowed({ user: owner, action: Action.READ, subject: owner })).toBe(true)
      expect(isAllowed({ user: owner, action: Action.UPDATE, subject: owner })).toBe(true)
      expect(isAllowed({ user: owner, action: Action.DELETE, subject: owner })).toBe(true)
    })
  })

  describe('can', () => {
    it('Subject: USER', async () => {
      const user = getMembership({ id: 1, role: Role.MEMBER })
      const admin = getMembership({ id: 2, role: Role.ADMIN })
      const owner = getMembership({ id: 3, role: Role.ACCOUNT_OWNER })
      expect((await can(user, UserScopes.READ_USER, user)).granted).toBe(true)
      expect((await can(user, UserScopes.UPDATE_USER, user)).granted).toBe(true)
      expect((await can(user, UserScopes.DELETE_USER, user)).granted).toBe(true)
      expect((await can(user, UserScopes.READ_USER, admin)).granted).toBe(true)
      expect((await can(user, UserScopes.UPDATE_USER, admin)).granted).toBe(false)
      expect((await can(user, UserScopes.DELETE_USER, admin)).granted).toBe(false)
      expect((await can(admin, UserScopes.READ_USER, user)).granted).toBe(true)
      expect((await can(admin, UserScopes.UPDATE_USER, user)).granted).toBe(true)
      expect((await can(admin, UserScopes.DELETE_USER, user)).granted).toBe(true)
      expect((await can(admin, UserScopes.READ_USER, admin)).granted).toBe(true)
      expect((await can(admin, UserScopes.UPDATE_USER, admin)).granted).toBe(true)
      expect((await can(admin, UserScopes.DELETE_USER, admin)).granted).toBe(true)
      expect((await can(admin, UserScopes.READ_USER, owner)).granted).toBe(true)
      expect((await can(admin, UserScopes.UPDATE_USER, owner)).granted).toBe(false)
      expect((await can(admin, UserScopes.DELETE_USER, owner)).granted).toBe(false)
      expect((await can(owner, UserScopes.READ_USER)).granted).toBe(true)
      expect((await can(owner, UserScopes.UPDATE_USER)).granted).toBe(true)
      expect((await can(owner, UserScopes.DELETE_USER)).granted).toBe(true)
      expect((await can(owner, UserScopes.READ_USER, owner)).granted).toBe(true)
      expect((await can(owner, UserScopes.UPDATE_USER, owner)).granted).toBe(true)
      expect((await can(owner, UserScopes.DELETE_USER, owner)).granted).toBe(true)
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
