// implementation of the operations in the openapi specification
import config from 'config'
import sg from '@sendgrid/mail'
const sgConfig = config.get('services.sendgrid')

export default class MailService {
  constructor() {
    sg.setApiKey(sgConfig.key)
    sg.setSubstitutionWrappers('{{', '}}')
  }

  verifyEmail = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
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
  send = async ({ to, from, templateId, subject, values, category, ...other }) => {
    const msg = {
      to,
      from: {
        name: from || 'Dukketta',
        email: 'noreply@dukketta.com'
      },
      html: ' ',
      templateId,
      dynamicTemplateData: {
        subject,
        ...values
      },
      category: category || 'transactional',
      ...other
    }
    return sg.send(msg)
  }
}
