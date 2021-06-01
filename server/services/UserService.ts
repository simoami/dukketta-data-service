// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { authenticator } from 'otplib'
import { toDataURL } from 'qrcode'
import config from 'config'
import { hashPassword, comparePassword } from '@lib/jwt'
import { Errors } from '@lib/errors'
import { User } from '@models/User'
import { hashIdToId, md5, capitalizeFullName } from '@lib/common'
// import { canOrThrow } from '@lib/policy'
// import { UserScopes } from '@lib/enums'
import { lazyInject } from '../inversify.config'
import { PersistenceService } from './PersistenceService'
import { IUserService } from './IUserService'
import { IEmailService } from './IEmailService'
import { TYPES } from '../typings/inversify'
import { IBackupCodeService } from './IBackupCodeService'

@injectable()
export class UserService extends PersistenceService<User> implements IUserService {
  public model = User

  @lazyInject(TYPES.EmailService) private emailService: IEmailService
  @lazyInject(TYPES.BackupCodeService) private backupCodeService: IBackupCodeService

  // findByUsername = async username => {
  //   const user = await this.findById({ username })
  //     .withGraphFetched('roles')
  //   return user
  // }

  // findByEmail = async email => {
  //   const user = await this.findById({ email })
  //     .withGraphFetched('roles')
  //   return user
  // }

  public getProfile = async (id: number): Promise<User> => {
    if (!id) {
      return null
    }
    const user = await this.findById(id)
      .where('users.active', true)
      .withGraphFetched('[memberships.[organization,role.permissions]]')
      .modifyGraph('memberships.organization', builder => builder.where('active', true))
    return user
  }

  public createUser = async (user: Record<string, any>, email: string): Promise<User> => {
    const { name, password, avatar, username, ...otherProps } = user
    const data = {
      ...otherProps,
      name: capitalizeFullName(name),
      profilePicture: `https://www.gravatar.com/avatar/${md5(email)}?s=144&d=identicon`,
      username,
      password: password ? await hashPassword(password) : undefined,
    }

    return await this.create(data)
  }

  updateUser = async (id: number, user: Partial<User>) => {
    const originalUser = await this.findById(id)
    if (user.name) user.name = capitalizeFullName(user.name)
    if (user.password) user.password = await hashPassword(user.password)
    // If you're updating your primary email, your Gravatar should reflect it
    if (user.primaryEmail) {
      if (
        !originalUser.profilePicture ||
        (originalUser.profilePicture || '').includes('gravatar.com')
      ) {
        const emailDetails = await this.emailService.findById(user.primaryEmail)
        // https://www.gravatar.com/avatar/${md5(name)}?s=144&d=identicon
        user.profilePicture = `https://www.gravatar.com/avatar/${md5(
          emailDetails.email,
        )}?s=144&d=identicon`
        // d=${encodeURIComponent(`https://api.adorable.io/avatars/285/${md5(originalUser.name)}.png`)}
      }
    }
    // If you're updating your username, make sure it's available
    if (user.username) {
      const usernameOwner = await this.getUserByUsername(user.username)
      if (usernameOwner && usernameOwner.id && usernameOwner.id != originalUser.id)
        throw Errors.RESOURCE_DUPLICATE('username exists')
      // if (originalUser.username && user.username !== originalUser.username)
      //   deleteItemFromCache(CacheCategories.USER_USERNAME, originalUser.username)
    }
    // deleteItemFromCache(CacheCategories.USER, id)
    await this.patch(originalUser, user)
  }

  userExists = async (usernameOrEmail): Promise<boolean> => {
    const lcUsernameOrEmail = String(usernameOrEmail).toLowerCase()
    if (await this.getUserByUsernameOrEmail(lcUsernameOrEmail)) return true
    return false
  }

  getUserByUsernameOrEmail = async (usernameOrEmail): Promise<User> => {
    const lcUsernameOrEmail = String(usernameOrEmail).toLowerCase()
    let user = await this.getUserByUsername(lcUsernameOrEmail)
    if (!user) {
      user = await this.getUserByEmail(lcUsernameOrEmail)
    }
    return user
  }

