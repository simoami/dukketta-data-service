import { AccessControl, Permission } from 'accesscontrol'
import jsonata from 'jsonata'
import { Membership } from '@models/Membership'
import { OrgScopes, UserScopes, ProjectScopes, ReportScopes } from './enums'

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
}

export enum Role {
  PUBLIC = 'public',
  MEMBER = 'member',
  ADMIN = 'admin',
  ACCOUNT_OWNER = 'account_owner',
}

export enum Resource {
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
}

interface IPermissionQuery {
  role: Role | Role[]
  action: Action
  resource: Resource
  attributes?: string
  own?: boolean
}

// export type GrantAction =
//   | 'create'
//   | 'create:any'
//   | 'create:own'
//   | 'update'
//   | 'update:own'
//   | 'update:any'
//   | 'read'
//   | 'read:own'
//   | 'read:any'
//   | 'delete'
//   | 'delete:own'
//   | 'delete:any'

// export interface GrantOptions {
//   [role: string]: { [k: string]: { [action: string]: string[] } }
// }
export interface IGrantOption {
  role: string
  action: string
  resource: string
  attributes: string[]
}

interface IActionRule {
  action: Action
  resource: Resource
  field?: string
}

/**
 * function that takes an action assessment and returns corresponding props for ability checks
 * @param action the requested action
 */
