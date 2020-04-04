// implementation of the operations in the openapi specification
import moment from 'moment'
import config from 'config'
import { injectable } from 'inversify'
import { authenticator } from 'otplib'
import { comparePassword, generateToken, decodeToken, loginToken, refreshToken, twoFactorToken, TokenResponse } from '@lib/jwt'
import { getIdentityFromRequest, createSlug } from '@lib/common'
import { Errors } from '@lib/errors'
import { User } from '@models/User'
import { IRequestLocals } from '@plugins/locals'
import { Role } from '@models/Role'
import { TYPES } from '../typings/inversify'
import { IConfigAuthService } from '../typings/config'
import { MembershipRole, Token } from '../lib/enums'
import { IAuthService, LoginResponse } from './IAuthService'
import { IBackupCodeService } from './IBackupCodeService'
import { IUserService } from './IUserService'
import { IMailService } from './IMailService'
import { IEmailService } from './IEmailService'
import { IMembershipService } from './IMembershipService'
import { IDomainService } from './IDomainService'
import { lazyInject } from '../inversify.config'
import { ILocationService } from './ILocationService'

const authConfig = config.get<IConfigAuthService>('services.auth')

@injectable()
export class AuthService implements IAuthService {
  @lazyInject(TYPES.UserService) private userService: IUserService
  @lazyInject(TYPES.MailService) private mailService: IMailService
  @lazyInject(TYPES.EmailService) private emailService: IEmailService
  @lazyInject(TYPES.MembershipService) private membershipService: IMembershipService
  @lazyInject(TYPES.DomainService) private domainService: IDomainService
  @lazyInject(TYPES.BackupCodeService) private backupCodeService: IBackupCodeService
  @lazyInject(TYPES.LocationService) private locationService: ILocationService

  public model = User

  /**
   * Perform user registration. Currently only supports primary user.
   * @param {Object} user User data as submitted from FE
   * @param {String} organizationId Org id
   * @param {Object} role User role.
   * @param {Boolean} emailVerified Determines if we should send a verification email
   */
  public register = async (
    user: User,
    email?: string,
    locals?: IRequestLocals,
    organizationId?: number,
    role?: MembershipRole | Role,
    emailVerified?: boolean,
    addToFutureProjects?: boolean,
  ) => {
    if (email) {
      await this.emailService.checkIfNewEmail(email)
      if (!config.get<boolean>('allowDisposableEmails')) {
        this.mailService.checkIfDisposableEmail(email)
      }
    }
    if (!user.username) {
      user.username = createSlug(user.name)
    }
    if (await this.userService.userExists(user.username)) {
      throw Errors.RESOURCE_DUPLICATE('username already exists')
    }
    const userRecord = await this.userService.createUser(user, email)
    const userId = userRecord.id
    if (email) {
      const newEmail = await this.emailService.createEmail(
        {
          userId,
          email,
          isVerified: !!emailVerified,
        },
        !emailVerified, // send verification?
        !user.password,
      )
      const emailId = newEmail.id
      await this.userService.patch(userRecord, { primaryEmail: emailId })
    }
    if (organizationId) {
      await this.membershipService.createMembership(
        {
          userId,
          organizationId: organizationId,
          grantRoleOnNewProjects: !!addToFutureProjects,
        },
        role || MembershipRole.MEMBER,
      )
    } else if (email) {
      let domain = ''
      try {
        domain = email.split('@')[1]
      } catch (error) {
        //
      }
      if (domain) {
        const domainDetails = await this.domainService.getDomainByName(domain)
        if (domainDetails) {
          await this.membershipService.createMembership(
            {
              userId,
              organizationId: domainDetails.organizationId,
            },
            MembershipRole.MEMBER,
          )
        }
      }
    }
    if (locals) await this.locationService.addApprovedLocation(userId, locals.ipAddress)
    return { created: true, userId }
  }

  /**
   * authentication using user credential
   * @param  {} usernameOrEmail
   * @param  {} password
   * @param  {} expiresIn
   */
  authenticate = async (usernameOrEmail, password, locals: IRequestLocals) => {
    // const expiresIn = stateless ? authConfig.renewIn : authConfig.expiresIn

    const user = await this.userService.getUserByUsernameOrEmail(usernameOrEmail)
    if (!user || !user.active) {
      throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    }
    if (!user.password) {
      const primaryEmail = await this.emailService.getUserPrimaryEmail(user)
      await this.sendPasswordReset(primaryEmail)
      throw Errors.RESOURCE_STATE('missing-password')
    }
    let accessFailedCount = user.accessFailedCount
    if (user.lockoutSince) {
      if (moment(user.lockoutSince).add(authConfig.lockoutDuration, 'seconds') > moment()) {
        throw Errors.AUTH_INVALID_CREDENTIALS({
          locked: true,
          attemptsLeft: 0,
        })
      } else {
        accessFailedCount = 0
      }
    }
    const correctPassword = await comparePassword(password, user.password)
    if (!correctPassword) {
      accessFailedCount += 1
      const update = {
        accessFailedCount,
        lockoutSince: accessFailedCount > authConfig.maxFailedLoginAttempts ? moment().toISOString() : null,
      }
      await user.$query().patch(update)
      throw Errors.AUTH_INVALID_CREDENTIALS({
        locked: !!update.lockoutSince,
        attemptsLeft: Math.max(0, authConfig.maxFailedLoginAttempts - accessFailedCount + 1),
      })
    }

    await user.$query().patchAndFetch({
      lastLogin: moment().toISOString(),
      accessFailedCount: 0,
      lockoutSince: null,
    })

    return await this.getLoginResponse(user, locals)

    // const token = await generateToken({ id: user.id }, expiresIn, Token.AUTH_TOKEN)
    // const refreshToken = await generateToken({ id: user.id }, authConfig.maxTokenRenew, Token.REFRESH_TOKEN)
    // return { token, refreshToken, user }
  }

