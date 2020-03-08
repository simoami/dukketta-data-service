import { Ability, RawRule, ForbiddenError } from '@casl/ability'
import { permittedFieldsOf } from '@casl/ability/extra'
import { User } from '@models/User'
import { OrgScopes, UserScopes, ProjectScopes, ReportScopes } from './enums'
import { pick } from './common'
import { Errors } from './errors'
import { ApiKeyResponse } from './jwt'

export interface Dict<T = any> {
  [key: string]: T
  [key: number]: T
}

export enum Action {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  EXPORT = 'export',
  INVITE = 'invite', // subject membership
  VERIFY = 'verify', // subject domain
  CHANGE_PASSWORD = 'change-password', // subject user
  RESEND_VERIFICATION = 'resend-verification', // subject email
  IMPERSONATE = 'impersonate', // subject user
  CRUD = 'crud', // alias for create, read, update and delete
  MANAGE = 'manage', // alias for any action in this list
}

export enum Role {
  PUBLIC = 'public',
  MEMBER = 'member',
  ADMIN = 'admin',
  ACCOUNT_OWNER = 'account_owner',
}

export enum Subject {
  USER = 'User',
  IDENTITY = 'Identity',
  EMAIL = 'Email',
  BACKUP_CODE = 'BackupCode',
  ACCESS_TOKEN = 'AccessToken',
  ORGANIZATION = 'Organization',
  BILLING = 'Billing',
  INVOICE = 'Invoice',
  PAYMENT_SOURCE = 'PaymentSource',
  SUBSCRIPTION = 'Subscription',
  PLAN = 'Plan',
  API_KEY = 'ApiKey',
  API_KEY_LOG = 'ApiKeyLog',
  DOMAIN = 'Domain',
  WEBHOOK = 'Webhook',
  MEMBERSHIP = 'Membership',
  PROJECT = 'Project',
  REPORT = 'Report',
  ENTITY = 'Entity',
  GROUP = 'Group',
  FLOW = 'Flow',
  ACCOUNT_SETTINGS = 'AccountSettings',
  ACCOUNT_SUBSCRIPTION = 'AccountSubscription',
  MODULE = 'Module',
  ALL = 'All', // alias for any resources
}

interface IActionRule {
  action: Action
  subject: Subject
  field?: string
}

interface IUserRole {
  slug: string
}
interface IUser {
  id: number | number
  role?: IUserRole
}

/**
 * function that takes an action assessment and returns corresponding props for ability checks
 * @param action the requested action
 */
