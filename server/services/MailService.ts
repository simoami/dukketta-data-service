// implementation of the operations in the openapi specification
import sg from '@sendgrid/mail'
import ms from 'ms'
import disposableDomains from 'disposable-email-domains'
import wildcardDomains from 'disposable-email-domains/wildcard.json'
import Joi from 'joi'
import { isMatch } from 'matcher'
import config from 'config'
import { injectable } from 'inversify'
import { UAParser } from 'ua-parser-js'
import moment from 'moment-timezone'
import { User } from '@models/User'
import { IRequestLocals } from '@plugins/locals'
import { Membership } from '@models/Membership'
import { lazyInject } from '../inversify.config'
import { TYPES } from '../typings/inversify'
import { IConfigSendgrid, IConfigAuthService } from '../typings/config'
import {
  emailVerificationToken,
  passwordResetToken,
  approveLocationToken,
  acceptInviteToken,
  newPasswordToken,
} from '../lib/jwt'
import { joiValidate, capitalize } from '../lib/common'
import { Templates } from '../lib/enums'
import { Errors } from '../lib/errors'
import { IMailService, ISendParams } from './IMailService'
import { ILocationService } from './ILocationService'
import { IEmailService } from './IEmailService'

const sgConfig = config.get<IConfigSendgrid>('services.sendgrid')

@injectable()
export class MailService implements IMailService {
  @lazyInject(TYPES.LocationService) private locationService: ILocationService
  @lazyInject(TYPES.EmailService) private emailService: IEmailService
  constructor() {
    sg.setApiKey(sgConfig.key)
    sg.setSubstitutionWrappers('{{', '}}')
  }

  /**
   * Regenerates the verification token and sends it to the passed user for confirmation
   * @param params
   */
  public send = async (params: ISendParams) => {
    const { to, from, templateId, subject, values, category, ...other } = params
    const msg = {
      to,
      from: {
        name: from || 'Dukketta',
        email: 'noreply@dukketta.com',
      },
      html: ' ',
      templateId,
      dynamicTemplateData: {
        subject,
        ...values,
      },
      category: category || 'transactional',
      ...other,
    }
    return sg.send(msg)
  }

  public checkIfDisposableEmail = email => {
    let isDisposable = false
    joiValidate(
      {
        email: Joi.string()
          .email()
          .required(),
      },
      { email },
    )
    const domain = email.split('@')[1]
    if (disposableDomains.includes(domain)) {
      throw Errors.DISPOSABLE_EMAIL()
    }
    const potentialMatches = wildcardDomains.filter(w => domain.includes(w))
    potentialMatches.forEach(d => (isDisposable = isDisposable || isMatch(email, `*.${d}`)))
    if (isDisposable) {
      throw Errors.DISPOSABLE_EMAIL()
    }
    return
  }

  /**
   * Send an email verification link
   *
   * @param email  The user email address
   * @param user  The user record
   */
  public sendEmailVerification = async (id: number, email: string, user: User) => {
    const token = await emailVerificationToken(id)
    const baseUrl = config.get<string>('frontendUrl').replace('{subdomain}', 'app')
    const verifyTokenUrl = config.get<string>('verifyTokenUrl')
    const url = `${baseUrl}${verifyTokenUrl}?subject=email-verify&token=${token}`
    const { name, nickname } = user.toJSON()
    const msg = {
      to: {
        name,
        email,
      },
      from: {
        name: 'Dukketta',
        email: 'noreply@dukketta.com',
      },
      html: ' ',
      templateId: Templates.EMAIL_VERIFY,
      dynamicTemplateData: {
        fname: nickname,
        link: url,
        subject: 'Welcome to Dukketta! Confirm Your Email',
      },
      category: 'transactional',
    }
    await sg.send(msg)
  }

  /**
   * Send a reset password email
   *
   * @param email  The user email address
   * @param user  The user record
   */
  public sendPasswordReset = async (email, user) => {
    const token = await passwordResetToken(user.id)
    const baseUrl = config.get<string>('frontendUrl').replace('{subdomain}', 'app')
    const verifyTokenUrl = config.get<string>('verifyTokenUrl')
    const url = `${baseUrl}${verifyTokenUrl}?subject=reset-password&token=${token}`
    const { name, nickname } = user.toJSON()

    const msg = {
      to: {
        name,
        email,
      },
      from: {
        name: 'Dukketta',
        email: 'noreply@dukketta.com',
      },
      html: ' ',
      templateId: Templates.PASSWORD_RESET,
      dynamicTemplateData: {
        fname: nickname,
        link: url,
        subject: 'Reset your Dukketta password',
      },
      category: 'transactional',
    }
    await sg.send(msg)
  }

