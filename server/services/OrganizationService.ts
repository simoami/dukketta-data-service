// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { Organization } from '@models/Organization'
import { hashIdToId } from '@lib/common'
import { PersistenceService } from './PersistenceService'
import { IOrganizationService } from './IOrganizationService'

@injectable()
export class OrganizationService extends PersistenceService<Organization> implements IOrganizationService {
  public model = Organization

  /**
   * Get all organizations that the user belongs to
   */
  public getOrganizationsByUser = async userId => {
    const organizations = await this.model
      .query()
      .joinRelation('[memberships]')
      // .where('memberships.organizationId', '=', 'organizations.id')
      .where('accounts.active', true)
      .where('memberships.userId', '=', userId)
    return organizations
  }

  /**
   * Check Organization exists
   */
  public checkOrganizationExists = async (subdomain: string) => {
    const lcSubdomain = String(subdomain).toLowerCase()
    const found = await this.findOne({ subdomain: lcSubdomain })
    return !!found
  }

  /**
   * Get organization id from subdomain
   */
  public getIdBySubdomain = async (id: string): Promise<string> => {
    id = hashIdToId(id)
    const found = await this.findOne({ subdomain: id })
    return found ? found.id : null
  }

  public patchOrganization = async (id: string, data: Partial<Organization>): Promise<Organization> => {
    return await this.model.query().patchAndFetchById(id, data)
  }

  public deleteOrganization = async (id: string): Promise<void> => {
    await this.delete(id)
    // queueWebhook(organizationId, Webhooks.DELETE_ORGANIZATION);
  }
}
