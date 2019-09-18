// implementation of the operations in the openapi specification
import Resource from 'models/Resource'
import PersistentService from './PersistentService'
import { getMembershipFromRequest } from 'lib/common'

export default class ResourceService extends PersistentService {
  static model = Resource

  getResources = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const resources = await this.findAll(req.query)
      .include(req.query.include, '[flows]')
      .where('resources.userId', '=', userId)
    return { resources }
  }

  getResourceById = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const { include } = req.query
    const resource = await this.findById(id).include(include, '[flows]')

    if (!resource) return rep.notFound('Resource not found')
    if (resource.userId !== userId) return rep.forbidden()
    return { resource }
  }

  createResource = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const body = {
      ...req.body,
      projectId: entity.projectId,
      userId, // force add the userId to prevent manipulation of target users
      createdBy: userId
    }
    delete body.createdAt
    delete body.updatedAt
    delete body.updatedBy

    const resource = await this.create(body)
    return { resource }
  }

  updateResourceById = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const { include } = req.query
    const body = {
      ...req.body,
      updatedBy: userId
    }
    delete body.id
    delete body.userId
    delete body.projectId
    delete body.entityId
    delete body.createdAt
    delete body.updatedAt
    delete body.createdBy

    let resource = await this.findById(id)
    if (!resource) return rep.notFound('Resource not found')
    if (resource.userId !== userId) return rep.forbidden()

    await this.patch(resource, body)
    resource = await resource.$query().include(include, '[flows]')
    return { resource }
  }

  deleteResourceById = async (req, rep) => {
    const userId = getMembershipFromRequest(req)
    if (!userId) throw Errors.AUTH_INVALID_TOKEN()

    const { id } = req.params
    const resource = await this.findById(id)
    if (!resource) return rep.notFound('Resource not found')
    if (resource.userId !== userId) return rep.forbidden()
    await this.remove(id)
    // rep.status(204).send()
    return {}
  }
}