  /**
   * Send a reset password email
   *
   * @param email  The user email address
   * @param user  The user record
   */
  public sendNewPassword = async (email, user) => {
    const token = await newPasswordToken(user.id)
    const authConfig = config.get<IConfigAuthService>('services.auth')
    const baseUrl = config.get<string>('frontendUrl').replace('{subdomain}', 'app')
    const verifyTokenUrl = config.get<string>('verifyTokenUrl')
    const url = `${baseUrl}${verifyTokenUrl}?subject=reset-password&token=${token}&secondary=new-password`
    const { name, nickname } = user.toJSON()
    const expiresIn = ms(ms(authConfig.newPasswordExpiry), { long: true })

    const msg = {
      to: {
        name,
        email,
      },
      from: {
        name: 'Dukketta',
        email: 'noreply@dukketta.com',
      },
      html: ' ',
      templateId: Templates.NEW_PASSWORD,
      dynamicTemplateData: {
        fname: nickname,
        link: url,
        expiresIn,
        subject: 'Set a password for your account',
      },
      category: 'transactional',
    }
    await sg.send(msg)
  }
  /**
   * Send a membership invite to join the org
   *
   * @param email  The user email address
   * @param user  The user record
   * @param membership  the target membership
   * @param isReinvite  Flag to change the subject when resending an invite
   */
  public sendMembershipInvite = async (
    email: string,
    inviter: User,
    membership: Membership,
    isReinvite?: boolean,
  ) => {
    const { user, organization } = membership
    const { name: orgName } = organization
    const token = await acceptInviteToken(String(membership.id))
    const nickname = (user ? user.toJSON().nickname : '') || capitalize(email.split('@')[0])
    const toName = user ? user.name : nickname
    const fromName = inviter.toJSON().nickname || inviter.toJSON().name
    const fromEmail = await this.emailService.getUserPrimaryEmail(inviter)

    const baseUrl = config.get<string>('frontendUrl').replace('{subdomain}', 'app')
    const verifyTokenUrl = config.get<string>('verifyTokenUrl')
    const link = `${baseUrl}${verifyTokenUrl}?subject=accept-invite&token=${token}`
    const authConfig = config.get<IConfigAuthService>('services.auth')
    const expiresIn = ms(ms(authConfig.acceptInviteExpiry), { long: true })

    const msg = {
      to: {
        name: toName,
        email,
      },
      from: {
        name: `${fromName} via Dukketta`,
        email: 'noreply@dukketta.com',
      },
      html: ' ',
      templateId: Templates.INVITED_TO_TEAM,
      dynamicTemplateData: {
        toName,
        fromName,
        fromEmail,
        org: orgName,
        link,
        subject: isReinvite
          ? `Reminder: ${fromName} invited you to join Dukketta`
          : `Action Required: ${fromName} invited you to join Dukketta`,
        expiresIn,
      },
      category: 'transactional',
    }
    await sg.send(msg)
  }

  /**
   * Send an email to approve a login location
   *
   * @param email  The user email address
   * @param user  The user record
   */
  public sendUnapprovedLocation = async (email: string, user: User, locals: IRequestLocals) => {
    const token = await approveLocationToken(user.id, locals.ipAddress)
    const ua = new UAParser(locals.userAgent).getResult()
    const browserName = `${ua.browser.name} ${ua.browser.major}`
    const osName = ua.os.name ? `${ua.os.name} ${ua.os.version}` : 'unknown'
    const deviceName = ua.device.vendor
      ? `${ua.device.vendor} ${ua.device.model}`
      : 'unknown device'
    const location = await this.locationService.getGeolocationFromIp(locals.ipAddress)
    const locationName = location
      ? `${location.city}, ${location.region_name}, ${location.country_code}`
      : 'unknown location'
    const baseUrl = config.get<string>('frontendUrl').replace('{subdomain}', 'app')
    const verifyTokenUrl = config.get<string>('verifyTokenUrl')
    const url = `${baseUrl}${verifyTokenUrl}?subject=approve-location&token=${token}`
    const { name, nickname, timezone } = user.toJSON()
    const msg = {
      to: {
        name,
        email,
      },
      from: {
        name: 'Dukketta',
        email: 'noreply@dukketta.com',
      },
      html: ' ',
      templateId: Templates.UNAPPROVED_LOCATION,
      dynamicTemplateData: {
        fname: nickname,
        ip: locals.ipAddress,
        location: locationName,
        browser: browserName,
        os: osName,
        device: deviceName,
        date: moment()
          .tz(timezone)
          .format('LLLL'),
        token,
        link: url,
        subject: `Approve this login in ${locationName}`,
      },
      category: 'transactional',
    }
    await sg.send(msg)
  }

  /**
   * Send email notification for a shared project
   */
  public sendSharedProject = async (
    email,
    user,
    member: Membership,
    projectName: string,
    projectLink: string,
  ) => {
    const { name, nickname } = user.toJSON()

    const msg = {
      to: {
        name: member.user.name,
        email,
      },
      from: {
        name: 'Dukketta',
        email: 'noreply@dukketta.com',
      },
      html: ' ',
      templateId: Templates.PROJECT_SHARED,
      dynamicTemplateData: {
        name,
        owner: nickname,
        projectName: projectName,
        projectLink,
        subject: `Shared project: ${projectName}`,
      },
      category: 'transactional',
    }
    await sg.send(msg)
  }
}