export function mapActionToGrant(action: ProjectScopes | ReportScopes | OrgScopes | UserScopes): IActionRule {
  const checks: Dict<IActionRule> = {
    // 'module:projects': { action: Action.READ, subject: Resource.PROJECT },
    // 'module:flows': { action: Action.READ, subject: Resource.FLOW },
    // 'module:reports': { action: Action.READ, subject: Resource.REPORT },
    // 'module:account': { action: Action.READ, subject: Resource.ACCOUNT_SETTINGS },
    [ProjectScopes.CREATE_PROJECTS]: { action: Action.CREATE, resource: Resource.PROJECT },
    [ProjectScopes.READ_PROJECTS]: { action: Action.READ, resource: Resource.PROJECT },
    [ProjectScopes.UPDATE_PROJECTS]: { action: Action.UPDATE, resource: Resource.PROJECT },
    [ProjectScopes.DELETE_PROJECTS]: { action: Action.DELETE, resource: Resource.PROJECT },
    [ProjectScopes.SHARE_PROJECTS]: { action: Action.EXPORT, resource: Resource.PROJECT },
    [ReportScopes.READ_REPORTS]: { action: Action.READ, resource: Resource.REPORT },
    [ReportScopes.EXPORT_REPORTS]: { action: Action.EXPORT, resource: Resource.REPORT },
    // 'users:manage': { action: Action.UPDATE, subject: Resource.USER },
    // 'account:settings:manage': { action: Action.CREATE, subject: Resource.ACCOUNT_SETTINGS },
    // 'organizations:subscription:manage': { action: Action.UPDATE, subject: Resource.ACCOUNT_SUBSCRIPTION },
    [UserScopes.READ_USER]: { action: Action.READ, resource: Resource.USER },
    [UserScopes.UPDATE_USER]: { action: Action.UPDATE, resource: Resource.USER },
    [UserScopes.CHANGE_PASSWORD]: {
      action: Action.UPDATE,
      resource: Resource.USER,
      // field: 'password',
    },
    [UserScopes.DELETE_USER]: { action: Action.DELETE, resource: Resource.USER },
    [UserScopes.READ_USER_MEMBERSHIPS]: { action: Action.READ, resource: Resource.MEMBERSHIP },
    [UserScopes.ENABLE_USER_2FA]: {
      action: Action.UPDATE,
      resource: Resource.USER,
      // field: 'twoFactorEnabled',
    },
    [UserScopes.DISABLE_USER_2FA]: {
      action: Action.UPDATE,
      resource: Resource.USER,
      // field: 'twoFactorEnabled',
    },
    [UserScopes.READ_USER_BACKUP_CODES]: { action: Action.READ, resource: Resource.BACKUP_CODE },
    [UserScopes.REGENERATE_USER_BACKUP_CODES]: {
      action: Action.UPDATE,
      resource: Resource.BACKUP_CODE,
    },
    [UserScopes.CREATE_USER_ACCESS_TOKENS]: {
      action: Action.CREATE,
      resource: Resource.ACCESS_TOKEN,
    },
    [UserScopes.READ_USER_ACCESS_TOKENS]: { action: Action.READ, resource: Resource.ACCESS_TOKEN },
    [UserScopes.UPDATE_USER_ACCESS_TOKENS]: {
      action: Action.UPDATE,
      resource: Resource.ACCESS_TOKEN,
    },
    [UserScopes.DELETE_USER_ACCESS_TOKENS]: {
      action: Action.DELETE,
      resource: Resource.ACCESS_TOKEN,
    },
    [UserScopes.CREATE_USER_EMAILS]: { action: Action.CREATE, resource: Resource.EMAIL },
    [UserScopes.READ_USER_EMAILS]: { action: Action.READ, resource: Resource.EMAIL },
    [UserScopes.DELETE_USER_EMAILS]: { action: Action.DELETE, resource: Resource.EMAIL },
    [UserScopes.RESEND_USER_EMAIL_VERIFICATION]: {
      action: Action.RESEND_VERIFICATION,
      resource: Resource.EMAIL,
    },
    [UserScopes.CREATE_USER_IDENTITY]: { action: Action.CREATE, resource: Resource.IDENTITY },
    [UserScopes.READ_USER_IDENTITY]: { action: Action.READ, resource: Resource.IDENTITY },
    [UserScopes.DELETE_USER_IDENTITY]: { action: Action.DELETE, resource: Resource.IDENTITY },
    [OrgScopes.READ_ORG]: { action: Action.READ, resource: Resource.ORGANIZATION }, //'org:read',
    [OrgScopes.UPDATE_ORG]: { action: Action.UPDATE, resource: Resource.ORGANIZATION }, //'org:update',
    [OrgScopes.DELETE_ORG]: { action: Action.DELETE, resource: Resource.ORGANIZATION }, //'org:delete',
    [OrgScopes.READ_ORG_BILLING]: { action: Action.READ, resource: Resource.ORGANIZATION }, //'org:billing:read',
    [OrgScopes.UPDATE_ORG_BILLING]: { action: Action.UPDATE, resource: Resource.BILLING }, //'org:billing:update',
    [OrgScopes.READ_ORG_INVOICES]: { action: Action.READ, resource: Resource.INVOICE }, //'org:invoices:read',
    [OrgScopes.READ_ORG_SOURCES]: { action: Action.READ, resource: Resource.PAYMENT_SOURCE }, //'org:sources:read',
    [OrgScopes.CREATE_ORG_SOURCES]: { action: Action.CREATE, resource: Resource.PAYMENT_SOURCE }, //'org:sources:create',
    [OrgScopes.UPDATE_ORG_SOURCES]: { action: Action.UPDATE, resource: Resource.PAYMENT_SOURCE }, //'org:sources:update',
    [OrgScopes.DELETE_ORG_SOURCES]: { action: Action.DELETE, resource: Resource.PAYMENT_SOURCE }, //'org:sources:delete',
    [OrgScopes.READ_ORG_SUBSCRIPTIONS]: { action: Action.READ, resource: Resource.SUBSCRIPTION }, //'org:subscriptions:read',
    [OrgScopes.UPDATE_ORG_SUBSCRIPTIONS]: {
      action: Action.UPDATE,
      resource: Resource.SUBSCRIPTION,
    }, //'org:subscriptions:update',
    [OrgScopes.CREATE_ORG_SUBSCRIPTIONS]: {
      action: Action.CREATE,
      resource: Resource.SUBSCRIPTION,
    }, //'org:subscriptions:create',
    [OrgScopes.READ_ORG_PLANS]: { action: Action.READ, resource: Resource.PLAN }, //'org:plans:read',
    [OrgScopes.READ_ORG_API_KEYS]: { action: Action.READ, resource: Resource.API_KEY }, //'org:api-key:read',
    [OrgScopes.READ_ORG_API_KEY_LOGS]: { action: Action.READ, resource: Resource.API_KEY_LOG }, //'org:api-key-logs:read',
    [OrgScopes.UPDATE_ORG_API_KEYS]: { action: Action.UPDATE, resource: Resource.API_KEY }, //'org:api-key:update',
    [OrgScopes.DELETE_ORG_API_KEYS]: { action: Action.DELETE, resource: Resource.API_KEY }, //'org:api-key:delete',
    [OrgScopes.CREATE_ORG_API_KEYS]: { action: Action.CREATE, resource: Resource.API_KEY }, //'org:api-key:create',
    [OrgScopes.READ_ORG_DOMAINS]: { action: Action.READ, resource: Resource.DOMAIN }, //'org:domain:read',
    [OrgScopes.UPDATE_ORG_DOMAINS]: { action: Action.UPDATE, resource: Resource.DOMAIN }, //'org:domain:update',
    [OrgScopes.DELETE_ORG_DOMAINS]: { action: Action.DELETE, resource: Resource.DOMAIN }, //'org:domain:delete',
    [OrgScopes.CREATE_ORG_DOMAINS]: { action: Action.CREATE, resource: Resource.DOMAIN }, //'org:domain:create',
    [OrgScopes.VERIFY_ORG_DOMAINS]: { action: Action.VERIFY, resource: Resource.DOMAIN }, //'org:domain:verify',
    [OrgScopes.READ_ORG_WEBHOOKS]: { action: Action.READ, resource: Resource.WEBHOOK }, //'org:webhook:read',
    [OrgScopes.UPDATE_ORG_WEBHOOKS]: { action: Action.UPDATE, resource: Resource.WEBHOOK }, //'org:webhook:update',
    [OrgScopes.DELETE_ORG_WEBHOOKS]: { action: Action.DELETE, resource: Resource.WEBHOOK }, //'org:webhook:delete',
    [OrgScopes.CREATE_ORG_WEBHOOKS]: { action: Action.CREATE, resource: Resource.WEBHOOK }, //'org:webhook:create',
    [OrgScopes.READ_ORG_MEMBERSHIPS]: { action: Action.READ, resource: Resource.MEMBERSHIP }, //'org:membership:read',
    [OrgScopes.UPDATE_ORG_MEMBERSHIPS]: { action: Action.UPDATE, resource: Resource.MEMBERSHIP }, //'org:membership:update',
    [OrgScopes.DELETE_ORG_MEMBERSHIPS]: { action: Action.DELETE, resource: Resource.MEMBERSHIP }, //'org:membership:delete',
    [OrgScopes.CREATE_ORG_MEMBERSHIPS]: { action: Action.CREATE, resource: Resource.MEMBERSHIP }, //'org:membership:create',
  }
  return checks[action]
}
// interface IActionResource {
//   action: ApiAction
//   resource: ApiResource
// }

