import { Ability, RawRule, createAliasResolver } from '@casl/ability'
import { permittedFieldsOf } from '@casl/ability/extra'
import { Membership } from '@models/Membership'
import { Organization } from '@models/Organization'
// import { User as UserModel } from '@models/User'
import { IMembershipService } from '@services/IMembershipService'
import { OrgScopes, UserScopes, ProjectScopes, MembershipRole, ProjectVisibility } from './enums'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'
import { pick, isApiKeyResponse } from './common'
import { Errors } from './errors'
import { ApiKeyResponse } from './jwt'

const membershipService = container.get<IMembershipService>(TYPES.MembershipService)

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
  TRANSFER = 'transfer',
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

interface User {
  id: number
  membershipId: number
  organizationId: number
  role: string
}

/**
 * function that takes an action assessment and returns corresponding props for ability checks
 * @param action the requested action
 */
export function mapActionToAbilityParams(
  action: ProjectScopes | OrgScopes | UserScopes,
): IActionRule {
  const checks: Dict<IActionRule> = {
    // 'module:projects': { action: Action.READ, subject: Subject.PROJECT },
    // 'module:flows': { action: Action.READ, subject: Subject.FLOW },
    // 'module:reports': { action: Action.READ, subject: Subject.REPORT },
    // 'module:account': { action: Action.READ, subject: Subject.ACCOUNT_SETTINGS },
    [ProjectScopes.CREATE_PROJECTS]: { action: Action.CREATE, subject: Subject.PROJECT },
    [ProjectScopes.READ_PROJECTS]: { action: Action.READ, subject: Subject.PROJECT },
    [ProjectScopes.UPDATE_PROJECTS]: { action: Action.UPDATE, subject: Subject.PROJECT },
    [ProjectScopes.DELETE_PROJECTS]: { action: Action.DELETE, subject: Subject.PROJECT },
    [ProjectScopes.EXPORT_PROJECTS]: { action: Action.EXPORT, subject: Subject.PROJECT },
    [ProjectScopes.TRANSFER_PROJECTS]: { action: Action.TRANSFER, subject: Subject.PROJECT },
    [ProjectScopes.READ_REPORTS]: { action: Action.READ, subject: Subject.PROJECT },
    [ProjectScopes.EXPORT_REPORTS]: { action: Action.EXPORT, subject: Subject.PROJECT },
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

function getPoliciesForUser(user: User): RawRule[] {
  const allRules: { [k: string]: RawRule[] } = {
    [Role.ACCOUNT_OWNER]: [
      // MEMBERSHIPS
      { subject: Subject.MEMBERSHIP, action: Action.CREATE },
      {
        subject: Subject.MEMBERSHIP,
        action: [Action.READ, Action.UPDATE],
        conditions: { organizationId: user.organizationId },
      },
      {
        subject: Subject.MEMBERSHIP,
        action: Action.DELETE,
        conditions: {
          'role.slug': { $ne: 'account_owner' },
          userId: { $ne: user.id },
          organizationId: user.organizationId,
        },
        reason: 'cannot delete account owners',
      },
      // ORGANIZATIONS
      { subject: Subject.ORGANIZATION, action: Action.CREATE },
      {
        subject: Subject.ORGANIZATION,
        action: [Action.READ, Action.UPDATE, Action.DELETE],
        conditions: { id: user.organizationId },
      },
      // API KEYS
      {
        subject: Subject.API_KEY,
        action: Action.CRUD,
        conditions: { organizationId: user.organizationId },
      },
      // PROJECTS
      {
        subject: Subject.PROJECT,
        action: Action.MANAGE,
        conditions: {
          visibility: { $ne: ProjectVisibility.PRIVATE },
        },
      },
      {
        subject: Subject.PROJECT,
        action: Action.MANAGE,
        conditions: {
          projectMemberships: {
            $elemMatch: { 'role.slug': 'project_owner', membershipId: user.membershipId },
          },
        },
      },
    ],
    [Role.ADMIN]: [
      // MEMBERSHIPS
      { subject: Subject.MEMBERSHIP, action: Action.CREATE },
      {
        subject: Subject.MEMBERSHIP,
        action: Action.READ,
        conditions: { organizationId: user.organizationId },
      },
      {
        subject: Subject.MEMBERSHIP,
        action: [Action.UPDATE, Action.DELETE],
        conditions: { 'role.slug': { $ne: 'account_owner' }, organizationId: user.organizationId },
        reason: 'cannot update or delete account owners',
      },
      // ORGANIZATIONS
      {
        subject: Subject.ORGANIZATION,
        action: [Action.READ, Action.UPDATE],
        conditions: { id: user.organizationId },
      },
      // API KEYS
      {
        subject: Subject.API_KEY,
        action: Action.CRUD,
        conditions: { organizationId: user.organizationId },
      },
      // PROJECTS
      {
        subject: Subject.PROJECT,
        action: Action.MANAGE,
        conditions: {
          visibility: { $ne: ProjectVisibility.PRIVATE },
        },
      },
      {
        subject: Subject.PROJECT,
        action: Action.MANAGE,
        conditions: {
          projectMemberships: {
            $elemMatch: { 'role.slug': 'project_owner', membershipId: user.membershipId },
          },
        },
      },
    ],
    [Role.MEMBER]: [
      // MEMBERSHIPS
      // add rules specific to target instances
      {
        subject: Subject.MEMBERSHIP,
        action: Action.DELETE,
        conditions: { userId: user.id },
        reason: 'members cannot manage other accounts',
      },
      // ORGANIZATIONS - no access
      // API KEYS - no access
      // PROJECTS
      { subject: Subject.PROJECT, action: Action.CREATE },
      {
        subject: Subject.PROJECT,
        action: [Action.MANAGE],
        conditions: {
          projectMemberships: {
            $elemMatch: { 'role.slug': 'project_owner', membershipId: user.membershipId },
          },
        },
      },
      {
        subject: Subject.PROJECT,
        action: [Action.READ, Action.EXPORT],
        conditions: {
          visibility: ProjectVisibility.COLLABORATORS,
          projectMemberships: {
            $elemMatch: {
              'role.slug': { $in: ['collaborator', 'observer'] },
              membershipId: user.membershipId,
            },
          },
        },
      },
      {
        subject: Subject.PROJECT,
        action: [Action.READ, Action.UPDATE, Action.EXPORT],
        conditions: {
          visibility: ProjectVisibility.TEAM,
        },
      },
      {
        subject: Subject.PROJECT,
        action: Action.UPDATE,
        conditions: {
          visibility: ProjectVisibility.COLLABORATORS,
          projectMemberships: {
            $elemMatch: { 'role.slug': 'collaborator', membershipId: user.membershipId },
          },
        },
      },
    ],
  }
  if (user.role in allRules) {
    // NOTE filter(p=> p) to remove falsy values from rules array
    return allRules[user.role].filter(p => p)
  }
  return []
}

export function getAbility(user: User) {
  const rules = getPoliciesForUser(user)
  const resolveAction = createAliasResolver({
    crud: ['create', 'read', 'update', 'delete'],
  })
  const options: any = {
    resolveAction,
  }
  return new Ability(rules, options)
}

/**
 * Convenience wrapper to retrieve permitted fields
 */
export function filter(ability: Ability, action: Action, subject: Record<string, any>) {
  const allProductFields = typeof subject === 'string' ? [] : Object.keys(subject.props)
  const allowedFields = permittedFieldsOf(ability, action, subject, {
    fieldsFrom: rule => rule.fields || allProductFields,
  })
  return pick(subject, ...allowedFields)
}

class BasePolicy {
  protected _granted = false
  protected inverted = false
  protected organizationId: number
  // used to chain async api methods
  protected promiseChain: Promise<any> = Promise.resolve()
  get granted() {
    return this.promiseChain.then(() => this._granted)
  }
  orThrow() {
    return this.promiseChain.then(() => {
      if (!this._granted) throw Errors.FORBIDDEN()
    })
  }
  of(organizationId: number | Organization) {
    const id =
      organizationId && typeof organizationId === 'object'
        ? organizationId.id
        : (organizationId as number)
    this.organizationId = id
    return this
  }
}

export class ApiKeyPolicy extends BasePolicy {
  private apiKey: ApiKeyResponse
  constructor(apiKey: ApiKeyResponse) {
    super()
    this.apiKey = apiKey
  }
  access(
    action: ProjectScopes | OrgScopes | UserScopes,
    target?: Subject | Record<string, any>,
  ): ApiKeyPolicy {
    if (!this.apiKey) {
      this._granted = false
      return this
    }
    this.promiseChain = this.promiseChain.then(() => {
      if (this.organizationId) {
        // check if apiKey org matches the one specified: `.of(organizationId)`
        if (this.organizationId !== this.apiKey.organizationId) {
          this._granted = false
          return
        }
        // check if apiKey org matches the one of the target object
        if (target && typeof target === 'object') {
          const organizationId = (target as Record<string, any>).organizationId
          if (organizationId && this.organizationId !== organizationId) {
            this._granted = false
            return
          }
        }
      }
      // TODO ensure api key is active
      const permissions = this.apiKey.scopes.split(',')
      this._granted = permissions.includes(action)
    })
    return this
  }
}

type GetMembershipFn = (organizationId: number) => Promise<Membership>
export class RolePolicy extends BasePolicy {
  private user: number
  private getMembershipFn: GetMembershipFn

  constructor(user?: number, getMembershipFn?: GetMembershipFn) {
    super()
    this.getMembershipFn = getMembershipFn
    this.user = user
  }
  access(
    action: ProjectScopes | OrgScopes | UserScopes,
    target?: Subject | Record<string, any>,
  ): RolePolicy {
    if (!this.user || !this.getMembershipFn) {
      this._granted = false
      return this
    }
    this.promiseChain = this.promiseChain
      .then(() => this.getMembershipFn(this.organizationId))
      .then(membership => {
        if (!membership || !membership.accepted)
          throw Errors.RESOURCE_NOT_FOUND('membership-not-found')
        const role = membership.role.slug as MembershipRole
        const abilityOptions = mapActionToAbilityParams(action)
        const user = {
          id: this.user,
          membershipId: membership.id,
          organizationId: membership.organizationId,
          role,
        }
        const ability = getAbility(user)
        // if (target && granted) {
        this._granted = ability[this.inverted ? 'cannot' : 'can'](
          abilityOptions.action,
          target || abilityOptions.subject,
          abilityOptions.field,
        )
        // }
      })
    return this
  }
}

export function can(userOrToken: number | User | ApiKeyResponse) {
  if (!userOrToken) throw Errors.AUTH_INVALID_TOKEN('unauthenticated')
  if (isApiKeyResponse(userOrToken)) {
    return new ApiKeyPolicy(userOrToken as ApiKeyResponse)
  }
  const userId =
    userOrToken && typeof userOrToken === 'object' ? userOrToken.id : (userOrToken as number)
  const getMembership = async organizationId =>
    membershipService.getMembershipForUserOrganization(userId, organizationId)
  return new RolePolicy(userId, getMembership)
}
