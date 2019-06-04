// implementation of the operations in the openapi specification
import ProjectTemplate from 'models/ProjectTemplate';
import { getIdentityFromRequest } from 'lib/common';

export default class ProjectTemplateService {

  async getProjectTemplates(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const { include, search } = req.query
    let qb = ProjectTemplate.query()
      .skipUndefined()
      .where('projectTemplates.userId', '=', userId)
    if (search) {
      qb = qb.where('projectTemplates.name', 'ilike', `%${search}%`)
    }
    qb = qb
      .orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }])
    const projectTemplates = await qb
    return { projectTemplates: projectTemplates }
  }

  async getProjectTemplateById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const projectTemplate = await ProjectTemplate.query()
      .findById(id)

    if (!projectTemplate) return rep.notFound('Project Template not found')
    if (projectTemplate.userId !== userId) return rep.forbidden()
    return { projectTemplate }
  }

  async createProjectTemplate(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const body = {
      ...req.body,
      userId,// force add the userId to prevent manipulation of target users
      createdBy: userId
    };
    delete body.createdAt;
    delete body.updatedAt;
    delete body.updatedBy;

    const projectTemplate = await ProjectTemplate.query().insert(body)
    return { projectTemplate }
  }

  async updateProjectTemplateById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const body = {
      ...req.body,
      userId,// force add the userId to prevent manipulation of target users
      updatedBy: userId
    };
    delete body.id;
    delete body.createdAt;
    delete body.updatedAt;
    delete body.createdBy;

    let projectTemplate = await ProjectTemplate.query().findById(id)
    if (!projectTemplate) return rep.notFound('Project Template not found')
    if (projectTemplate.userId !== userId) return rep.forbidden()

    await projectTemplate.$query().patch(body)
    projectTemplate = await projectTemplate.$query()
    return { projectTemplate }
  }

  async deleteProjectTemplateById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const projectTemplate = await ProjectTemplate.query().findById(id)
    if (!projectTemplate) return rep.notFound('Project Template not found')
    if (projectTemplate.userId !== userId) return rep.forbidden()
    await ProjectTemplate.query().deleteById(id);
    // rep.status(204).send()
    return {};
  }
}
