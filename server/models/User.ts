import { RelationMappings } from 'objection'
import { NotificationEmails } from '@lib/enums'
import { Role } from './Role'
import { BaseModel, mergeSchemas } from './BaseModel'
import { Identity } from './Identity'
import { Membership } from './Membership'

// interface with the same name as a class that is in the same file
// https://www.typescriptlang.org/docs/handbook/declaration-merging.html
// class/interface merging will automatically merge the interface properties with the class by the same name.

export interface User {
  readonly id: number
  name: string
  username: string
  password?: string
  twoFactorEnabled?: boolean
  twoFactorSecret?: string
  primaryEmail: number
  lastLogin?: string
  lockoutSince?: string
  accessFailedCount: number
  active: boolean
  title?: string
  phone?: string
  language?: string
  countryCode?: string
  timezone?: string
  profilePicture?: string
  notificationEmails?: NotificationEmails
  checkLocationOnLogin?: boolean
  sortOrder: number
  identities?: Identity[]
  memberships?: Membership[]
  currentMembership?: Membership
  role?: Role

  // email is only used for JWT
  // email?: string
}

export class User extends BaseModel {
  public static LIMIT_DEFAULT = 10
  public static tableName = 'users'
  public static searchFields = ['name', 'username', 'email']
  public static SORT_ORDER = [
    { field: 'sortOrder', order: 'asc' },
    { field: 'createdAt', order: 'desc' },
  ]
  public static hidden = ['password', 'twoFactorSecret']
  public static softDeletes = true
  public static virtualAttributes = ['nickname']
  static hashedFields: (keyof User)[] = ['primaryEmail']

  public static jsonSchema = mergeSchemas(BaseModel.jsonSchema, {
    required: ['name', 'username'],

    properties: {
      name: { type: 'string', maxLength: 255 },
      username: { type: 'string', maxLength: 128 },
      // email: { type: 'string', maxLength: 128 },
      // emailVerified: { type: 'boolean', default: false },
      password: { type: 'string', maxLength: 255 },
      primaryEmail: { type: 'integer' },
      twoFactorEnabled: { type: 'boolean', default: false },
      twoFactorSecret: { type: 'string', maxLength: 255 },
      lastLogin: { type: ['string', null], format: 'date-time' },
      lockoutSince: { type: ['string', null], format: 'date-time' },
      accessFailedCount: { type: 'integer', default: 0 },
      active: { type: 'boolean', default: true },
      title: { type: 'string', maxLength: 128 },
      phone: { type: 'string', maxLength: 128 },
      language: { type: ['string', null], default: 'en-us' },
      countryCode: { type: 'string', default: 'us' },
      timezone: { type: 'string', default: 'America/New_York' },
      profilePicture: { type: ['string', null] },
      notificationEmails: { type: 'number', default: NotificationEmails.GENERAL },
      checkLocationOnLogin: { type: 'boolean', default: false },
      sortOrder: { type: 'integer', minimum: 0, default: 0 },
    },
  })

  public static relationMappings: RelationMappings = {
    emails: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Email',
      join: {
        from: 'users.id',
        to: 'emails.userId',
      },
    },
    identities: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Identity',
      join: {
        from: 'users.id',
        to: 'identities.userId',
      },
    },
    memberships: {
      relation: BaseModel.HasManyRelation,
      modelClass: 'Membership',
      join: {
        from: 'users.id',
        to: 'memberships.userId',
      },
    },
    role: {
      relation: BaseModel.HasOneThroughRelation,
      modelClass: 'Membership',
      join: {
        from: 'users.id',
        through: {
          from: 'memberships.userId',
          to: 'memberships.roleId',
        },
        to: 'roles.id',
      },
    },
  }

  public $addCurrentMembership(organizationId) {
    if (organizationId) {
      this.currentMembership = (this.memberships || []).find(
        m => m.organization.id === organizationId,
      )
    }
    return this
  }

  public get nickname() {
    return (this.name || '').split(' ')[0]
  }

  // name: string
  // // nickname: string
  // username: string
  // password?: string
  // twoFactorEnabled?: boolean
  // twoFactorSecret?: string
  // primaryEmail: number
  // lastLogin?: string
  // lockoutSince?: string
  // accessFailedCount: number
  // active: boolean
  // title?: string
  // phone?: string
  // language?: string
  // countryCode?: string
  // timezone?: string
  // profilePicture?: string
  // notificationEmails?: NotificationEmails
  // checkLocationOnLogin?: boolean
  // sortOrder: number
  // identities?: Identity[]
  // memberships?: Membership[]
  // currentMembership?: Membership
  // role?: Role
}