// export const mapPermissionToAction = (perm: string): IActionResource => {
//   const map: Dict<IActionResource> = {
//     'projects:create': { action: ApiAction.CREATE, resource: ApiResource.PROJECT },
//     'projects:view': { action: ApiAction.READ, resource: ApiResource.PROJECT },
//     'projects:edit': { action: ApiAction.UPDATE, resource: ApiResource.PROJECT },
//     'projects:delete': { action: ApiAction.DELETE, resource: ApiResource.PROJECT },
//     'projects:share': { action: ApiAction.CREATE, resource: ApiResource.PROJECT_EXPORT },
//     'reports:view': { action: ApiAction.READ, resource: ApiResource.REPORT },
//     'reports:export': { action: ApiAction.CREATE, resource: ApiResource.REPORT_EXPORT },
//     'users:manage': { action: ApiAction.UPDATE, resource: ApiResource.USER },
//     'account:settings:manage': { action: ApiAction.CREATE, resource: ApiResource.ACCOUNT_SETTINGS },
//     'organizations:subscription:manage': {
//       action: ApiAction.UPDATE,
//       resource: ApiResource.ACCOUNT_SUBSCRIPTION,
//     },
//     'module:projects': { action: ApiAction.READ, resource: ApiResource.PROJECT },
//     'module:flows': { action: ApiAction.READ, resource: ApiResource.FLOW },
//     'module:reports': { action: ApiAction.READ, resource: ApiResource.REPORT },
//     'module:account': { action: ApiAction.READ, resource: ApiResource.ACCOUNT_SETTINGS },
//   }
//   return map[perm]
// }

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
function getGrants(): IGrantOption[] {
  // tslint:disable:object-literal-sort-keys
  const userFields = ['name', 'username', 'primaryEmail', 'title', 'phone', 'language']
  return [
    {
      role: Role.ACCOUNT_OWNER,
      resource: Resource.USER,
      action: 'create:any',
      attributes: [...userFields, 'password'],
    },
    {
      role: Role.ACCOUNT_OWNER,
      resource: Resource.USER,
      action: 'read:any',
      attributes: ['*', '!password'],
    },
    {
      role: Role.ACCOUNT_OWNER,
      resource: Resource.USER,
      action: 'update:any',
      attributes: ['*', '!password'],
    },
    { role: Role.ACCOUNT_OWNER, resource: Resource.USER, action: 'delete:any', attributes: ['*'] },
    {
      role: Role.ACCOUNT_OWNER,
      resource: Resource.PROJECT,
      action: 'create:any',
      attributes: ['*'],
    },
    { role: Role.ACCOUNT_OWNER, resource: Resource.PROJECT, action: 'read:any', attributes: ['*'] },
    {
      role: Role.ACCOUNT_OWNER,
      resource: Resource.PROJECT,
      action: 'update:any',
      attributes: ['*'],
    },
    {
      role: Role.ACCOUNT_OWNER,
      resource: Resource.PROJECT,
      action: 'delete:any',
      attributes: ['*'],
    },
    {
      role: Role.ADMIN,
      resource: Resource.USER,
      action: 'create:any',
      attributes: [...userFields, 'password'],
    },
    {
      role: Role.ADMIN,
      resource: Resource.USER,
      action: 'read:any',
      attributes: ['*', '!password'],
    },
    {
      role: Role.ADMIN,
      resource: Resource.USER,
      action: 'update:any',
      attributes: ['where:role.slug != "account_owner"'],
    }, // TODO disallow update of owner account
    {
      role: Role.ADMIN,
      resource: Resource.USER,
      action: 'delete:any',
      attributes: ['where:role.slug != "account_owner"'],
    },
    { role: Role.ADMIN, resource: Resource.PROJECT, action: 'create:any', attributes: ['*'] },
    { role: Role.ADMIN, resource: Resource.PROJECT, action: 'read:any', attributes: ['*'] },
    { role: Role.ADMIN, resource: Resource.PROJECT, action: 'update:any', attributes: ['*'] },
    { role: Role.ADMIN, resource: Resource.PROJECT, action: 'delete:any', attributes: ['*'] },
    {
      role: Role.MEMBER,
      resource: Resource.USER,
      action: 'create:any',
      attributes: [...userFields, 'password'],
    },
    {
      role: Role.MEMBER,
      resource: Resource.USER,
      action: 'read:any',
      attributes: ['*', '!password'],
    },
    {
      role: Role.MEMBER,
      resource: Resource.USER,
      action: 'update:own',
      attributes: [...userFields],
    },
    { role: Role.MEMBER, resource: Resource.USER, action: 'delete:own', attributes: ['*'] },
    { role: Role.MEMBER, resource: Resource.PROJECT, action: 'create:any', attributes: ['*'] },
    { role: Role.MEMBER, resource: Resource.PROJECT, action: 'read:own', attributes: ['*'] },
    { role: Role.MEMBER, resource: Resource.PROJECT, action: 'update:own', attributes: ['*'] },
    { role: Role.MEMBER, resource: Resource.PROJECT, action: 'delete:own', attributes: ['*'] },
  ]
  // {
  //   [Role.ACCOUNT_OWNER]: {
  //     [Resource.USER]: {
  //       'create:any': [...userFields, 'password'],
  //       'read:any': ['*', '!password'],
  //       'update:any': userFields,
  //       'delete:any': ['*'],
  //     },
  //     [Resource.PROJECT]: {
  //       'create:any': ['*'],
  //       'read:any': ['*'],
  //       'update:any': ['*'],
  //       'delete:any': ['*'],
  //     },
  //   },
  //   [Role.ADMIN]: {
  //     [Resource.USER]: {
  //       'create:any': [...userFields, 'password'],
  //       'read:any': ['*', '!password'],
  //       // TODO disallow update of owner account
  //       'update:any': userFields,
  //       'delete:any': ['*'],
  //     },
  //     [Resource.PROJECT]: {
  //       'create:any': ['*'],
  //       'read:any': ['*'],
  //       'update:any': ['*'],
  //       'delete:any': ['*'],
  //     },
  //   },
  //   [Role.MEMBER]: {
  //     [Resource.USER]: {
  //       'create:any': [...userFields, 'password'],
  //       'read:any': ['*', '!password'],
  //       'update:own': userFields,
  //       'delete:own': ['*'],
  //     },
  //     [Resource.PROJECT]: {
  //       'create:any': ['*'],
  //       'read:own': ['*'],
  //       'update:own': ['*'],
  //       'delete:own': ['*'],
  //     },
  //   },
  // }
}

