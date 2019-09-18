// implementation of the operations in the openapi specification
import Project from 'models/Project'
import Role from 'models/Role'
import PersistentService from './PersistentService'
import Errors from 'lib/errors'

const ROLE_OWNER = 'project_owner'

export default class ProjectService extends PersistentService {
  static model = Project

  getProject = async (id, accountId, identity, includes) => {
    const project = await this.findById(id)
      .withTenant(accountId)
      .include(
        ['projectMemberships.[user,role.permissions]'].concat(includes || []),
        '[projectMemberships.[user,role.permissions],entities]'
      )
    // .include(
    //   ['projectMembership.role.permissions'].concat(includes || []),
    //   '[entities,projectMembership.role.permissions]'
    // )
    // .modifyEager('projectMembership', builder => {
    //   builder.where('membershipId', identity.id)
    // })

    if (!project) {
      throw Errors.RESOURCE_NOT_FOUND()
    }
    // if (project.$isOwner(identity)) return project
    // if (!project.public) {
    //   throw Errors.RESOURCE_NOT_FOUND()
    // }
    // if (!identity.$hasAccess('projects:view') && !project.$hasAccess('projects:view')) {
    //   throw Errors.AUTH_UNAUTHORIZED()
    // }
    return project
  }

  async create(data, context) {
    const role = await Role.query().findOne('slug', ROLE_OWNER)
    const {
      user: { id: membershipId }
    } = context || {}
    data.projectMembership = [
      {
        membershipId,
        role: {
          id: role.id
        }
      }
    ]
    const options = {
      relate: ['projectMembership.role']
    }

    const project = await Project.query()
      .insertGraph(data, options)
      .context(context)
    // const project = await super.create(data, context)
    return project
  }

  // getProjectById = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const { include } = req.query
  //   const project = await this.findById(id).include(include, '[entities]')

  //   if (!project) return rep.notFound('Project not found')
  //   if (project.userId !== userId) return rep.forbidden()
  //   return { project }
  // }

  // createProject = async (req, rep) => {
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

  //   const project = await this.create(body)
  //   return { project }
  // }

  // updateProjectById = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const { include } = req.query
  //   const body = {
  //     ...req.body,
  //     updatedBy: userId
  //   }
  //   delete body.id
  //   delete body.userId
  //   delete body.createdAt
  //   delete body.updatedAt
  //   delete body.createdBy

  //   let project = await this.findById(id)
  //   if (!project) return rep.notFound('Project not found')
  //   if (project.userId !== userId) return rep.forbidden()

  //   await this.patch(project, body)
  //   project = await project.$query().include(include, '[entities]')
  //   return { project }
  // }

  // deleteProjectById = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const project = await this.findById(id)
  //   if (!project) return rep.notFound('Project not found')
  //   if (project.userId !== userId) return rep.forbidden()
  //   await this.remove(id)
  //   // rep.status(204).send()
  //   return {}
  // }
}