export function mapActionToAbilityParams(action: ProjectScopes | ReportScopes | OrgScopes | UserScopes): IActionRule {
  const checks: Dict<IActionRule> = {
    // 'module:projects': { action: Action.READ, subject: Subject.PROJECT },
    // 'module:flows': { action: Action.READ, subject: Subject.FLOW },
    // 'module:reports': { action: Action.READ, subject: Subject.REPORT },
    // 'module:account': { action: Action.READ, subject: Subject.ACCOUNT_SETTINGS },
    [ProjectScopes.CREATE_PROJECTS]: { action: Action.CREATE, subject: Subject.PROJECT },
    [ProjectScopes.READ_PROJECTS]: { action: Action.READ, subject: Subject.PROJECT },
    [ProjectScopes.UPDATE_PROJECTS]: { action: Action.UPDATE, subject: Subject.PROJECT },
    [ProjectScopes.DELETE_PROJECTS]: { action: Action.DELETE, subject: Subject.PROJECT },
    [ProjectScopes.SHARE_PROJECTS]: { action: Action.EXPORT, subject: Subject.PROJECT },
    [ReportScopes.READ_REPORTS]: { action: Action.READ, subject: Subject.REPORT },
    [ReportScopes.EXPORT_REPORTS]: { action: Action.EXPORT, subject: Subject.REPORT },
    // 'users:manage': { action: Action.UPDATE, subject: Subject.USER },
    // 'account:settings:manage': { action: Action.CREATE, subject: Subject.ACCOUNT_SETTINGS },
    // 'organizations:subscription:manage': { action: Action.UPDATE, subject: Subject.ACCOUNT_SUBSCRIPTION },
    [UserScopes.READ_USER]: { action: Action.READ, subject: Subject.USER },
    [UserScopes.UPDATE_USER]: { action: Action.UPDATE, subject: Subject.USER },
    [UserScopes.CHANGE_PASSWORD]: {
      action: Action.UPDATE,
      subject: Subject.USER,
      field: 'password',
    },
    [UserScopes.DELETE_USER]: { action: Action.DELETE, subject: Subject.USER },
    [UserScopes.READ_USER_MEMBERSHIPS]: { action: Action.READ, subject: Subject.MEMBERSHIP },
    [UserScopes.ENABLE_USER_2FA]: {
      action: Action.UPDATE,
      subject: Subject.USER,
      field: 'twoFactorEnabled',
    },
    [UserScopes.DISABLE_USER_2FA]: {
      action: Action.UPDATE,
      subject: Subject.USER,
      field: 'twoFactorEnabled',
    },
    [UserScopes.READ_USER_BACKUP_CODES]: { action: Action.READ, subject: Subject.BACKUP_CODE },
    [UserScopes.REGENERATE_USER_BACKUP_CODES]: {
      action: Action.UPDATE,
      subject: Subject.BACKUP_CODE,
    },
    [UserScopes.CREATE_USER_ACCESS_TOKENS]: {
      action: Action.CREATE,
      subject: Subject.ACCESS_TOKEN,
    },
    [UserScopes.READ_USER_ACCESS_TOKENS]: { action: Action.READ, subject: Subject.ACCESS_TOKEN },
    [UserScopes.UPDATE_USER_ACCESS_TOKENS]: {
      action: Action.UPDATE,
      subject: Subject.ACCESS_TOKEN,
    },
    [UserScopes.DELETE_USER_ACCESS_TOKENS]: {
      action: Action.DELETE,
      subject: Subject.ACCESS_TOKEN,
    },
    [UserScopes.CREATE_USER_EMAILS]: { action: Action.CREATE, subject: Subject.EMAIL },
    [UserScopes.READ_USER_EMAILS]: { action: Action.READ, subject: Subject.EMAIL },
    [UserScopes.DELETE_USER_EMAILS]: { action: Action.DELETE, subject: Subject.EMAIL },
    [UserScopes.RESEND_USER_EMAIL_VERIFICATION]: {
      action: Action.RESEND_VERIFICATION,
      subject: Subject.EMAIL,
    },
    [UserScopes.CREATE_USER_IDENTITY]: { action: Action.CREATE, subject: Subject.IDENTITY },
    [UserScopes.READ_USER_IDENTITY]: { action: Action.READ, subject: Subject.IDENTITY },
    [UserScopes.DELETE_USER_IDENTITY]: { action: Action.DELETE, subject: Subject.IDENTITY },
    [OrgScopes.READ_ORG]: { action: Action.READ, subject: Subject.ORGANIZATION }, //'org:read',
    [OrgScopes.UPDATE_ORG]: { action: Action.UPDATE, subject: Subject.ORGANIZATION }, //'org:update',
    [OrgScopes.DELETE_ORG]: { action: Action.DELETE, subject: Subject.ORGANIZATION }, //'org:delete',
    [OrgScopes.READ_ORG_BILLING]: { action: Action.READ, subject: Subject.ORGANIZATION }, //'org:billing:read',
    [OrgScopes.UPDATE_ORG_BILLING]: { action: Action.UPDATE, subject: Subject.BILLING }, //'org:billing:update',
    [OrgScopes.READ_ORG_INVOICES]: { action: Action.READ, subject: Subject.INVOICE }, //'org:invoices:read',
    [OrgScopes.READ_ORG_SOURCES]: { action: Action.READ, subject: Subject.PAYMENT_SOURCE }, //'org:sources:read',
    [OrgScopes.CREATE_ORG_SOURCES]: { action: Action.CREATE, subject: Subject.PAYMENT_SOURCE }, //'org:sources:create',
    [OrgScopes.UPDATE_ORG_SOURCES]: { action: Action.UPDATE, subject: Subject.PAYMENT_SOURCE }, //'org:sources:update',
    [OrgScopes.DELETE_ORG_SOURCES]: { action: Action.DELETE, subject: Subject.PAYMENT_SOURCE }, //'org:sources:delete',
    [OrgScopes.READ_ORG_SUBSCRIPTIONS]: { action: Action.READ, subject: Subject.SUBSCRIPTION }, //'org:subscriptions:read',
    [OrgScopes.UPDATE_ORG_SUBSCRIPTIONS]: { action: Action.UPDATE, subject: Subject.SUBSCRIPTION }, //'org:subscriptions:update',
    [OrgScopes.CREATE_ORG_SUBSCRIPTIONS]: { action: Action.CREATE, subject: Subject.SUBSCRIPTION }, //'org:subscriptions:create',
    [OrgScopes.READ_ORG_PLANS]: { action: Action.READ, subject: Subject.PLAN }, //'org:plans:read',
    [OrgScopes.READ_ORG_API_KEYS]: { action: Action.READ, subject: Subject.API_KEY }, //'org:api-key:read',
    [OrgScopes.READ_ORG_API_KEY_LOGS]: { action: Action.READ, subject: Subject.API_KEY_LOG }, //'org:api-key-logs:read',
    [OrgScopes.UPDATE_ORG_API_KEYS]: { action: Action.UPDATE, subject: Subject.API_KEY }, //'org:api-key:update',
    [OrgScopes.DELETE_ORG_API_KEYS]: { action: Action.DELETE, subject: Subject.API_KEY }, //'org:api-key:delete',
    [OrgScopes.CREATE_ORG_API_KEYS]: { action: Action.CREATE, subject: Subject.API_KEY }, //'org:api-key:create',
    [OrgScopes.READ_ORG_DOMAINS]: { action: Action.READ, subject: Subject.DOMAIN }, //'org:domain:read',
    [OrgScopes.UPDATE_ORG_DOMAINS]: { action: Action.UPDATE, subject: Subject.DOMAIN }, //'org:domain:update',
    [OrgScopes.DELETE_ORG_DOMAINS]: { action: Action.DELETE, subject: Subject.DOMAIN }, //'org:domain:delete',
    [OrgScopes.CREATE_ORG_DOMAINS]: { action: Action.CREATE, subject: Subject.DOMAIN }, //'org:domain:create',
    [OrgScopes.VERIFY_ORG_DOMAINS]: { action: Action.VERIFY, subject: Subject.DOMAIN }, //'org:domain:verify',
    [OrgScopes.READ_ORG_WEBHOOKS]: { action: Action.READ, subject: Subject.WEBHOOK }, //'org:webhook:read',
    [OrgScopes.UPDATE_ORG_WEBHOOKS]: { action: Action.UPDATE, subject: Subject.WEBHOOK }, //'org:webhook:update',
    [OrgScopes.DELETE_ORG_WEBHOOKS]: { action: Action.DELETE, subject: Subject.WEBHOOK }, //'org:webhook:delete',
    [OrgScopes.CREATE_ORG_WEBHOOKS]: { action: Action.CREATE, subject: Subject.WEBHOOK }, //'org:webhook:create',
    [OrgScopes.READ_ORG_MEMBERSHIPS]: { action: Action.READ, subject: Subject.MEMBERSHIP }, //'org:membership:read',
    [OrgScopes.UPDATE_ORG_MEMBERSHIPS]: { action: Action.UPDATE, subject: Subject.MEMBERSHIP }, //'org:membership:update',
    [OrgScopes.DELETE_ORG_MEMBERSHIPS]: { action: Action.DELETE, subject: Subject.MEMBERSHIP }, //'org:membership:delete',
    [OrgScopes.CREATE_ORG_MEMBERSHIPS]: { action: Action.CREATE, subject: Subject.MEMBERSHIP }, //'org:membership:create',
  }
  return checks[action]
}