  login2FA = async (code: number, token: string) => {
    let userId
    try {
      const decodedToken = decodeToken<TokenResponse>(token, Token.TWO_FACTOR)
      userId = decodedToken.id
    } catch (err) {
      throw Errors.AUTH_INVALID_TOKEN('invalid refresh token')
    }
    const user = await this.userService.findById(userId)
    if (!user || !user.active) {
      throw Errors.FORBIDDEN('invalid user account')
    }
    const secret = user.twoFactorSecret
    if (!secret) throw Errors.RESOURCE_STATE('2fa not enabled')
    if (authenticator.check(code.toString(), secret)) return await this.postLoginTokens(user)
    const backupCode = await this.backupCodeService.getUserBackupCode(userId, code)
    if (!backupCode || backupCode.used) {
      throw Errors.AUTH_INVALID_TOKEN()
    }
    await this.backupCodeService.updateBackupCode(backupCode.code, { used: true })
    return await this.postLoginTokens(user)
  }

  /**
   * Renew access token using a refresh token
   * @param  {} refreshToken
   * @param  {} expiresIn
   */
  public renewToken = async (refreshToken: string, expiresIn) => {
    let userId
    try {
      const decodedToken = decodeToken<TokenResponse>(refreshToken, Token.REFRESH_TOKEN)
      userId = decodedToken.id
    } catch (err) {
      throw Errors.AUTH_INVALID_TOKEN('invalid refresh token')
    }
    const user = await this.userService.findById(userId)
    if (!user || !user.active) {
      // log.debug('validation for non-existant or inactive user', userId)
      throw Errors.FORBIDDEN('invalid user account')
    }
    const token = await generateToken({ id: userId }, expiresIn, Token.AUTH_TOKEN)
    return { token, userId }
  }

  public verifyToken = async <T>(token: string, subject: Token): Promise<T> => {
    try {
      return await decodeToken<T>(token, subject)
    } catch (error) {
      throw Errors.AUTH_INVALID_TOKEN()
    }
  }

  public verifyEmail = async (token: string, log) => {
    try {
      // make sure we got a valid token before updating record
      const emailId: number = (await decodeToken<TokenResponse>(token, Token.EMAIL_VERIFY)).id
      const email = await this.emailService.findById(emailId)
      if (!email) {
        throw Errors.RESOURCE_NOT_FOUND('email-not-found')
      }
      if (email.isVerified) {
        throw Errors.RESOURCE_STATE(`verify-email-already-verified`)
      }
      await this.emailService.patch(email, { isVerified: true })
    } catch (error) {
      log.debug('email verification failure', { message: error.message })
      if (error.isBoom) throw error
      throw Errors.INTERNAL_SERVER_ERROR(error.message)
    }
  }

  public acceptInvite = async (token: string, log) => {
    try {
      // make sure we got a valid token before updating record
      const { id } = await decodeToken(token, Token.MEMBER_ACTIVATION)
      const membership = await this.membershipService.findById(id).withGraphJoined('user')
      if (!membership) {
        throw Errors.RESOURCE_STATE('accept-invite-membership-not-found')
      }
      if (membership.accepted) {
        throw Errors.RESOURCE_STATE('invite-already-active')
      }
      await this.membershipService.patch(membership, { accepted: true })
    } catch (error) {
      log.debug('accept-invite-failure', { message: error.message })
      if (error.isBoom) throw error
      throw Errors.INTERNAL_SERVER_ERROR(error.message)
    }
  }

  public approveLocation = async (token: string, locals: IRequestLocals, log) => {
    try {
      // make sure we got a valid token before updating record
      const tokenUser = decodeToken(token, Token.APPROVE_LOCATION) as TokenResponse
      const user = await this.userService.findById(tokenUser.id)
      if (!user) {
        throw Errors.RESOURCE_NOT_FOUND('user-not-found')
      }
      const ipAddress = tokenUser.ipAddress || locals.ipAddress
      await this.locationService.addApprovedLocation(user.id, ipAddress)
      return await this.getLoginResponse(user, locals)
    } catch (error) {
      log.debug('approve-location-failure', { message: error.message })
      if (error.isBoom) throw error
      throw Errors.INTERNAL_SERVER_ERROR(error.message)
    }
  }