  /**
   * Get the details of a user by their email
   */
  getUserByEmail = async (email: string) => {
    const emailObject = await this.emailService.getEmailObject(email)
    // if (!emailObject || !emailObject.userId) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    return emailObject && (await this.findById(emailObject.userId))
  }

  /**
   * Get the details of a user by their username
   */
  getUserByUsername = async (username: string) => {
    // if (!emailObject || !emailObject.userId) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    return await this.findOne({ username })
  }

  getIdFromUsername = async (username: string, tokenUserId: number) => {
    if (username === 'me') {
      return tokenUserId
    } else if (isNaN(Number(username))) {
      const user = await this.getUserByUsername(username)
      if (user && user.id) return user.id
      throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    } else {
      return parseInt(hashIdToId(username), 10)
    }
  }

  /**
   * Change the password of the user identified by id
   * @param {String} id The user id
   * @param {String} oldPassword The existing password in plain text
   * @param {String} newPassword The new password to set
   *
   */
  public changePassword = async (id, oldPassword, newPassword): Promise<any> => {
    const user = await this.findById(id)
    if (!user) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    // compare current password to supplied one
    const matching = await comparePassword(oldPassword, user.password)
    if (!matching) throw Errors.AUTH_INVALID_CREDENTIALS('current password invalid')
    return this.setPassword(user, newPassword)
  }

  public setPassword = async (userOrId: number | User, password): Promise<any> => {
    const user = typeof userOrId === 'number' ? await this.findById(userOrId) : userOrId
    if (!user) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    if (!user.active) throw Errors.FORBIDDEN('user inactive')
    const hash = await hashPassword(password)
    // set isVerified: true after changing the password to allow users
    // who didn't verify their account email and forgot their password
    // to be able to log in
    const email = await this.emailService.getUserPrimaryEmailObject(user)
    if (!email.isVerified) {
      await this.emailService.patch(email, { isVerified: true })
    }
    return this.patch(user, { password: hash })
  }

  enable2FA = async (userId: number) => {
    const secret = authenticator.generateSecret()
    const user = await this.findById(userId)
    if (!user) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    await this.patch(user, { twoFactorSecret: secret })
    const authPath = authenticator.keyuri(
      user.username || `user-${userId}`,
      config.get<string>('service2FA'),
      secret,
    )
    const qrCode = await toDataURL(authPath)
    return { qrCode, secret }
  }

  verify2FA = async (userId: number, verificationCode: number) => {
    const user = await this.findById(userId)
    if (!user) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    const secret = user.twoFactorSecret
    if (!secret) throw Errors.RESOURCE_STATE('2fa not enabled')
    if (!authenticator.check(verificationCode.toString(), secret))
      throw Errors.VALIDATION_ERROR('invalid 2fa token')
    await this.backupCodeService.createBackupCodes(userId, 10)
    await this.patch(user, { twoFactorEnabled: true })
  }

  disable2FA = async (userId: number) => {
    const user = await this.findById(userId)
    if (!user) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    await this.backupCodeService.deleteUserBackupCodes(userId)
    await this.patch(user, { twoFactorEnabled: false, twoFactorSecret: '' })
  }

  getBackupCodes = async (userId: number) => {
    return await this.backupCodeService.getUserBackupCodes(userId)
  }

  regenerateBackupCodes = async (userId: number) => {
    await this.backupCodeService.deleteUserBackupCodes(userId)
    await this.backupCodeService.createBackupCodes(userId, 10)
    return await this.backupCodeService.getUserBackupCodes(userId)
  }

  // update = function(id, entity) {
  //   return Repository.tx(Repository.User.model, async txUserRepository => {
  //     const getUserByID = txUserRepository.findOne(id)
  //     const getEqualUsers =
  //       entity.username || entity.email
  //         ? txUserRepository
  //             .query()
  //             .skipUndefined()
  //             .where('username', entity.username)
  //             .orWhere('email', entity.email)
  //         : Promise.resolve([])

  //     const [user, equalUsers] = await Promise.all([getUserByID, getEqualUsers])

  //     if (!user) {
  //       throw NSError.RESOURCE_NOT_FOUND()
  //     }

