// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { Errors } from '@lib/errors'
import { Email } from '@models/Email'
import { User } from '@models/User'
import { TYPES } from '../typings/inversify'
import { PersistenceService } from './PersistenceService'
import { IEmailService } from './IEmailService'
import { IMailService } from './IMailService'
import { lazyInject } from '../inversify.config'

@injectable()
export class EmailService extends PersistenceService<Email> implements IEmailService {
  public model = Email
  @lazyInject(TYPES.MailService) private mailService: IMailService

  /**
   * Create a new email for a user
   * @param email The email object to create
   * @param sendVerification  Whether to send an email verification link to new email
   * @param isVerified  Whether this email is verified by default
   */
  createEmail = async (
    email: Partial<Email>,
    sendVerification = true,
    sendPasswordSet = false,
    ctx = null,
  ) => {
    const lcEmail = email && email.email ? email.email.toLowerCase() : email.email
    const result = await this.create({ ...email, email: lcEmail }, ctx)
    if (sendVerification || sendPasswordSet) {
      const user = await User.query().findById(email.userId)
      if (sendVerification) {
        await this.mailService.sendEmailVerification(result.id, email.email, user)
      }
      if (sendPasswordSet) {
        await this.mailService.sendNewPassword(email.email, user)
      }
    }
    return result
  }

  /**
   * Send an email verification link
   */
  sendEmailVerification = async (id: number, email: string, user: User) => {
    await this.mailService.sendEmailVerification(id, email, user)
  }

  /**
   * Resend an email verification link
   */
  resendEmailVerification = async (id: number) => {
    const emailObject = await this.findById(id)
    if (!emailObject) {
      throw Errors.RESOURCE_NOT_FOUND('email not found')
    }
    const email = emailObject.email
    const user = await User.query().findById(emailObject.userId)
    await this.mailService.sendEmailVerification(id, email, user)
  }

  /**
   * Get a user's primary email's detailed object
   */
  getUserPrimaryEmailObject = async (user: User | number) => {
    let userObject: User
    if (typeof user === 'string' || typeof user === 'number') {
      userObject = await User.query().findById(user)
    } else {
      userObject = user
    }
    const primaryEmailId = userObject.primaryEmail
    if (!primaryEmailId) throw Errors.VALIDATION_ERROR('missing primary email')
    const email = await this.findById(primaryEmailId)
    email.isPrimary = true
    return email
  }

  /**
   * Get a user's primary email
   */
  getUserPrimaryEmail = async (user: User | number) => {
    return (await this.getUserPrimaryEmailObject(user)).email
  }

  /**
   * Get a list of all emails added by a user
   */
  getUserEmails = async (userId: number) => {
    return await this.addIsPrimaryToEmails(await Email.query().where('userId', userId))
  }

  /**
   * Gets the best email to get in touch with a user
   */
  getUserBestEmail = async (userId: number) => {
    try {
      return await this.getUserPrimaryEmail(userId)
    } catch (e) {
      // no primary email found. try to find a suitable email
    }
    const record = await Email.query()
      .where('userId', userId)
      .orderBy('isVerified', 'DESC')
      .first()
    return record.email
  }

  /**
   * Get the detailed email object from an email
   */
  getEmailObject = async (email: string) => {
    const lcEmail = email ? email.toLowerCase() : email
    return await this.addIsPrimaryToEmail(await this.findOne({ email: lcEmail }))
  }

  /**
   * Get the detailed email object from a verified email
   */
  getVerifiedEmailObject = async (email: string) => {
    const lcEmail = email ? email.toLowerCase() : email
    return await this.findOne({
      email: lcEmail,
      isVerified: true,
    })
  }

  /**
   * Get a list of all verified emails of a user
   */
  getUserVerifiedEmails = async (user: User | number | number) => {
    let userId
    if (typeof user === 'object' && user.id) {
      userId = user.id
    } else if (typeof user === 'string' || typeof user === 'number') {
      userId = user
    }
    if (!userId) throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    return await this.addIsPrimaryToEmails(
      await Email.query()
        .where('userId', userId)
        .andWhere('isVerified', true),
    )
  }

  checkIfNewEmail = async (email: string) => {
    const lcEmail = email ? email.toLowerCase() : email
    // const emailObject = await this.getVerifiedEmailObject(email)
    const emailObject = await this.findOne({ email: lcEmail })
    if (emailObject) {
      throw Errors.RESOURCE_DUPLICATE('email already exists')
    }
  }

  addIsPrimaryToEmails = async (emails: Email[]) => {
    if (!emails.length) return emails
    const userPrimaryEmailObject = await this.getUserPrimaryEmailObject(emails[0].userId)
    emails.map(email => {
      email.isPrimary = email.id === userPrimaryEmailObject.id
      return email
    })
    return emails
  }

  addIsPrimaryToEmail = async (email: Email) => {
    try {
      const userPrimaryEmailObject = await this.getUserPrimaryEmailObject(email.userId)
      email.isPrimary = email.id === userPrimaryEmailObject.id
      return email
    } catch (error) {
      return email
    }
  }
}
