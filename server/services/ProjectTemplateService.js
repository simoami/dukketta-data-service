// implementation of the operations in the openapi specification
import ProjectTemplate from 'models/ProjectTemplate'
import { getMembershipFromRequest } from 'lib/common'
import PersistentService from './PersistentService'

export default class ProjectTemplateService extends PersistentService {
  static model = ProjectTemplate

  // getProjectTemplates = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const projectTemplates = await this.findAll(req.query).where(
  //     'projectTemplates.userId',
  //     '=',
  //     userId
  //   )
  //   return { projectTemplates }
  // }

  // getProjectTemplateById = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const projectTemplate = this.findById(id)

  //   if (!projectTemplate) return rep.notFound('Project Template not found')
  //   if (projectTemplate.userId !== userId) return rep.forbidden()
  //   return { projectTemplate }
  // }

  // createProjectTemplate = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const body = {
  //     ...req.body,
  //     userId, // force add the userId to prevent manipulation of target users
  //     createdBy: userId
  //   }
  //   delete body.createdAt
  //   delete body.updatedAt
  //   delete body.updatedBy

  //   const projectTemplate = await this.create(body)
  //   return { projectTemplate }
  // }

  // updateProjectTemplateById = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const body = {
  //     ...req.body,
  //     userId, // force add the userId to prevent manipulation of target users
  //     updatedBy: userId
  //   }
  //   delete body.id
  //   delete body.createdAt
  //   delete body.updatedAt
  //   delete body.createdBy

  //   let projectTemplate = await this.findById(id)
  //   if (!projectTemplate) return rep.notFound('Project Template not found')
  //   if (projectTemplate.userId !== userId) return rep.forbidden()

  //   projectTemplate = await this.patch(projectTemplate, body)
  //   return { projectTemplate }
  // }

  // deleteProjectTemplateById = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const projectTemplate = await this.findById(id)
  //   if (!projectTemplate) return rep.notFound('Project Template not found')
  //   if (projectTemplate.userId !== userId) return rep.forbidden()
  //   await this.remove(id)
  //   // rep.status(204).send()
  //   return {}
  // }
}