  /**
   * Check whether a location is approved for a user
   * @param ipAddress  IP address for checking
   */
  public checkApprovedLocation = async (userId: number, ipAddress: string) => {
    const user = await this.userService.findById(userId)
    if (!user) {
      throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    }
    if (!user.checkLocationOnLogin) return true
    return await this.locationService.userHasApprovedLocation(user.id, ipAddress)
  }

  public sendPasswordReset = async (email: string) => {
    // look for active user, if disabled can not reset password
    const lcEmail = String(email).toLowerCase()
    const user = await this.userService.getUserByEmail(lcEmail)
    if (!user) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    await this.mailService.sendPasswordReset(lcEmail, user)
  }

  updatePassword = async (password: string, token: string, subject = Token.RESET_PASSWORD) => {
    const decodedToken = await this.verifyToken<TokenResponse>(token, subject)
    const userId = decodedToken.id
    await this.userService.setPassword(userId, password)
  }

  sendNewPassword = async (userId: number, email: string) => {
    const user = await this.userService.findById(userId)
    if (!user) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    const userEmails = await this.emailService.getUserEmails(userId)
    if (!userEmails.filter(userEmail => userEmail.email === email).length) throw Errors.RESOURCE_NOT_FOUND('email not found')
    await this.mailService.sendNewPassword(email, user)
  }

  /**
   * Get the token response after logging in a user
   */
  getLoginResponse = async (user: User, locals: IRequestLocals): Promise<LoginResponse> => {
    if (!user || !user.id) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    const verifiedEmails = await this.emailService.getUserVerifiedEmails(user)
    if (!verifiedEmails.length) {
      const email = await this.emailService.getUserBestEmail(user.id)
      const emailObject = await this.emailService.getEmailObject(email)
      await this.emailService.resendEmailVerification(emailObject.id)
      throw Errors.FORBIDDEN('email-not-verified', { userId: user.id })
    }
    if (locals) {
      if (!(await this.checkApprovedLocation(user.id, locals.ipAddress))) {
        await this.mailService.sendUnapprovedLocation(await this.emailService.getUserPrimaryEmail(user), user, locals)
        throw Errors.FORBIDDEN('unapproved-location')
      }
    }
    if (user.twoFactorEnabled)
      return {
        twoFactorToken: await twoFactorToken(user),
      }
    return await this.postLoginTokens(user)
  }

  postLoginTokens = async (user: User, refreshTokenString?: string) => {
    if (!user.id) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    const refresh = await refreshToken(user.id)
    // if (!refreshTokenString) {
    //   await createSession({
    //     userId: user.id,
    //     jwtToken: refresh,
    //     ipAddress: locals.ipAddress || 'unknown-ip-address',
    //     userAgent: locals.userAgent || 'unknown-user-agent',
    //   })
    // } else {
    //   await updateSessionByJwt(user.id, refreshTokenString, {})
    // }
    return {
      token: await loginToken({
        ...user,
        email: await this.emailService.getUserBestEmail(user.id),
      }),
      refresh: !refreshTokenString ? refresh : undefined,
    }
  }

  // /**
  //  * Gets if a user has the required authorization to perform a
  //  * specific action on a given resource
  //  * @async
  //  * @param {any} username the user name
  //  * @param {any} action the action
  //  * @param {any} resourceName the resource name
  //  * @returns {boolean} true if authorized
  //  */
  // canUser = async (username, action, resourceName) => {
  //   const user = await this.UserService.findByUserName(username)

  //   assert(user.roles instanceof Array, 'user entity should contain roles relation')

  //   // How cool would be to use this functional style?
  //   // return user.roles.some(async role => await exports.canRole(role.name, action, resourceName));
  //   // Native promises do not support Promise.some and array methods do not know how to await...

  //   // imperative way of looking for a role with the proper access rights
  //   for (let i = 0; i < user.roles.length; i++) {
  //     if (await this.AuthService.canRole(user.roles[i].name, action, resourceName)) {
  //       return true
  //     }
  //   }

  //   return false
  // }

  // /**
  //  * Gets if a role has the required authorization to perform a
  //  * specific action on a given resource
  //  * @async
  //  * @param {string} roleName the role name
  //  * @param {string} action the action
  //  * @param {string} resourceName the resource name
  //  * @returns {boolean} true if authorized
  //  */
  // canRole = async (roleName, action, resourceName) => {
  //   const getRole = this.RoleService.findByName(roleName)
  //   const getResource = this.ResourceService.findByName(resourceName)

  //   const [role, resource] = await Promise.all([getRole, getResource])

  //   // look for permission with provided action pointing to specified resource
  //   const permissions = await role
  //     .$relatedQuery('permissions')
  //     .withGraphFetched('resource')
  //     .where('action', action)
  //     .andWhere('resourceId', resource.id)

  //   assert(permissions instanceof Array, 'role entity should contain permissions relation')

  //   return permissions.length > 0
  // }

  // $isLoggedIn(ctx) {
  //   return this.$is(ctx.state.user)
  // }
}

export const requireAuthenticated = (req, message = 'unauthenticated') => {
  if (getIdentityFromRequest(req) == null) {
    throw Errors.AUTH_INVALID_TOKEN(message)
  }
}
