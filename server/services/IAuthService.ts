import { MembershipRole, Token } from '@lib/enums'
import { Role } from '@models/Role'
import { IRequestLocals } from '@plugins/locals'

export interface LoginResponse {
  twoFactorToken?: string
  token?: string
  refresh?: string
  // [index: string]: string | undefined
}

export interface IAuthService {
  model: any
  /**
   * Perform user registration. Currently only supports primary user.
   * @param {Object} user User data as submitted from FE
   * @param {String} organizationId Org id
   * @param {Object} role User role.
   * @param {Boolean} emailVerified Determines if we should send a verification email
   */
  register: (
    user: any,
    email?: string,
    locals?: IRequestLocals,
    organizationId?: number,
    role?: MembershipRole | Role,
    emailVerified?: boolean,
    addToFutureProjects?: boolean,
  ) => Promise<{ created: boolean; userId: number }>
  /**
   * authentication using user credential
   * @param  {} usernameOrEmail
   * @param  {} password
   * @param  {} expiresIn
   */
  authenticate: (
    usernameOrEmail: any,
    password: any,
    locals: IRequestLocals,
  ) => Promise<LoginResponse>
  /**
   * authentication using two-factor authentication
   * @param  {} code
   * @param  {} token
   */
  login2FA: (code: number, token: string) => Promise<LoginResponse>
  /**
   * Renew access token using a refresh token
   * @param  {} refreshToken
   * @param  {} expiresIn
   */
  renewToken: (
    refreshToken: string,
    expiresIn: any,
  ) => Promise<{
    token: string
    userId: any
  }>
  verifyToken: (token: string, subject: Token) => any
  verifyEmail: (token: string, log: any) => void
  acceptInvite: (token: string, log: any) => void
  approveLocation: (token: string, locals: IRequestLocals, log: any) => void
  sendPasswordReset: (email: string) => any
  updatePassword: (password: string, token: string, subject?: Token) => any
  sendNewPassword: (userId: number, email: string) => any
  /**
   * Get the token response after logging in a user
   */
  getLoginResponse: (user: any, locals: IRequestLocals) => any
  postLoginTokens: (user: any, refreshTokenString?: string) => any
}
