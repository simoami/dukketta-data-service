// implementation of the operations in the openapi specification
import Project from 'models/Project';
import { getIdentityFromRequest } from 'lib/common'
export default class ProjectService {

  async getProjects(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const { include, search } = req.query
    let qb = Project.query()
      .skipUndefined()
      .where('projects.userId', '=', userId)
    if (search) {
      qb = qb.where('projects.name', 'ilike', `%${search}%`)
    }
    qb = qb
      .orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }])
      // For security reasons, limit the relations that can be fetched.
      .allowEager('[entities]')
      .eager(include)
      // Order eagerly loaded entities by name.
      .modifyEager('[entities]', qb => qb.orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }]));
    const projects = await qb
    return { projects: projects }
  }

  async getProjectById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const include = req.query.include
    const project = await Project.query()
      .findById(id)
      .allowEager('[entities]')
      .eager(include)
      .modifyEager('[entities]', qb => qb.orderBy(['sortOrder', { column: 'createdAt', order: 'desc' }]));

    if (!project) return rep.notFound('Project not found')
    if (project.userId !== userId) return rep.forbidden()
    return { project }
  }

  async createProject(req, rep) {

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

    const project = await Project.query().insert(body)
    return { project }
  }

  async updateProjectById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const include = req.query.include
    const body = {
      ...req.body,
      updatedBy: userId
    };
    delete body.id;
    delete body.userId;
    delete body.createdAt;
    delete body.updatedAt;
    delete body.createdBy;

    let project = await Project.query().findById(id)
    if (!project) return rep.notFound('Project not found')
    if (project.userId !== userId) return rep.forbidden()

    await project.$query().patch(body)
    project = await project.$query()
      .allowEager('[entities]')
      .eager(include)

    return { project }
  }

  async deleteProjectById(req, rep) {

    const userId = getIdentityFromRequest(req)
    if (!userId) return rep.unauthorized('No identity supplied')

    const id = req.params.id
    const project = await Project.query().findById(id)
    if (!project) return rep.notFound('Project not found')
    if (project.userId !== userId) return rep.forbidden()
    await Project.query().deleteById(id);
    // rep.status(204).send()
    return {};
  }
}
