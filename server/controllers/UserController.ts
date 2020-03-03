/**
 * API User Controller
 * @module
 */

import Joi from 'joi'
import { getIdentityFromRequest, getTenantFromRequest, joiValidate, hashIdToId } from '@lib/common'
import { Errors } from '@lib/errors'
import { requireAuthenticated } from '@services/AuthService'
import { User } from '@models/User'
import { IUserService } from '@services/IUserService'
import { IEmailService } from '@services/IEmailService'
// import { canOrThrow } from '@lib/policy'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const userService = container.get<IUserService>(TYPES.UserService)
const emailService = container.get<IEmailService>(TYPES.EmailService)

/**
 * Gets a user profile
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the user
 */
export const getUser = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const tenant = getTenantFromRequest(req)
  const userId = getIdentityFromRequest(req)

  const user = await userService.getProfile(userId)
  if (!user) {
    throw Errors.AUTH_INVALID_TOKEN('User in session not found')
  }
  if (tenant) {
    user.$addCurrentMembership(tenant.id)
  }
  return {
    user,
  }
}

/**
 * Update profile
 * @async
 * @param {Request} request the request object
 * @returns {Response} the response object containing the updated profile
 */
export const updateUser = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const id = await userService.getIdFromUsername(req.params.id, userId)

  joiValidate<Partial<User>>(
    {
      name: Joi.string()
        .required()
        .optional(),
      username: Joi.string()
        .regex(/^[a-z0-9\-]+$/i)
        .optional(),
      primaryEmail: Joi.number().optional(),
      language: Joi.string()
        .allow(null)
        .optional(),
      title: Joi.string()
        .allow('')
        .max(128)
        .optional(),
      countryCode: Joi.string().length(2),
      timezone: Joi.string().optional(),
      phone: Joi.string()
        .allow('')
        .max(128)
        .optional(),
      notificationEmails: Joi.number().optional(),
      profilePicture: Joi.string().optional(),
      checkLocationOnLogin: Joi.boolean(),
    },
    req.body,
  )

  joiValidate({ id: [Joi.string().required(), Joi.string().required()] }, { id })

  // await canOrThrow(tokenUserId, UserScopes.UPDATE_USER, 'user', updateUserId)

  const user = await userService.findById(id)
  if (!user) {
    throw Errors.RESOURCE_NOT_FOUND('user not found')
  }
  await userService.updateUser(id, req.body)
  return { success: true }
}

export const checkUsernameExists = async (req: FastifyRequest) => {
  const { username, email } = req.body
  const exists = await userService.userExists(username || email)
  return { exists }
}

export const changePassword = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const id = await userService.getIdFromUsername(req.params.id, userId)
  const { oldPassword, newPassword } = req.body
  joiValidate(
    {
      oldPassword: Joi.string().required(),
      newPassword: Joi.string().required(),
    },
    { oldPassword, newPassword },
  )
  // await canOrThrow(tokenUserId, UserScopes.CHANGE_PASSWORD, "user", updateUserId)
  await userService.changePassword(id, oldPassword, newPassword)
  return {
    success: true,
  }
}

export const getEmails = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const id = await userService.getIdFromUsername(req.params.id, userId)
  joiValidate({ id: Joi.string().required() }, { id })
  // await canOrThrow(userId, UserScopes.READ_USER_EMAILS, 'user', userId)
  const emails = await emailService.findAll().where('userId', userId)
  await emailService.addIsPrimaryToEmails(emails)
  return { emails }
}

export const getEmail = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const id = await userService.getIdFromUsername(req.params.id, userId)
  const emailId = hashIdToId(req.params.emailId)

  joiValidate(
    {
      id: Joi.string().required(),
      emailId: Joi.string().required(),
    },
    { id, emailId },
  )
  // await canOrThrow(userId, UserScopes.READ_USER_EMAILS, 'user', userId)
  const email = await emailService.findById(emailId)
  return { email }
}

/**
 * Sends email with password reset link
 * @param {Request} request the request object
 * @returns {Response} the response object
 */
