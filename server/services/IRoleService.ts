import { Role } from '@models/Role'
import { IPersistenceService } from './IPersistenceService'

export interface IRoleService extends IPersistenceService<Role> {
  model: any
  getRoleBySlug: (slug: any) => Promise<Role>
}
