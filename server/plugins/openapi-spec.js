import path from 'path'
import openapiGlue from 'fastify-openapi-glue'

import UserController from 'controllers/UserController'
import MemberController from 'controllers/MemberController'
import AuthController from 'controllers/AuthController'
import AccountController from 'controllers/AccountController'
import ProjectController from 'controllers/ProjectController'
import ProjectTemplateController from 'controllers/ProjectTemplateController'
import EntityController from 'controllers/EntityController'
import GroupController from 'controllers/GroupController'
import FlowController from 'controllers/FlowController'
import ReportController from 'controllers/ReportController'

const multiOptions = [
  {
    specification: path.join(__dirname, '../swagger/projects.spec.yaml'),
    service: ProjectController
  },
  {
    specification: path.join(__dirname, '../swagger/project-templates.spec.yaml'),
    service: ProjectTemplateController
  },
  {
    specification: path.join(__dirname, '../swagger/entities.spec.yaml'),
    service: EntityController
  },
  {
    specification: path.join(__dirname, '../swagger/groups.spec.yaml'),
    service: GroupController
  },
  {
    specification: path.join(__dirname, '../swagger/flows.spec.yaml'),
    service: FlowController
  },
  {
    specification: path.join(__dirname, '../swagger/users.spec.yaml'),
    service: UserController
  },
  {
    specification: path.join(__dirname, '../swagger/members.spec.yaml'),
    service: MemberController
  },
  {
    specification: path.join(__dirname, '../swagger/auth.spec.yaml'),
    service: AuthController
  },
  {
    specification: path.join(__dirname, '../swagger/accounts.spec.yaml'),
    service: AccountController
  },
  {
    specification: path.join(__dirname, '../swagger/reports.spec.yaml'),
    service: ReportController
  }
]

module.exports = async function(fastify, opts) {
  multiOptions.forEach(options =>
    fastify.register(openapiGlue, {
      ...options,
      prefix: '/api'
    })
  )
}
