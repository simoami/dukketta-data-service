// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { ProjectMembership } from '@models/ProjectMembership'
import { PersistenceService } from './PersistenceService'
import { IProjectMembershipService } from './IProjectMembershipService'

@injectable()
export class ProjectMembershipService extends PersistenceService<ProjectMembership>
  implements IProjectMembershipService {
  public model = ProjectMembership
}