export const resendEmailVerification = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const id = await userService.getIdFromUsername(req.params.id, userId)
  const emailId = hashIdToId(req.params.emailId)
  joiValidate(
    {
      id: Joi.string().required(),
      emailId: Joi.string().required(),
    },
    { id, emailId },
  )
  // await canOrThrow(userId, UserScopes.RESEND_USER_EMAIL_VERIFICATION, 'user', userId)
  await emailService.resendEmailVerification(emailId)
  return { success: true }
}

export const addEmail = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const { email } = req.body
  const id = await userService.getIdFromUsername(req.params.id, userId)
  joiValidate(
    {
      id: [Joi.string().required(), Joi.string().required()],
      email: Joi.string()
        .email()
        .required(),
    },
    { id, email },
  )
  // await canOrThrow(userId, UserScopes.CREATE_USER_EMAILS, 'user', userId)
  await emailService.checkIfNewEmail(email)
  const emailRecord = await emailService.createEmail({ email, userId })
  return { email: emailRecord }
}

export const deleteEmail = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const id = await userService.getIdFromUsername(req.params.id, userId)
  const emailId = hashIdToId(req.params.emailId)
  joiValidate(
    {
      id: Joi.string().required(),
      emailId: Joi.string().required(),
    },
    { id, emailId },
  )
  // await canOrThrow(userId, UserScopes.DELETE_USER_EMAILS, 'user', userId)

  const email = await emailService.findById(emailId)
  if (email.userId != userId) throw Errors.FORBIDDEN()
  const verifiedEmails = await emailService.getUserVerifiedEmails(userId)
  if (verifiedEmails.length === 1 && email.isVerified) throw Errors.FORBIDDEN('cannot delete email')
  const currentPrimaryEmailId = (await emailService.getUserPrimaryEmailObject(userId)).id
  if (currentPrimaryEmailId == emailId) {
    const nextVerifiedEmail = verifiedEmails.filter(emailObject => emailObject.id != emailId)[0]
    const user = await userService.findById(userId)
    await userService.patch(user, { primaryEmail: nextVerifiedEmail })
  }
  await emailService.delete(emailId)
  return { success: true }
}

export const getEnable2FA = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const id = await userService.getIdFromUsername(req.params.id, userId)
  joiValidate({ id: [Joi.string().required(), Joi.string().required()] }, { id })
  // await canOrThrow(tokenUserId, UserScopes.ENABLE_USER_2FA, 'user', userId)
  return await userService.enable2FA(id)
}

export const verify2FA = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const id = await userService.getIdFromUsername(req.params.id, userId)
  const code = req.body.code
  joiValidate(
    {
      id: [Joi.string().required(), Joi.string().required()],
      code: Joi.number()
        .min(5)
        .required(),
    },
    { id, code },
  )
  // await canOrThrow(tokenUserId, UserScopes.ENABLE_USER_2FA, 'user', userId)
  await userService.verify2FA(id, code)
  return {}
}

export const delete2FA = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const id = await userService.getIdFromUsername(req.params.id, userId)
  joiValidate({ id: [Joi.string().required(), Joi.string().required()] }, { id })
  // await canOrThrow(tokenUserId, UserScopes.DISABLE_USER_2FA, 'user', userId)
  await userService.disable2FA(id)
  return {}
}

export const getBackupCodes = async (req: FastifyRequest, rep: FastifyReply) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const { filename } = req.query
  const id = await userService.getIdFromUsername(req.params.id, userId)
  joiValidate({ id: [Joi.string().required(), Joi.string().required()] }, { id })
  // await canOrThrow(tokenUserId, UserScopes.READ_USER_BACKUP_CODES, 'user', userId)
  const codes = await userService.getBackupCodes(id)
  if (filename) {
    rep
      .header('Content-disposition', `attachment; filename=${filename}`)
      .type('text/plain')
      .send(`${codes.map(c => c.code).join('\n')}\n\n`)
    return
  }
  return { codes }
}

export const getRegenerateBackupCodes = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const userId = getIdentityFromRequest(req)
  const id = await userService.getIdFromUsername(req.params.id, userId)
  joiValidate({ id: [Joi.string().required(), Joi.string().required()] }, { id })
  // await canOrThrow(tokenUserId, UserScopes.REGENERATE_USER_BACKUP_CODES, 'user', userId)
  const codes = await userService.regenerateBackupCodes(id)
  return { codes }
}