export function getPermission(options: IPermissionQuery) {
  if (!options || !options.resource || !options.action) {
    throw new Error('resource and action are required for permission checks')
  }
  const query = acl().can(options.role)
  switch (options.action) {
    case 'create':
      return options.own ? query.createOwn(options.resource) : query.create(options.resource)
    case 'read':
      return options.own ? query.readOwn(options.resource) : query.read(options.resource)
    case 'update':
      return options.own ? query.updateOwn(options.resource) : query.update(options.resource)
    case 'delete':
      return options.own ? query.deleteOwn(options.resource) : query.delete(options.resource)
    default:
      throw new Error(`action is no valid option: ${options.action}`)
  }
}

export function isAllowed(options: IPermissionQuery) {
  return getPermission(options).granted
}

/**
 * Convinience wrapper for permission.filter and id.toString();
 */
export function filter(permission: Permission, data: any) {
  return permission.filter(data)
}

function createAccessControl(): AccessControl {
  // const grants: AccessControlGrant[] = await this.MAccessControlSvc.getGrants();
  const grants = getGrants()
  const createdAc = new AccessControl(grants)
  createdAc.extendRole(Role.ADMIN, Role.MEMBER).extendRole(Role.ACCOUNT_OWNER, Role.ADMIN)
  return createdAc
}

