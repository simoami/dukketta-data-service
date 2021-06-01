import { Project } from '@models/Project'
import { Organization } from '@models/Organization'
import { Membership } from '@models/Membership'
import { ProjectVisibility } from '@lib/enums'
import { IPersistenceService } from './IPersistenceService'

export interface ICopyTemplateOptions {
  copyGroups?: boolean
  copyFlows?: boolean
  copyData?: boolean
}

export interface IProjectService extends IPersistenceService<Project> {
  model: any
  getProjects: (search: any, tenant: any, membership: any, includes?: {}) => Promise<Project[]>
  getProject: (id: number, tenant: any, membership?: any, includes?: {}) => Promise<Project>
  getProjectByFlowId: (
    flowId: number,
    tenant: any,
    membership?: any,
    includes?: {},
  ) => Promise<Project>
  createProject(
    data: Partial<Project>,
    tenant: Organization,
    membership: Membership,
    templateOptions?: ICopyTemplateOptions,
  ): any
  buildFromTemplate(
    templateData,
    membership: Membership,
    options: ICopyTemplateOptions,
  ): { entities: {} }
  updateProject(project: Project, data: Partial<Project>, membership: Membership): void
  deleteProject(project: Project): void
  transferProject(id: number, membershipId: number): Promise<void>
  getProjectGraph(id: number): {}
  getProjectEntities(id: number, includes): {}
  changeVisibility(project: Project, visibility: ProjectVisibility, membership: Membership): any
  addMembers(
    project: Project,
    membershipIds: string[],
    tenant: Organization,
    membership: Membership,
  ): {}
  removeMember(project: Project, membershipId: number, membership: Membership): any
}
