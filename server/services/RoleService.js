// implementation of the operations in the openapi specification
import Role from 'models/Role'
import PersistentService from './PersistentService'
import { getMembershipFromRequest } from 'lib/common'

export default class RoleService extends PersistentService {
  static model = Role

  getRoleBySlug = async slug => {
    return Role.query().findOne('slug', slug)
  }

  // getRoles = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const roles = await this.findAll(req.query)
  //     .include(req.query.include, '[flows]')
  //     .where('roles.userId', '=', userId)
  //   return { roles }
  // }

  // getRoleById = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const { include } = req.query
  //   const role = await this.findById(id).include(include, '[flows]')

  //   if (!role) return rep.notFound('Role not found')
  //   if (role.userId !== userId) return rep.forbidden()
  //   return { role }
  // }

  // createRole = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const body = {
  //     ...req.body,
  //     createdBy: userId
  //   }
  //   delete body.createdAt
  //   delete body.updatedAt
  //   delete body.updatedBy

  //   const role = await this.create(body)
  //   return { role }
  // }

  // updateRoleById = async (req, rep) => {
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

  //   let role = await this.findById(id)
  //   if (!role) return rep.notFound('Role not found')
  //   if (role.userId !== userId) return rep.forbidden()

  //   await this.patch(role, body)
  //   role = await role.$query().include(include, '[permissions]')
  //   return { role }
  // }

  // deleteRoleById = async (req, rep) => {
  //   const userId = getMembershipFromRequest(req)
  //   if (!userId) throw Errors.AUTH_INVALID_TOKEN()

  //   const { id } = req.params
  //   const role = await this.findById(id)
  //   if (!role) return rep.notFound('Role not found')
  //   if (role.userId !== userId) return rep.forbidden()
  //   await this.remove(id)
  //   // rep.status(204).send()
  //   return {}
  // }
}
