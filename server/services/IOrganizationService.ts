import { Organization } from '@models/Organization'
import { IPersistenceService } from './IPersistenceService'

export interface IOrganizationService extends IPersistenceService<Organization> {
  /**
   * Get all organizations that the user belongs to
   */
  getOrganizationsByUser: (userId: any) => Promise<Organization[]>
  /**
   * Check Organization exists
   */
  checkOrganizationExists: (subdomain: any) => Promise<boolean>

  getIdBySubdomain: (id: string) => Promise<number>

  createOrganization: (userId: number, data: Partial<Organization>) => Promise<Organization>
  patchOrganization: (id: number, data: Partial<Organization>) => Promise<Organization>
  deleteOrganization: (id: number) => Promise<void>
}
