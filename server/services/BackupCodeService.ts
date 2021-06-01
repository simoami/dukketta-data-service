// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { BackupCode } from '@models/BackupCode'
import { PersistenceService } from './PersistenceService'
import { IBackupCodeService } from './IBackupCodeService'

@injectable()
export class BackupCodeService extends PersistenceService<BackupCode>
  implements IBackupCodeService {
  public model = BackupCode

  private randomInt = (min, max) => {
    if (max === undefined) {
      max = min
      min = 0
    }
    return Math.floor(Math.random() * (max - min + 1)) + min
  }

  /**
   * Create 2FA backup codes for user
   * @param count - Number of backup codes to create
   */
  createBackupCodes = async (userId: number, count = 1): Promise<BackupCode[]> => {
    const codes: Partial<BackupCode>[] = []
    for (const _ of Array.from(Array(count).keys())) {
      const code: Partial<BackupCode> = { code: this.randomInt(100000, 999999), userId }
      codes.push(code)
    }
    return await BackupCode.query().insert(codes)
  }

  /**
   * Update a backup code
   */
  updateBackupCode = async (backupCode: number, code: Record<string, any>): Promise<BackupCode> => {
    return await BackupCode.query().patchAndFetchById(backupCode, code)
  }

  /**
   * Delete a backup code
   */
  deleteBackupCode = async (backupCode: number): Promise<void> => {
    await BackupCode.query().deleteById(backupCode)
  }

  /**
   * Delete all backup codes of a user
   */
  deleteUserBackupCodes = async (userId: number): Promise<void> => {
    await BackupCode.query()
      .delete()
      .where('userId', userId)
  }

  /**
   * Get all backup codes of a user
   */
  getUserBackupCodes = async (userId: number): Promise<BackupCode[]> => {
    return await BackupCode.query().where('userId', userId)
  }

  /**
   * Get a specific backup code
   */
  getUserBackupCode = async (userId: number, backupCode: number): Promise<BackupCode> => {
    return await BackupCode.query().findOne({ userId, code: backupCode })
  }
}
