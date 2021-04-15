// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { copy, mapAsync } from '@lib/common'
import { ProjectRole, ProjectVisibility } from '@lib/enums'
import { Errors } from '@lib/errors'
import { Entity } from '@models/Entity'
import { Membership } from '@models/Membership'
import { Organization } from '@models/Organization'
import { Project, ProjectStats } from '@models/Project'
import { lazyInject } from '../inversify.config'
import { PersistenceService } from './PersistenceService'
import { ICopyTemplateOptions, IProjectService } from './IProjectService'
import { TYPES } from '../typings/inversify'
import { IMembershipService } from './IMembershipService'
import { IProjectMembershipService } from './IProjectMembershipService'
import { IProjectTemplateService } from './IProjectTemplateService'
import { IRoleService } from './IRoleService'
import { IMailService } from './IMailService'
import { IEmailService } from './IEmailService'
import { IFlowService } from './IFlowService'
import { INotificationService } from './INotificationService'

@injectable()
export class ProjectService extends PersistenceService<Project> implements IProjectService {
  public model = Project

  @lazyInject(TYPES.MembershipService) private membershipService: IMembershipService
  @lazyInject(TYPES.FlowService) private flowService: IFlowService
  @lazyInject(TYPES.ProjectMembershipService)
  private projectMembershipService: IProjectMembershipService
  @lazyInject(TYPES.ProjectTemplateService) private projectTemplateService: IProjectTemplateService
  @lazyInject(TYPES.RoleService) private roleService: IRoleService
  @lazyInject(TYPES.MailService) private mailService: IMailService
  @lazyInject(TYPES.EmailService) private emailService: IEmailService
  @lazyInject(TYPES.NotificationService) private notificationService: INotificationService

  public getProjects = async (search: any, tenant: Organization, membership: Membership, includes: string[] = []): Promise<Project[]> => {
    const projects = await this.findAll(search)
      .withTenant(tenant.id)
      .include(
        ['projectMemberships.[user,role.permissions]'].concat(includes),
        '[entities.groups.flows,projectMemberships.[user,role.permissions]]',
      )
      .modifyGraph('projectMemberships', qb => qb.orderBy('createdAt'))
      .modifyGraph('entities', qb => qb.orderBy('createdAt'))
    // .modifyGraph('projectMembership', builder => {
    //   builder.where('membershipId', membership.id)
    // })

    // ACCESS CHECK
    // projects = projects.filter(project => project.$canAccess(membership, 'projects:read'))
    await mapAsync<Project, void>(projects, async project => {
      project.$buildMembers(membership)
      await this.buildStats(project)
    })
    return projects
  }

  public getProjectByFlowId = async (
    flowId: number,
    tenant: Organization,
    membership?: Membership,
    includes?: string[],
  ): Promise<Project> => {
    const flow = await this.flowService
      .findById(flowId)
      .withTenant(tenant.id)
      .withGraphJoined('group.entity')
    if (!flow) throw Errors.RESOURCE_NOT_FOUND('flow not found')
    return this.getProject(flow.group.entity.projectId, tenant, membership, includes)
  }

  public getProject = async (id: number, tenant: Organization, membership?: Membership, includes?: string[]): Promise<Project> => {
    const project = await this.findById(id)
      .withTenant(tenant.id)
      .include(
        ['projectMemberships.[user,role.permissions]'].concat(includes),
        '[projectMemberships.[user,role.permissions],entities.groups.flows]',
      )
      .modifyGraph('projectMemberships', qb => qb.orderBy('createdAt'))
      .modifyGraph('entities', qb =>
        qb.orderBy([
          { column: 'sortOrder', order: 'ASC' },
          { column: 'createdAt', order: 'ASC' },
        ]),
      )
      .modifyGraph('entities.groups', qb =>
        qb.orderBy([
          { column: 'sortOrder', order: 'ASC' },
          { column: 'createdAt', order: 'ASC' },
        ]),
      )
      .modifyGraph('entities.groups.flows', qb =>
        qb.orderBy([
          { column: 'sortOrder', order: 'ASC' },
          { column: 'createdAt', order: 'ASC' },
        ]),
      )

    if (!project) {
      throw Errors.RESOURCE_NOT_FOUND()
    }
    project.$buildMembers(membership)
    return project
  }

