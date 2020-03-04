import { Membership } from '@models/Membership'
import { User } from '@models/User'
import { Role } from '@models/Role'
import { MembershipRole } from '@lib/enums'
import { Organization } from '@models/Organization'
import { ApiKeyResponse } from '@lib/jwt'
import { IPersistenceService, QueryParams } from './IPersistenceService'

export interface Recipient {
  name: string
  email: string
}

export interface InvitePayload {
  recipients: Recipient[]
  addToExistingProjects: boolean
  addToFutureProjects: boolean
  role: string
}

export interface IMembershipService extends IPersistenceService<Membership> {
  getMembershipsForOrganization(id: string, query: QueryParams, includes: any): Promise<Membership[]>
  getMembershipForUserOrganization(userId: string, organizationId: string): Promise<Membership>
  getProfile: (id: string, accountId: string) => Promise<Membership>
  createMembership: (data: Partial<Membership>, role: MembershipRole | Role) => Promise<Membership>
  deleteMembership: (membershipId: number, tokenUserId: string) => Promise<void>
  /**
   * Load memberships where user is an owner
   */
  getMembershipsAsOwner: (id: any) => Promise<Membership[]>
  inviteMembersToOrganization: (
    userId: string | ApiKeyResponse,
    recipients: {},
    role: string,
    organization: string | Organization,
    addToExistingProjects: boolean,
    addToFutureProjects: boolean,
  ) => Promise<string[]>
  resendInvite: (user: string | User, membershipId: number) => Promise<void>
  transferOwnership: (sourceMembershipId: number, targetMembershipId: number, password: string, organizationId: string) => Promise<void>
  joinMembership: (membershipId: number, tokenUserId: string) => Promise<void>
}
