// implementation of the operations in the openapi specification
import ProjectMembership from 'models/ProjectMembership'
import PersistentService from './PersistentService'

export default class ProjectMembershipService extends PersistentService {
  static model = ProjectMembership
}