  public async createProject(
    data: Partial<Project>,
    tenant: Organization,
    membership: Membership,
    templateOptions?: ICopyTemplateOptions,
  ): Promise<Project> {
    const role = await this.roleService.getRoleBySlug(ProjectRole.PROJECT_OWNER)
    const graph = {
      ...data,
      projectMemberships: [
        {
          membershipId: membership.id,
          roleId: role.id,
        },
      ],
    }
    if (data.templateId) {
      const template = await this.projectTemplateService.findById(data.templateId)
      const templateData = JSON.parse(new Buffer(template.data, 'base64').toString('ascii'))
      graph.entities = this.buildFromTemplate(templateData, membership, templateOptions).entities
    }
    const inserted = await this.model
      .query()
      .insertGraph(graph)
      .context({ userId: membership.userId })

    // If project was created with visibility as collaborators, add and notify team members.
    if (data.visibility === ProjectVisibility.COLLABORATORS) {
      const memberships = await this.membershipService
        .findAll()
        .withTenant(tenant.id)
        .where('grantRoleOnNewProjects', true)
        .andWhere('id', '!=', membership.id)

      const role = await this.roleService.getRoleBySlug(ProjectRole.COLLABORATOR)
      const projectMembers = memberships.map(m => ({
        projectId: inserted.id,
        membershipId: m.id,
        roleId: role.id,
      }))
      await this.projectMembershipService.createItems(projectMembers, { userId: membership.userId })
      // TODO send emails for the members added automatically
    }
    const project = await this.getProject(inserted.id, tenant, membership)
    // Publish a project change message
    await this.notificationService.notifyProjectUpdate(project)
    return project
  }

  public buildFromTemplate(templateData, membership: Membership, options: ICopyTemplateOptions = {}) {
    const { entities }: { entities: Entity[] } = templateData
    const { copyGroups = true, copyFlows = true, copyData = false } = options
    const appendAccountId = d => {
      d.organizationId = membership.organizationId
      return d
    }
    entities.forEach(e => {
      appendAccountId(e)
      if (!copyGroups) {
        delete e.groups
      } else {
        e.groups.map(g => {
          appendAccountId(g)
          if (!copyFlows) {
            delete g.flows
          } else {
            g.flows.map(f => {
              appendAccountId(f)
              if (!copyData) {
                f.pricing.cash = []
                f.pricing.recognition = []
                f.pricing.invoice = []
                f.forecast.price = []
                f.forecast.quantity = []
                f.loanData = {}
              }
            })
          }
        })
      }
    })
    return {
      entities,
    }
  }

  public async updateProject(project: Project, data: Partial<Project>, membership: Membership) {
    await this.patch(project, data, {
      userId: membership.userId,
    })
    project.$buildMembers(membership)
    // Publish a project change message
    await this.notificationService.notifyProjectUpdate(project)
  }

  public async deleteProject(project: Project) {
    await this.delete(project.id)
    // Publish a project change message
    await this.notificationService.notifyProjectDelete(project)
  }

  public async getProjectGraph(id: number) {
    const project = await this.findById(id).include('entities.groups.flows')
    const json = {
      ...copy(project, ['name', 'description', 'sortOrder', 'forecastYears', 'fiscalStartMonth']),
      entities: mapEntitiesToJson(project.entities),
    }
    return json
  }

  public async transferProject(id: number, membershipId: number) {
    const ownerRole = await this.roleService.getRoleBySlug(ProjectRole.PROJECT_OWNER)
    const collaboratorRole = await this.roleService.getRoleBySlug(ProjectRole.COLLABORATOR)
    const currentOwnership = await this.projectMembershipService.findOne({
      projectId: id,
      roleId: ownerRole.id,
    })
    if (!currentOwnership) {
      throw Errors.FORBIDDEN()
    }
    // 1. create or update the target membership as project owner
    const targetMembership = await this.projectMembershipService.findOne({
      projectId: id,
      membershipId,
    })
    if (targetMembership) {
      await this.projectMembershipService.patch(targetMembership, { roleId: ownerRole.id })
    } else {
      await this.projectMembershipService.create({
        membershipId,
        projectId: id,
        roleId: ownerRole.id,
      })
    }
    // 2. downgrade the current owner to collaborator
    await this.projectMembershipService.patch(currentOwnership, { roleId: collaboratorRole.id })
  }

  public async getProjectEntities(id: number, includes) {
    return this.model
      .relatedQuery('entities')
      .for(id)
      .include(includes, '[project,groups]')
  }

