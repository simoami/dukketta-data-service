import { Email } from '@models/Email'
import { User } from '@models/User'
import { IPersistenceService } from './IPersistenceService'

export interface IEmailService extends IPersistenceService<Email> {
  /**
   * Create a new email for a user
   * @param email The email object to create
   * @param sendVerification  Whether to send an email verification link to new email
   * @param isVerified  Whether this email is verified by default
   */
  createEmail: (
    email: any,
    sendVerification?: boolean,
    sendPasswordSet?: boolean,
    ctx?: any,
  ) => Promise<Email>
  /**
   * Send an email verification link
   */
  sendEmailVerification: (id: number, email: string, user: any) => Promise<void>
  /**
   * Resend an email verification link
   */
  resendEmailVerification: (id: number) => Promise<void>
  /**
   * Get a user's primary email's detailed object
   */
  getUserPrimaryEmailObject: (user: any) => Promise<Email>
  /**
   * Get a user's primary email
   */
  getUserPrimaryEmail: (user: User | number) => Promise<string>
  /**
   * Get a list of all emails added by a user
   */
  getUserEmails: (userId: number) => Promise<Email[]>
  /**
   * Gets the best email to get in touch with a user
   */
  getUserBestEmail: (userId: number) => Promise<string>
  /**
   * Get the detailed email object from an email
   */
  getEmailObject: (email: string) => Promise<Email>
  /**
   * Get the detailed email object from a verified email
   */
  getVerifiedEmailObject: (email: string) => Promise<Email>
  /**
   * Get a list of all verified emails of a user
   */
  getUserVerifiedEmails: (user: any) => Promise<Email[]>
  checkIfNewEmail: (email: string) => Promise<void>
  addIsPrimaryToEmails: (emails: {}) => Promise<Email[]>
  addIsPrimaryToEmail: (email: any) => Promise<Email>
}
