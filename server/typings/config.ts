export interface IConfig {
  host: string
  port: number
  restApiRoot: string
  serverTimeout: number
  frontendUrl: string
  publicServerUrl: string
  verifiedUrl: string
  verifyTokenUrl: string
  allowDisposableEmails: string
  hashIds: string
  hashIdPrefix: string
  services: IConfigServices
}

export interface IConfigRateLimits {
  bruteForceCount: number
  bruteForceDelay: number
  bruteForceTime: number
  publicRateLimitMax: number
  publicRateLimitTime: number
  rateLimitMax: number
  rateLimitTime: number
}

export interface IConfigAuthService {
  jwtIssuer: string
  domain: string
  secret: string
  expiresIn: string | number
  renewIn: string | number
  maxTokenRenew: string | number
  acceptInviteExpiry: string | number
  downloadExpiry: string | number
  emailVerificationExpiry: string | number
  approvedLocationExpiry: string | number
  apiKeyMaxExpiry: number
  passwordResetExpiry: string | number
  newPasswordExpiry: string | number
  lockoutDuration: number
  maxFailedLoginAttempts: number
  version: number
}

export interface IConfigDBService {
  host: string
  port: number
  database: string
  user: string
  password: string
  env: string
  secure?: boolean
  poolMin?: number
  poolMax?: number
  debug?: boolean
}

export interface IConfigSendgrid {
  key: string
}

export interface IConfigSentry {
  dsn: string
  environment?: string
}
export interface IConfigStripe {
  defaultTaxRateId: string
  secretKey: string
  productId: string
  webhookSecret: string
}

interface IConfigGCloudPubSubTopics {
  projectUpdate: string
  projectDelete: string
}
export interface IConfigGCloud {
  projectId: string
  keyFilename: string
  pubsubTopics: IConfigGCloudPubSubTopics
}

export interface IConfigMicroservice {
  url: string
}

export interface IConfigServices {
  auth: IConfigAuthService
  db: IConfigDBService
  sendgrid: IConfigSendgrid
  sentry: IConfigSentry
  reportingService: IConfigMicroservice
  stripe: IConfigStripe
  gcloud: IConfigGCloud
}