  public async changeVisibility(project: Project, visibility: ProjectVisibility, membership: Membership) {
    if (project.visibility === visibility) {
      throw Errors.VALIDATION_ERROR('visibility is already in the requested state')
    }
    await this.patch(project, { visibility }, { userId: membership.userId })
    project.$buildMembers(membership)
  }

  public async addMembers(project: Project, membershipIds: string[], tenant: Organization, membership: Membership) {
    const existingMembers = project.projectMemberships.map(m => m.membershipId)
    // load/filter target members to ensure they are allowed to be team members
    const filteredMemberships = await this.membershipService
      .findAll()
      .withTenant(tenant.id)
      .whereIn('id', membershipIds)
      .whereNotIn('id', existingMembers)
      .withGraphFetched('[user,role.permissions]')

    if (!filteredMemberships.length) {
      return { members: [] }
    }

    const role = await this.roleService.getRoleBySlug(ProjectRole.COLLABORATOR)
    const projectMembers = filteredMemberships.map(member => ({
      projectId: project.id,
      membershipId: member.id,
      roleId: role.id,
    }))
    await this.projectMembershipService.createItems(projectMembers, { userId: membership.userId })

    // build project link
    const { baseUrl } = tenant.toJSON()
    const url = `${baseUrl}/projects/${project.id}`

    // send email notifications
    const mailTasks = filteredMemberships.map(async m => {
      const email = await this.emailService.getUserPrimaryEmail(membership.user)
      return this.mailService.sendSharedProject(email, membership.user, m, project.name, url)
    })
    await Promise.all(mailTasks)
    const jsonMemberships = filteredMemberships.map(m => {
      const json = m.toJSON()
      return {
        id: json.id,
        userId: json.user.id,
        name: json.user.name,
        nickname: json.user.nickname,
        title: json.user.title,
        language: json.user.language,
        role: {
          name: json.role.name,
          slug: json.role.slug,
        },
      }
    })
    return jsonMemberships
  }

  public async removeMember(project: Project, membershipId: number, membership: Membership) {
    const projectMembership = project.projectMemberships.filter(m => m.membershipId === membershipId)[0]
    if (!projectMembership) {
      throw Errors.VALIDATION_ERROR('not a member of the project')
    }
    if (projectMembership.role.slug === ProjectRole.PROJECT_OWNER) {
      throw Errors.FORBIDDEN('owner cannot be removed from the project')
    }
    await this.projectMembershipService.delete(projectMembership.id, { userId: membership.userId })
  }

  public async buildStats(project: Project) {
    let needRelations = false
    let newProject = project
    // determine if we need to load project relations
    if (Array.isArray(project.entities)) {
      if (project.entities.length > 0) {
        const entity = project.entities[0]
        if (Array.isArray(entity.groups)) {
          const group = entity.groups[0]
          if (!Array.isArray(group.flows)) {
            // doesn't have flows relation
            needRelations = true
          }
        } else {
          // doesn't have groups relation
          needRelations = true
        }
      }
    } else {
      // doesn't have entities relation
      needRelations = true
    }

    if (needRelations) {
      newProject = await this.findById(project.id).withGraphFetched('entities.groups.flows')
    }

    const stats: ProjectStats = {
      entityCount: newProject.entities.length,
      groupCount: 0,
      flowCount: 0,
      flowStats: {
        inflow: 0,
        outflow: 0,
        loan: 0,
      },
    }
    newProject.entities.forEach(entity => {
      stats.groupCount += entity.groups.length
      entity.groups.forEach(group => {
        stats.flowCount += group.flows.length
        group.flows.forEach(flow => {
          stats.flowStats[flow.type] += 1
        })
      })
    })
    project.stats = stats
  }
}

function mapFlowsToJson(flows) {
  return (flows || []).map(flow => ({
    ...copy(flow, [
      'name',
      'description',
      'sortOrder',
      'type',
      'balanceSheet',
      'balanceSheetSubcategory',
      'cashFlow',
      'profitLoss',
      'profitLossSubcategory',
      'source',
    ]),
    loanData: flow.loanData ? { ...copy(flow.loanData, ['loanType']) } : null,
    source: flow.source,
  }))
}

function mapGroupsToJson(groups) {
  return (groups || []).map(group => ({
    ...copy(group, ['name', 'description', 'sortOrder']),
    flows: mapFlowsToJson(group.flows),
  }))
}

function mapEntitiesToJson(entities) {
  return (entities || []).map(entity => ({
    ...copy(entity, ['name', 'description', 'sortOrder']),
    groups: mapGroupsToJson(entity.groups),
  }))
}
