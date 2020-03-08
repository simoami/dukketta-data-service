// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { Domain } from '@models/Domain'
import { PersistenceService } from './PersistenceService'
import { IDomainService } from './IDomainService'

@injectable()
export class DomainService extends PersistenceService<Domain> implements IDomainService {
  public model = Domain

  /**
   * Get a list of domains for an organization
   */
  getOrganizationDomains = async (organizationId: number): Promise<Domain[]> => {
    return await this.findByCriteria({ organizationId })
  }

  /**
   * Get a domain
   */
  getDomain = async (organizationId: number, domainId: number): Promise<Domain> => {
    return await this.findOne({ id: domainId, organizationId })
  }

  /**
   * Get a domain by name
   */
  getDomainByName = async (domain: string): Promise<Domain> => {
    return await this.findOne({ domain })
  }
}