let acInstance: AccessControl
function acl(): AccessControl {
  if (!acInstance) {
    acInstance = createAccessControl()
  }
  return acInstance
}

export function can(membership: Membership, action: ProjectScopes | ReportScopes | OrgScopes | UserScopes, target?: Membership) {
  const grantObject = mapActionToGrant(action)

  // First check if current role can create "ANY" (ANY > OWN)
  const role = membership.role.slug as Role
  // First check for permission for any
  let permission = getPermission({
    role,
    action: grantObject.action,
    resource: grantObject.resource,
  })

  // if not granted, check if current role can create "OWN" relation:
  if (target) {
    if (!permission.granted) {
      // Determine whether the implied resource is "owned" by the current user.
      const own = !!(target && target.userId === membership.userId)
      if (own) {
        permission = getPermission({
          role,
          action: grantObject.action,
          resource: grantObject.resource,
          own: true,
        })
      }
    }
    if (permission.granted) {
      const where = (permission.attributes || []).filter(a => a.includes('where:')).pop()
      if (where) {
        const expression = jsonata(where.substr(6))
        const result = expression.evaluate(target) // returns 24
        if (!result) {
          return {
            ...permission,
            filter: permission.filter,
            granted: false,
          }
        }
      }
    }
  }
  return permission
}