  //     // username or email is already taken, we should not update
  //     if (equalUsers.length > 0 && equalUsers.some(equalUser => equalUser.id !== user.id)) {
  //       throw NSError.RESOURCE_DUPLICATE()
  //     }

  //     const fields = ['username', 'name', 'email', 'avatar', 'active']
  //     Hoek.merge(user, Hoek.cloneWithShallow(entity, fields))

  //     if (entity.password) {
  //       user.password = await crypt(entity.password)
  //     }

  //     return txUserRepository.update(user)
  //   })
  // }

  // deleteUserById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const membership = await getMembershipFromRequest(req)
  //   if (!membership) {
  //     throw Errors.FORBIDDEN()
  //   }
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) {
  //     throw Errors.AUTH_INVALID_TOKEN()
  //   }

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const user = await this.findById(id)
  //   if (!user) {
  //     return rep.notFound('User not found')
  //   }
  //   if (user.active) {
  //     return rep.conflict('Resource is not in a valid state for this action')
  //   }
  //   if (user.id !== userId) {
  //     return rep.forbidden()
  //   }
  //   const count = this.remove(id)
  //   if (count < 1) {
  //     return rep.internalServerError()
  //   }

  //   // rep.status(204).send()
  //   return {}
  // }

  // deactivateUserById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) {
  //     throw Errors.AUTH_INVALID_TOKEN()
  //   }

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const user = await this.findById(id)
  //   if (!user) {
  //     return rep.notFound('User not found')
  //   }
  //   if (user.id !== userId) {
  //     return rep.forbidden()
  //   }
  //   this.patch(user, {
  //     active: false
  //   })
  //   // rep.status(204).send()
  //   return {}
  // }

  // processAuthorize(authorize) {
  //   if (authorize == null) {
  //     return () => true
  //   } else if (isBoolean(authorize)) {
  //     return () => authorize
  //   } else if (isFunction(authorize)) {
  //     return async (...args) => {
  //       const res = await authorize(...args)
  //       // Pass res through `processAuthorize()` to support strings & arrays.
  //       return this.processAuthorize(res)(...args)
  //     }
  //   } else if (isString(authorize) || isArray(authorize)) {
  //     return (ctx, member) => {
  //       const { user } = ctx.state
  //       return (
  //         user &&
  //         !!asArray(authorize).find(
  //           // Support 3 scenarios:
  //           // - '$self': The requested member is checked against `ctx.state.user`
  //           //   and the action is only authorized if it matches the member.
  //           // - '$owner': The member is asked if it is owned by `ctx.state.user`
  //           //   through the optional `Model.$hasOwner()` method.
  //           // - any string:  `ctx.state.user` is checked for this role through
  //           //   the overridable `UserModel.hasRole()` method.
  //           value => {
  //             return value === '$self'
  //               ? member
  //                 ? // member actions
  //                 member.$is(user)
  //                 : // collection actions: match id and modelClass
  //                 user.constructor === this.modelClass && `${user.id}` === ctx.params.id
  //               : value === '$owner'
  //                 ? member && member.$hasOwner(user)
  //                 : user.$hasRole(value)
  //           }
  //         )
  //       )
  //     }
  //   } else {
  //     throw new Error(`Unsupported authorize setting: '${authorize}'`)
  //   }
  // }

  // describeAuthorize(authorize) {
  //   return isFunction(authorize)
  //     ? describeFunction(authorize)
  //     : isString(authorize)
  //       ? `'${authorize}'`
  //       : isArray(authorize)
  //         ? `[${authorize.map(value => `'${value}'`).join(', ')}]`
  //         : ''
  // }

  // async handleAuthorization(authorization, ...args) {
  //   const ok = await authorization(...args)
  //   if (ok !== true) {
  //     throw new AuthorizationError()
  //   }
  // }

  // const authorization = this.processAuthorize(authorize)
  // async (ctx, next) => {
  //   await this.handleAuthorization(authorization, ctx)
  //   // Give the multer callbacks access to `ctx` through `req`.
  //   ctx.req.ctx = ctx
  //   return next()
  // }
}
