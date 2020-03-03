import { ProjectTemplate } from '@models/ProjectTemplate'
import { IPersistenceService } from './IPersistenceService'

export interface IProjectTemplateService extends IPersistenceService<ProjectTemplate> {
  model: any
  getTemplates: (search: any, tenant: any, membership: any) => any
}
