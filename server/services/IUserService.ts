import { User } from '@models/User'
import { BackupCode } from '@models/BackupCode'
import { IPersistenceService } from './IPersistenceService'

export interface IUserService extends IPersistenceService<User> {
  model: any
  getProfile: (id: number) => Promise<User>
  updateUser: (id: number, user: Partial<User>) => Promise<void>
  userExists: (usernameOrEmail: string) => Promise<boolean>
  getUserByUsernameOrEmail: (usernameOrEmail: string) => Promise<User>
  /**
   * Get the details of a user by their email
   */
  getUserByEmail: (email: string) => Promise<User>
  /**
   * Get the details of a user by their username
   */
  getUserByUsername: (username: string) => Promise<User>
  getIdFromUsername: (username: string, tokenUserId: number) => Promise<number>
  createUser: (user: Record<string, any>, email: string) => Promise<User>
  /**
   * Change the password of the user identified by id
   * @param {String} id The user id
   * @param {String} oldPassword The existing password in plain text
   * @param {String} newPassword The new password to set
   *
   */
  changePassword: (id: number, oldPassword: string, newPassword: string) => Promise<any>
  setPassword: (userOrId: number | User, password: string) => Promise<any>
  enable2FA: (userId: number) => Promise<{ qrCode: string; secret: string }>
  verify2FA: (userId: number, verificationCode: number) => Promise<void>
  disable2FA: (userId: number) => Promise<void>
  getBackupCodes: (userId: number) => Promise<BackupCode[]>
  regenerateBackupCodes: (userId: number) => Promise<BackupCode[]>
}