// export class ApiPermission {
//   action: ApiAction
//   resource: ApiResource
//   ownId: any
//   ownType: any

//   constructor(action: ApiAction, resource: ApiResource, ownId?: any, ownType?: any) {
//     this.action = action
//     this.resource = resource
//     this.ownId = ownId
//     this.ownType = ownType
//   }

//   owned(entity: any, userId: number): boolean {
//     switch (this.ownType) {
//       case 'objectId':
//         return entity[this.ownId] === userId
//     }
//   }
// }

// const resource = ApiResource.USER // because controller or method relates to user
// const to = (action: ApiAction) => new ApiPermission(action, resource, 'id', 'objectId')
// // resource specific action like 'login-as' or 'approve-achievement-for'
// to(ApiAction.UPDATE)

// const roles = user.roles
// const permission = (action: string, owned: boolean): ac.Permission =>
//   this.access.can(roles)[action + (owned ? 'Own' : '')](intent.resource)

// own = intent.ownId ? intent.owned(request.body, user.id) : false

// request.body = permission(intent.action, own).filter(request.body)

// return permission(intent.action, own).granted

/**
 * Important note: in this grants you can define create, update and delete permissions on a attribute level.
 *
 * If you give someone create or delete with a * it would mean one can create that resource. If you substract
 * an attribute, you can still create a resource, but don't set that attribute.
 * If you don't give *, but just one attribute, he is only allowed to set this attribute on an existing resource,
 * but not e.g. update that attribute.
 *
 * E.g. with create resource "user": ["*", "!roles"] you can create a user but not set roles on it.
 * with create own resource "user": ["name"] you can on your own user, set a username, if there is none set yet.
 *
 * TODO: it seems the grants are not powerful enough to reflect more complex requirements, since you need to check
 * on each change of the permission, where this resource is checked in which scope. On the other hand I think permission
 * management is always very application specific, so it might be acceptable, to have some parts what is modifyable
 * controlled e.g. on the model level (timecreated), some part in the controller and some part in the grants.
 */

