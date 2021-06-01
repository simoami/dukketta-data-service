import { Membership } from '@models/Membership'
import { User } from '@models/User'

export interface ISendParams {
  to: string | { name?: string; email: string }
  from?: string
  templateId: string
  subject: string
  values: object
  category?: string
}

export interface IMailService {
  /**
   * Regenerates the verification token and sends it to the passed user for confirmation
   */
  send: (params: ISendParams) => {}
  /**
   * Check if email is flagged as disposable
   */
  checkIfDisposableEmail: (email: any) => void
  /**
   * Send an email verification link
   */
  sendEmailVerification: (id: number, email: string, user: any) => any
  /**
   * Send a reset password email
   */
  sendPasswordReset: (email: any, user: any) => any
  /**
   * Send a reset password email
   *
   */
  sendNewPassword: (email: any, user: any) => any
  /**
   * Send an email to approve a login location
   */
  sendUnapprovedLocation: (email: any, user: any, locals: any) => any
  /**
   * Send email notification for a membership invite
   */
  sendMembershipInvite: (
    email: string,
    inviter: User,
    membership: Membership,
    isReinvite?: boolean,
  ) => void
  /**
   * Send email notification for a shared project
   */
  sendSharedProject: (
    email,
    user,
    member: Membership,
    projectName: string,
    projectLink: string,
  ) => Promise<void>
}
