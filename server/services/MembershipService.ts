// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { MembershipRole, ProjectRole, ProjectVisibility } from '@lib/enums'
import { Membership } from '@models/Membership'
import { Errors } from '@lib/errors'
import { User } from '@models/User'
import { ApiKeyResponse, comparePassword } from '@lib/jwt'
import { Organization } from '@models/Organization'
import { Role } from '@models/Role'
import { IRequestLocals } from '@plugins/locals'
import { PersistenceService } from './PersistenceService'
import { IMembershipService, Recipient } from './IMembershipService'
import { TYPES } from '../typings/inversify'
import { QueryParams } from './IPersistenceService'
import { IUserService } from './IUserService'
import { IRoleService } from './IRoleService'
import { IEmailService } from './IEmailService'
import { IOrganizationService } from './IOrganizationService'
import { IDomainService } from './IDomainService'
import { IAuthService } from './IAuthService'
import { IProjectService } from './IProjectService'
import { IProjectMembershipService } from './IProjectMembershipService'
import { IMailService } from './IMailService'
import { lazyInject } from '../inversify.config'

@injectable()
export class MembershipService extends PersistenceService<Membership>
  implements IMembershipService {
  public model = Membership

  @lazyInject(TYPES.UserService) private userService: IUserService
  @lazyInject(TYPES.RoleService) private roleService: IRoleService
  @lazyInject(TYPES.MailService) private mailService: IMailService
  @lazyInject(TYPES.EmailService) private emailService: IEmailService
  @lazyInject(TYPES.OrganizationService) private organizationService: IOrganizationService
  @lazyInject(TYPES.DomainService) private domainService: IDomainService
  @lazyInject(TYPES.AuthService) private authService: IAuthService
  @lazyInject(TYPES.ProjectService) private projectService: IProjectService
  @lazyInject(TYPES.ProjectMembershipService)
  private projectMembershipService: IProjectMembershipService

  public getProfile = async (userId: number, organizationId: number) => {
    if (!userId) throw Errors.VALIDATION_ERROR()
    const member = await this.findByCriteria([
      {
        name: 'memberships.userId',
        value: userId,
      },
      { name: 'memberships.organizationId', value: organizationId },
      // { name: 'organizations.enabled', value: true }
    ])
      .withGraphFetched('[organization,user,role.permissions]')
      .modifyGraph('organization', builder => builder.where('active', true))
      .modifyGraph('user', builder => builder.where('active', true))
      .first()

    return member
  }

  public getMembership = async (membershipId: number, organizationId: number) => {
    if (!membershipId || !organizationId) throw Errors.VALIDATION_ERROR()
    const membership = await this.findById(membershipId)
      .withArchived()
      .withGraphFetched('[organization,user,role.permissions]')
      .modifyGraph('organization', builder => builder.where('active', true))
      .modifyGraph('user', builder => builder.where('active', true))
    if (organizationId && membership.organizationId !== organizationId) return null
    return membership
  }

  getMembershipsForOrganization = async (
    organizationId: number,
    query: QueryParams,
    includes: any,
  ): Promise<Membership[]> => {
    if (!organizationId) throw Errors.VALIDATION_ERROR()
    return this.findAll(query)
      .withTenant(organizationId)
      .include(includes, '[user,role.permissions]')
  }

  getMembershipForUserOrganization = async (
    userId: number,
    organizationId: number,
  ): Promise<Membership> => {
    if (!userId || !organizationId) throw Errors.VALIDATION_ERROR()
    return (
      this.findOne({ userId })
        .withTenant(organizationId)
        // .modifyGraph('organization', builder => builder.where('active', true))
        .modifyGraph('user', builder => builder.where('active', true))
        .include('[user,role.permissions]')
    )
  }
  /*
   * Create a new organization membership for a user
   */
  public createMembership = async (data: Partial<Membership>, role: MembershipRole | Role) => {
    // deleteItemFromCache(CacheCategories.USER_MEMBERSHIPS, membership.userId); // imported from staart
    // fetch role id
    if (!(role instanceof Role)) {
      role = await this.roleService.getRoleBySlug(role)
    }
    return this.create({ ...data, roleId: role.id })
  }

  /*
   * Patch a membership by id
   */
  public patchMembership = async (
    membershipId: number,
    organizationId: number,
    data: Partial<Membership>,
  ): Promise<Membership> => {
    if (!membershipId || !organizationId) throw Errors.VALIDATION_ERROR()
    return await this.model
      .query()
      .patchAndFetchById(membershipId, data)
      .withTenant(organizationId)
  }
  /*
   * Deactivate a membership by id by soft delete.
   */
  public deactivateMembership = async (membershipId: number, organizationId: number) => {
    if (!membershipId || !organizationId) throw Errors.VALIDATION_ERROR()
    // deleteItemFromCache(CacheCategories.USER_MEMBERSHIPS, membership.userId); // imported from staart
    // fetch role id
    const targetMembership = await this.findById(membershipId).withGraphJoined('[user,role]')
    if (!targetMembership) {
      throw Errors.RESOURCE_NOT_FOUND('membership-not-found')
    }
    const role = await this.roleService.findById(targetMembership.roleId)
    if (role.slug === MembershipRole.ACCOUNT_OWNER) {
      // Unable to remove the account owner. Delegate ownership to another user prior to removing membership
      throw Errors.FORBIDDEN('delete-account-owner-not-allowed')
    }
    await targetMembership
      .$query()
      .delete()
      .withTenant(organizationId)
  }

  /*
   * Reactivate a membership by id.
   */
  public reactivateMembership = async (membershipId: number, organizationId: number) => {
    if (!membershipId || !organizationId) throw Errors.VALIDATION_ERROR()
    // deleteItemFromCache(CacheCategories.USER_MEMBERSHIPS, membership.userId); // imported from staart
    // fetch role id
    const targetMembership = await this.findById(membershipId)
      .withArchived()
      .withGraphJoined('[user,role]')
    if (!targetMembership) {
      throw Errors.RESOURCE_NOT_FOUND('membership-not-found')
    }
    await targetMembership
      .$query()
      .undelete()
      .withTenant(organizationId)
  }

  /*
   * Delete membership by id
   */
  public deleteMembership = async (membershipId: number, organizationId: number) => {
    if (!membershipId || !organizationId) throw Errors.VALIDATION_ERROR()
    // deleteItemFromCache(CacheCategories.USER_MEMBERSHIPS, membership.userId); // imported from staart
    // fetch role id
    const targetMembership = await this.findById(membershipId)
      .withArchived()
      .withGraphJoined('[user,role]')
    if (!targetMembership) {
      throw Errors.RESOURCE_NOT_FOUND('membership-not-found')
    }
    const role = await this.roleService.findById(targetMembership.roleId)
    if (role.slug === MembershipRole.ACCOUNT_OWNER) {
      // Unable to remove the account owner. Delegate ownership to another user prior to removing membership
      throw Errors.FORBIDDEN('delete-account-owner-not-allowed')
    }
    await targetMembership
      .$query()
      .forceDelete()
      .withTenant(organizationId)
  }

  /**
   * Load memberships where user is an owner
   */
  public getMembershipsAsOwner = async userId => {
    if (!userId) throw Errors.VALIDATION_ERROR()
    const memberships = await this.findByCriteria([
      {
        name: 'memberships.userId',
        value: userId,
      },
    ])
      .withGraphFetched('[organization,user,role.permissions]')
      .modifyGraph('role', builder => builder.where('slug', MembershipRole.ACCOUNT_OWNER))
      .modifyGraph('organization', builder => builder.where('active', true))
      .modifyGraph('user', builder => builder.where('active', true))
    return memberships
  }

  public transferOwnership = async (
    sourceMembershipId: number,
    targetMembershipId: number,
    password: string,
    organizationId: number,
  ): Promise<void> => {
    if (!sourceMembershipId || !targetMembershipId || !organizationId)
      throw Errors.VALIDATION_ERROR()

    const membership = await this.findById(sourceMembershipId).withGraphJoined(
      '[user,role,organization]',
    )
    if (!membership || !membership.user || membership.organization.id !== organizationId) {
      throw Errors.RESOURCE_NOT_FOUND('source membership not found')
    }
    if (membership.role.slug !== MembershipRole.ACCOUNT_OWNER) {
      throw Errors.FORBIDDEN('source membership must be account owner')
    }
    // compare current password to supplied one
    const matching = await comparePassword(password, membership.user.password)
    if (!matching) throw Errors.AUTH_INVALID_CREDENTIALS('current password invalid')

    const targetMembership = await this.findById(targetMembershipId).withGraphJoined(
      '[user,role,organization]',
    )
    if (
      !targetMembership ||
      !targetMembership.user ||
      targetMembership.organization.id !== organizationId
    ) {
      throw Errors.RESOURCE_NOT_FOUND('target membership not found')
    }
    if (targetMembership.role.slug === MembershipRole.ACCOUNT_OWNER || !targetMembership.accepted) {
      throw Errors.FORBIDDEN('target membership not eligible')
    }
    const roleAdministrator = await this.roleService.getRoleBySlug(MembershipRole.ADMIN)
    await this.patch(targetMembership, { roleId: membership.roleId })
    await this.patch(membership, { roleId: roleAdministrator.id })
  }

  public joinMembership = async (membershipId: number, tokenUserId: number): Promise<void> => {
    const membership = await this.findById(membershipId).withGraphJoined('user')
    if (!membership || !membership.user) {
      throw Errors.RESOURCE_NOT_FOUND('join-membership-not-found')
    }
    if (membership.user.id !== tokenUserId) {
      throw Errors.FORBIDDEN('join-membership-user-mismatch')
    }
    if (membership.accepted) {
      throw Errors.FORBIDDEN('join-membership-already-joined')
    }
    await this.patch(membership, { accepted: true })
  }

  public inviteMembersToOrganization = async (
    userId: number | ApiKeyResponse,
    recipients: Recipient[],
    role: MembershipRole,
    organization: number | Organization,
    locals: IRequestLocals,
    addToExistingProjects: boolean,
    addToFutureProjects: boolean,
  ): Promise<string[]> => {
    if (role === MembershipRole.ACCOUNT_OWNER) {
      throw Errors.VALIDATION_ERROR('role of account owner cannot be assigned to secondary users')
    }
    if (!(organization instanceof Organization)) {
      organization = await this.organizationService.findById(organization)
    }
    const memberRole = await this.roleService.getRoleBySlug(role)
    if (!memberRole) {
      throw Errors.RESOURCE_NOT_FOUND('role not found')
    }

    const tasks = recipients.map(async recipient => {
      try {
        await this.inviteMemberToOrganization(
          userId,
          organization,
          recipient.name,
          recipient.email,
          memberRole,
          locals,
          addToExistingProjects,
          addToFutureProjects,
        )
        return recipient.email
      } catch (err) {
        console.error(err)
        return null
      }
    })
    const recipientsAdded = (await Promise.all(tasks)).filter(t => t)
    if (!recipientsAdded.length) throw Errors.RESOURCE_STATE('recipients not eligible')
    return recipientsAdded
  }

  private inviteMemberToOrganization = async (
    userId: number | ApiKeyResponse,
    organization: number | Organization,
    newMemberName: string,
    newMemberEmail: string,
    role: MembershipRole | Role,
    locals: IRequestLocals,
    addToExistingProjects: boolean,
    addToFutureProjects: boolean,
  ) => {
    if (!(organization instanceof Organization)) {
      organization = await this.organizationService.findById(organization)
    }
    if (!organization) throw Errors.RESOURCE_NOT_FOUND('organization not found')
    if (organization.onlyAllowDomain) {
      const emailDomain = newMemberEmail.split('@')[1]
      const domainDetails = await this.domainService.getDomainByName(emailDomain)
      if (!domainDetails || domainDetails.organizationId != organization.id)
        throw Errors.FORBIDDEN('domain not allowed')
    }
    let createdUserId: number
    const newUser = await this.userService.getUserByEmail(newMemberEmail)
    if (newUser) {
      const isMemberAlready = !!(await this.getUserOrganizationMembership(
        newUser.id,
        organization.id,
      ))
      createdUserId = newUser.id
      if (isMemberAlready) throw Errors.RESOURCE_STATE('user already a member')
      await this.createMembership(
        {
          userId: newUser.id,
          organizationId: organization.id,
          grantRoleOnNewProjects: !!addToFutureProjects,
        },
        role,
      )
    } else {
      const newAccount = await this.authService.register(
        { name: newMemberName },
        newMemberEmail,
        locals,
        organization.id,
        role,
        false,
        addToFutureProjects,
      )
      createdUserId = newAccount.userId
    }
    if (createdUserId) {
      const inviter = typeof userId !== 'object' ? await this.userService.findById(userId) : null
      const email = await this.emailService.getUserPrimaryEmail(createdUserId)
      const membership = await this.getUserOrganizationMembership(createdUserId, organization.id)
      await this.sendEmailInvite(inviter, email, membership)
      if (addToExistingProjects) {
        const projects = await this.projectService
          .findAll()
          .withTenant(organization.id)
          .where('visibility', ProjectVisibility.COLLABORATORS)
        // add user as collaborator to existing projects
        const roleCollaborator = await this.roleService.getRoleBySlug(ProjectRole.COLLABORATOR)
        const rows = projects.map(p => {
          return {
            projectId: p.id,
            membershipId: membership.id,
            roleId: roleCollaborator.id,
          }
        })
        await this.projectMembershipService.createItems(rows, { userId: createdUserId })
      }
    }
  }

  public resendInvite = async (membershipId: number | Membership, tokenUserId: number) => {
    const inviter = await this.userService.findById(tokenUserId)

    const membership = await this.findById(membershipId).withGraphJoined('[user,organization]')
    if (!membership || !membership.user) {
      throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    }
    const email = await this.emailService.getUserPrimaryEmail(membership.user)
    await this.sendEmailInvite(inviter, email, membership, true)
  }

  private sendEmailInvite = async (
    user: number | User,
    email: string,
    membership: Membership,
    isReinvite?: boolean,
  ) => {
    let inviter: User
    if (user instanceof User) {
      inviter = user
    } else if (user) {
      inviter = await this.userService.findById(user)
    } else {
      inviter = new User()
      inviter.name = 'Someone'
    }
    if (email) await this.mailService.sendMembershipInvite(email, inviter, membership, isReinvite)
  }

  private getUserOrganizationMembership = async (
    user: User | number,
    organization: Organization | number,
  ) => {
    if (user instanceof User) {
      if (user.id) user = user.id
      else throw Errors.RESOURCE_NOT_FOUND('user-not-found')
    }
    if (organization instanceof Organization) {
      if (organization.id) organization = organization.id
      else throw Errors.RESOURCE_NOT_FOUND('organization not found')
    }
    return this.findOne({ userId: user, organizationId: organization }).withGraphJoined(
      '[user,organization]',
    )
  }
}
