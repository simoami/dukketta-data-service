// implementation of the operations in the openapi specification
import config from 'config'
import sg from '@sendgrid/mail'

import User from 'models/User'
import AccountService from 'services/AccountService'

import PersistentService from './PersistentService'
import { getIdentityFromRequest } from 'lib/common'
import Auth from 'lib/auth'
const authConfig = config.get('services.auth')
const sgConfig = config.get('services.sendgrid')

export default class UserService extends PersistentService {
  static model = User

  constructor(opts) {
    super(opts)
    sg.setApiKey(sgConfig.key)
    sg.setSubstitutionWrappers('{{', '}}')
  }

  // findByUsername = async username => {
  //   const user = await this.findById({ username })
  //     .omit(['password'])
  //     .eager('roles')
  //   return user
  // }

  // findByEmail = async email => {
  //   const user = await this.findById({ email })
  //     .omit(['password'])
  //     .eager('roles')
  //   return user
  // }

  getProfile = async id => {
    if (!id) return null
    return this.findById(id)
      .where('users.active', true)
      .omit(['password', 'activationKey'])
      .joinEager('memberships.[account,role.permissions]')
      .modifyEager('memberships.account', builder => builder.where('active', true))
  }

  userExists = async usernameOrEmail => {
    const getEqualUsers = this.model
      .query()
      .where('username', usernameOrEmail)
      .orWhere('email', usernameOrEmail)

    const equalUsers = await getEqualUsers
    return equalUsers.length !== 0
  }

  verifyEmail = async (req, rep) => {
    const userId = getIdentityFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const user = await this.findById(userId)

    if (!user) return rep.notFound('User not found')

    if (user.emailVerified) {
      return rep.badRequest(`User ${userId} is already verified`)
    }
    this.generateAndSendVerificationToken(user)
      .then(() => {
        req.log.info(`[Email] Confirm Email notification sent to ${user.fullName} <${user.email}>`)
        rep.send({})
      })
      .catch(error => {
        req.log.error('[Email] Error sending Confirm Email notification', error.toString())
        rep.internalServerError('Error sending Confirm Email notification')
      })
  }

  /**
   * Regenerates the verification token and sends it to the passed user for confirmation
   * @param user
   * @return {Promise<[ClientResponse , {}] | never | never | never>}
   */
  generateAndSendVerificationToken = async user => {
    const verificationToken = await Auth.getToken(
      { id: user.id },
      authConfig.signupIn,
      Auth.token.PASSWORD_RESET
    )
    await this.patch(user, { verificationToken })
    const publicServerUrl = config.get('publicServerUrl')
    const restApiRoot = config.get('restApiRoot')

    const publicUrl = config.get('publicUrl')
    const verifiedPath = config.get('verifiedUrl')
    const verifiedUrl = `${publicUrl}${verifiedPath}`
    const confirmUserUrl = config.get('confirmUserUrl')
    const url = `${publicServerUrl}${restApiRoot}${confirmUserUrl}?token=${verificationToken}&uid=${user.id}&redirect=${verifiedUrl}`

    const msg = {
      to: {
        name: user.fullName,
        email: 'user@example.com' //user.email
      },
      from: {
        name: 'Dukketta',
        email: 'noreply@dukketta.com'
      },
      html: ' ',
      templateId: 'd-9ff766d1cb204433877ced1bb8b1178e',
      dynamicTemplateData: {
        fname: user.firstName,
        lname: user.lastName,
        link: url,
        subject: 'Welcome to Dukketta! Confirm Your Email'
      },
      category: 'transactional'
    }
    return sg.send(msg)
  }

  checkUsernameExists = async (req, rep) => {
    console.log('>>>>', req.accessToken)
    const { username, email } = req.body
    const exists = await this.userExists(username || email)
    return { exists }
  }

  getUsers = async (req, rep) => {
    const userId = getIdentityFromRequest(req)
    const accountSubdomain = 'dukketta'
    const { include } = req.query
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const users = await this.findAll(req.query)
      .omit(['password'])
      .include(include, '[identity,role.permissions]')
    // .where('flows.id', '=', userId)
    return { users }
  }

  getUserById = async (req, rep) => {
    const userId = getIdentityFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const { include } = req.query
    const user = await this.findById(id)
      .omit(['password'])
      .include(include, '[roles]')

    if (!user) return rep.notFound('User not found')
    if (user.id !== userId) return rep.forbidden()
    return { user }
  }

  createUser = async (req, rep) => {
    const { username, email, password } = req.body
    const getHash = Auth.crypt(password)
    const getEqualUsers = this.userExists(username || email)

    const [exists, hash] = await Promise.all([getEqualUsers, getHash])

    if (exists) {
      return rep.conflict('User already exists')
    }

    const body = {
      ...req.body,
      password: hash,
      createdBy: ''
    }
    delete body.id
    delete body.password
    delete body.createdAt
    delete body.updatedAt
    delete body.updatedBy

    let user = await this.create(body)
    user = await user
      .$query()
      .omit(['password'])
      .include(include, '[roles]')
    return { user }
  }

