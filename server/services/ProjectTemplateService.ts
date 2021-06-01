// implementation of the operations in the openapi specification
import { injectable } from 'inversify'
import { Membership } from '@models/Membership'
import { Organization } from '@models/Organization'
import { ProjectTemplate } from '@models/ProjectTemplate'
import { PersistenceService } from './PersistenceService'
import { IProjectTemplateService } from './IProjectTemplateService'

@injectable()
export class ProjectTemplateService extends PersistenceService<ProjectTemplate>
  implements IProjectTemplateService {
  public model = ProjectTemplate

  public getTemplates = async (
    search: any,
    tenant: Organization,
    membership: Membership,
  ): Promise<ProjectTemplate[]> => {
    const templates = await this.findAll(search)
      .withTenant(tenant.id)
      .where('userId', membership.userId)
      .orWhere('shared', true)
    return templates
  }

  // getProjectTemplateById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const projectTemplate = this.findById(id)

  //   if (!projectTemplate) return rep.notFound('Project Template not found')
  //   if (projectTemplate.userId !== userId) return rep.forbidden()
  //   return { projectTemplate }
  // }

  // createProjectTemplate = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const body = {
  //     ...req.body,
  //     userId, // force add the userId to prevent manipulation of target users
  //   }
  //   delete body.createdAt
  //   delete body.updatedAt

  //   const projectTemplate = await this.create(body)
  //   return { projectTemplate }
  // }

  // updateProjectTemplateById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const body = {
  //     ...req.body,
  //     userId, // force add the userId to prevent manipulation of target users
  //   }
  //   delete body.id
  //   delete body.createdAt
  //   delete body.updatedAt

  //   let projectTemplate = await this.findById(id)
  //   if (!projectTemplate) return rep.notFound('Project Template not found')
  //   if (projectTemplate.userId !== userId) return rep.forbidden()

  //   projectTemplate = await this.patch(projectTemplate, body)
  //   return { projectTemplate }
  // }

  // deleteProjectTemplateById = async (req: FastifyRequest, rep: FastifyReply) => {
  //   const userId = getIdentityFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const id = parseInt(hashIdToId(req.params.id), 10)
  //   const projectTemplate = await this.findById(id)
  //   if (!projectTemplate) return rep.notFound('Project Template not found')
  //   if (projectTemplate.userId !== userId) return rep.forbidden()
  //   await this.remove(id)
  //   // rep.status(204).send()
  //   return {}
  // }
}