function getRulesFor(user: IUser, target: any): RawRule[] {
  const { role: { slug: role } = { slug: null }, id } = user
  const allRules: { [k: string]: RawRule[] } = {
    [Role.ACCOUNT_OWNER]: [
      { subject: Subject.USER, actions: Action.CRUD },
      { subject: Subject.PROJECT, actions: Action.MANAGE },
    ],
    [Role.ADMIN]: [
      { subject: Subject.USER, actions: [Action.CREATE, Action.READ] },
      target && {
        subject: Subject.USER,
        actions: [Action.UPDATE, Action.DELETE],
        conditions: { 'role.slug': { $ne: 'account_owner' } },
        reason: 'admins cannot manage account owners',
      },
      { subject: Subject.PROJECT, actions: Action.MANAGE },
    ],
    [Role.MEMBER]: [
      { subject: Subject.USER, actions: [Action.CREATE, Action.READ] },
      target && {
        subject: Subject.USER,
        actions: [Action.UPDATE, Action.DELETE],
        conditions: { id },
        reason: 'members cannot manage other accounts',
      },
      { subject: Subject.PROJECT, actions: Action.MANAGE },
    ],
  }
  if (role in allRules) {
    return allRules[role].filter(p => p)
  }
  return []
}

export function getAbility(user: IUser, subject: Subject | Record<string, any>) {
  const target = typeof subject == 'string' ? null : subject
  const rules = getRulesFor(user, target)
  // TODO add dynamic rules thgat are dependent of subject instance
  return new Ability(rules)
}

interface MEMBER {
  user: IUser
  action: Action
  subject: Subject | Record<string, any>
  field?: string
}

export function isAllowed(options: MEMBER) {
  const ability = getAbility(options.user, options.subject)
  return ability.can(options.action, options.subject, options.field)
}

/**
 * Convinience wrapper to retrieve permitted fields
 */
export function filter(ability: Ability, action: Action, subject: Record<string, any>) {
  const allProductFields = typeof subject === 'string' ? [] : Object.keys(subject.props)
  const allowedFields = permittedFieldsOf(ability, action, subject, {
    fieldsFrom: rule => rule.fields || allProductFields,
  })
  return pick(subject, ...allowedFields)
}

export async function can(
  user: IUser | string,
  action: ProjectScopes | ReportScopes | OrgScopes | UserScopes,
  target?: Subject | Record<string, any>,
) {
  let userObject: User | ApiKeyResponse | undefined = undefined
  // const isApiKey = false
  // const isAccessToken = false

  if (typeof user === 'object') {
    userObject = user as User
    //  if ((user as ApiKeyResponse).sub == Tokens.API_KEY) {
    //     isApiKey = true
    //   } else if ((user as AccessTokenResponse).sub == Tokens.ACCESS_TOKEN) {
    //     isAccessToken = true
    //   } else {
    //     userObject = user as User
    //   }
  } else {
    userObject = await User.query().findById(user as string)
  }
  if (!userObject || !userObject.id) throw Errors.RESOURCE_NOT_FOUND('user not found')

  // export function can(membership: Membership, subject: User, action: Action, options: Grant) {
  // First check if current role can create "ANY" (ANY > OWN)
  // if (!membership.user.active) {
  //   return false
  // }
  const abilityOptions = mapActionToAbilityParams(action)
  const ability = getAbility(userObject, target || abilityOptions.subject)

  // if (target && granted) {
  const granted = ability.can(abilityOptions.action, target || abilityOptions.subject, abilityOptions.field)
  // }
  return { granted }
}

export async function canOrThrow(
  user: IUser | string,
  action: ProjectScopes | ReportScopes | OrgScopes | UserScopes,
  target?: Subject | Record<string, any>,
) {
  let userObject: User | ApiKeyResponse | undefined = undefined
  // const isApiKey = false
  // const isAccessToken = false

  if (typeof user === 'object') {
    userObject = user as User
    //  if ((user as ApiKeyResponse).sub == Tokens.API_KEY) {
    //     isApiKey = true
    //   } else if ((user as AccessTokenResponse).sub == Tokens.ACCESS_TOKEN) {
    //     isAccessToken = true
    //   } else {
    //     userObject = user as User
    //   }
  } else {
    userObject = await User.query().findById(user as string)
  }
  if (!userObject || !userObject.id) throw Errors.RESOURCE_NOT_FOUND('user not found')

  const abilityOptions = mapActionToAbilityParams(action)
  const ability = getAbility(userObject, target || abilityOptions.subject)

  ForbiddenError.from(ability).throwUnlessCan(abilityOptions.action, target || abilityOptions.subject, abilityOptions.field)
}
