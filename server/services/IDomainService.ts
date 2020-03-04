import { Domain } from '@models/Domain'
import { IPersistenceService } from './IPersistenceService'

export interface IDomainService extends IPersistenceService<Domain> {
  /**
   * Get a list of domains for an organization
   */
  getOrganizationDomains: (organizationId: string) => Promise<Domain[]>
  /**
   * Get a domain
   */
  getDomain: (organizationId: string, domainId: string) => Promise<Domain>
  /**
   * Get a domain by name
   */
  getDomainByName: (domain: string) => Promise<Domain>
}