  updateUserById = async (req, rep) => {
    const userId = getIdentityFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const { include } = req.query

    const { password, ...userInfo } = req.body
    delete userInfo.id
    delete userInfo.createdAt
    delete userInfo.updatedAt
    delete userInfo.createdBy

    let user = await this.findById(id)
    if (!user) return rep.notFound('User not found')
    if (user.id !== userId) return rep.forbidden()

    await this.patch(user, body)

    if (password) {
      await this.changePassword(id, password)
    }

    user = await user
      .$query()
      .omit(['password'])
      .include(include, '[roles]')
    return { user }
  }

  update = function(id, entity) {
    return Repository.tx(Repository.User.model, async txUserRepository => {
      const getUserByID = txUserRepository.findOne(id)
      const getEqualUsers =
        entity.username || entity.email
          ? txUserRepository
              .query()
              .skipUndefined()
              .where('username', entity.username)
              .orWhere('email', entity.email)
          : Promise.resolve([])

      const [user, equalUsers] = await Promise.all([getUserByID, getEqualUsers])

      if (!user) {
        throw NSError.RESOURCE_NOT_FOUND()
      }

      // username or email is already taken, we should not update
      if (equalUsers.length > 0 && equalUsers.some(equalUser => equalUser.id !== user.id)) {
        throw NSError.RESOURCE_DUPLICATE()
      }

      const fields = ['username', 'name', 'email', 'avatar', 'active']
      Hoek.merge(user, Hoek.cloneWithShallow(entity, fields))

      if (entity.password) {
        user.password = await Auth.crypt(entity.password)
      }

      return txUserRepository.update(user)
    })
  }

  deleteUserById = async (req, rep) => {
    const userId = getIdentityFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const user = await this.findById(id)
    if (!user) return rep.notFound('User not found')
    if (user.active) {
      return rep.conflict('Resource is not in a valid state for this action')
    }
    if (user.id !== userId) return rep.forbidden()
    const count = this.remove(id)
    if (count < 1) {
      return rep.internalServerError()
    }

    // rep.status(204).send()
    return {}
  }

  deactivateUserById = async (req, rep) => {
    const userId = getIdentityFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const user = await this.findById(id)
    if (!user) return rep.notFound('User not found')
    if (user.id !== userId) return rep.forbidden()
    this.patch(user, {
      active: false
    })
    // rep.status(204).send()
    return {}
  }

  sendPasswordResetEmail = async function(email) {
    // look for active user, if disabled can not reset password
    const user = await User.query().findOne({ email, active: true })

    if (!user) {
      throw NSError.RESOURCE_NOT_FOUND('Email address not found')
    }

    const token = await Auth.getToken(
      { id: user.id },
      Config.auth.passwordResetIn,
      Auth.token.PASSWORD_RESET
    )

    await Mailer.sendMail({
      from: Config.mail.address.passwordReset,
      to: email,
      subject: 'Noire Server Password Reset',
      template: 'password-reset',
      context: {
        url: `${Config.mail.url.passwordReset}?token=${token}`
      }
    })
  }

  processAuthorize(authorize) {
    if (authorize == null) {
      return () => true
    } else if (isBoolean(authorize)) {
      return () => authorize
    } else if (isFunction(authorize)) {
      return async (...args) => {
        const res = await authorize(...args)
        // Pass res through `processAuthorize()` to support strings & arrays.
        return this.processAuthorize(res)(...args)
      }
    } else if (isString(authorize) || isArray(authorize)) {
      return (ctx, member) => {
        const { user } = ctx.state
        return (
          user &&
          !!asArray(authorize).find(
            // Support 3 scenarios:
            // - '$self': The requested member is checked against `ctx.state.user`
            //   and the action is only authorized if it matches the member.
            // - '$owner': The member is asked if it is owned by `ctx.state.user`
            //   through the optional `Model.$hasOwner()` method.
            // - any string:  `ctx.state.user` is checked for this role through
            //   the overridable `UserModel.hasRole()` method.
            value => {
              return value === '$self'
                ? member
                  ? // member actions
                    member.$is(user)
                  : // collection actions: match id and modelClass
                    user.constructor === this.modelClass && `${user.id}` === ctx.params.id
                : value === '$owner'
                ? member && member.$hasOwner(user)
                : user.$hasRole(value)
            }
          )
        )
      }
    } else {
      throw new Error(`Unsupported authorize setting: '${authorize}'`)
    }
  }

  describeAuthorize(authorize) {
    return isFunction(authorize)
      ? describeFunction(authorize)
      : isString(authorize)
      ? `'${authorize}'`
      : isArray(authorize)
      ? `[${authorize.map(value => `'${value}'`).join(', ')}]`
      : ''
  }

  async handleAuthorization(authorization, ...args) {
    const ok = await authorization(...args)
    if (ok !== true) {
      throw new AuthorizationError()
    }
  }

  // const authorization = this.processAuthorize(authorize)
  // async (ctx, next) => {
  //   await this.handleAuthorization(authorization, ctx)
  //   // Give the multer callbacks access to `ctx` through `req`.
  //   ctx.req.ctx = ctx
  //   return next()
  // }
}
