import { Domain } from '@models/Domain'
import { IPersistenceService } from './IPersistenceService'

export interface IDomainService extends IPersistenceService<Domain> {
  /**
   * Get a list of domains for an organization
   */
  getOrganizationDomains: (organizationId: number) => Promise<Domain[]>
  /**
   * Get a domain
   */
  getDomain: (organizationId: number, domainId: number) => Promise<Domain>
  /**
   * Get a domain by name
   */
  getDomainByName: (domain: string) => Promise<Domain>
}
