// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { Organization } from '@models/Organization'
import { createSlug, hashIdToId } from '@lib/common'
import { Errors } from '@lib/errors'
import { MembershipRole } from '@lib/enums'
import { IMembershipService } from '@services/IMembershipService'
import { lazyInject } from '../inversify.config'
import { PersistenceService } from './PersistenceService'
import { IOrganizationService } from './IOrganizationService'
import { TYPES } from '../typings/inversify'

@injectable()
export class OrganizationService extends PersistenceService<Organization>
  implements IOrganizationService {
  public model = Organization
  @lazyInject(TYPES.MembershipService) private membershipService: IMembershipService

  /**
   * Get all organizations that the user belongs to
   */
  public getOrganizationsByUser = async userId => {
    const organizations = await this.model
      .query()
      .joinRelation('[memberships]')
      // .where('memberships.organizationId', '=', 'organizations.id')
      .where('organizations.active', true)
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
  public getIdBySubdomain = async (subdomain: string): Promise<number> => {
    subdomain = hashIdToId(subdomain)
    const found = await this.findOne({ subdomain })
    return found ? found.id : null
  }

  public createOrganization = async (
    userId: number,
    data: Partial<Organization>,
  ): Promise<Organization> => {
    const { name, subdomain } = data
    let userSubdomain = subdomain
    // prevent duplicate subdomains
    if (userSubdomain) {
      if (await this.checkOrganizationExists(userSubdomain)) {
        throw Errors.RESOURCE_DUPLICATE('subdomain already taken')
      }
    } else {
      userSubdomain = createSlug(name)
      // to prevent subdomain collision, run a second check if subdomain exists
      if (await this.checkOrganizationExists(userSubdomain)) {
        userSubdomain = createSlug(name)
      }
    }
    const payload = {
      name,
      subdomain: userSubdomain.toLowerCase(),
      active: true,
      features: [],
    }
    const organization = await this.create(payload)
    await this.membershipService.createMembership(
      {
        organizationId: organization.id,
        userId,
        accepted: true,
      },
      MembershipRole.ACCOUNT_OWNER,
    )
    return organization
  }
  public patchOrganization = async (
    id: number,
    data: Partial<Organization>,
  ): Promise<Organization> => {
    return await this.model.query().patchAndFetchById(id, data)
  }

  public deleteOrganization = async (id: number): Promise<void> => {
    await this.delete(id)
    // queueWebhook(organizationId, Webhooks.DELETE_ORGANIZATION);
  }
}
