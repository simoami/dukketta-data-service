import { Membership } from '@models/Membership'
import { Role } from '@models/Role'
import { MembershipRole } from '@lib/enums'
import { Organization } from '@models/Organization'
import { ApiKeyResponse } from '@lib/jwt'
import { IRequestLocals } from '@plugins/locals'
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
  getMembershipsForOrganization(
    organizationId: number,
    query: QueryParams,
    includes: any,
  ): Promise<Membership[]>
  getMembershipForUserOrganization(userId: number, organizationId: number): Promise<Membership>
  getProfile: (userId: number, organizationId: number) => Promise<Membership>
  getMembership: (membershipId: number, organizationId: number) => Promise<Membership>
  createMembership: (data: Partial<Membership>, role: MembershipRole | Role) => Promise<Membership>
  patchMembership: (
    membershipId: number,
    organizationId: number,
    data: Partial<Membership>,
  ) => Promise<Membership>
  deactivateMembership: (membershipId: number, organizationId: number) => Promise<void>
  reactivateMembership: (membershipId: number, organizationId: number) => Promise<void>
  deleteMembership: (membershipId: number, organizationId: number) => Promise<void>
  /**
   * Load memberships where user is an owner
   */
  getMembershipsAsOwner: (id: any) => Promise<Membership[]>
  inviteMembersToOrganization: (
    userId: number | ApiKeyResponse,
    recipients: {},
    role: string,
    organization: number | Organization,
    locals: IRequestLocals,
    addToExistingProjects: boolean,
    addToFutureProjects: boolean,
  ) => Promise<string[]>
  resendInvite: (membershipId: number | Membership, tokenUserId: number) => Promise<void>
  transferOwnership: (
    sourceMembershipId: number,
    targetMembershipId: number,
    password: string,
    organizationId: number,
  ) => Promise<void>
  joinMembership: (membershipId: number, tokenUserId: number) => Promise<void>
}
