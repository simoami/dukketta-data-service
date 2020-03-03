/**
 * API Organization Controller
 * @module
 */

import Joi from 'joi'
import { requireAuthenticated } from '@services/AuthService'
import { joiValidate } from '@lib/common'
import { IRoleService } from '@services/IRoleService'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'

const roleService = container.get<IRoleService>(TYPES.RoleService)

/**
 * Lists roles
 * @async
 * @param {Request} request the request object
 * @param {Reply} reply the response object
 * @returns {Response} the response object containing the list of organizations
 */
export const list = async (req: FastifyRequest) => {
  requireAuthenticated(req)
  const { scope } = req.query
  joiValidate(
    {
      scope: Joi.string()
        .allow('user', 'project')
        .optional(),
    },
    { scope },
  )
  const roles = await roleService.findByCriteria(scope && [{ name: 'scope', value: scope }])
  return { roles }
}
