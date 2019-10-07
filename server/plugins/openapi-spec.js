import path from 'path'
import openapiGlue from 'fastify-openapi-glue'

import UserController from 'controllers/UserController'
import AuthController from 'controllers/AuthController'
import AccountController from 'controllers/AccountController'
import ProjectController from 'controllers/ProjectController'
import ProjectTemplateController from 'controllers/ProjectTemplateController'
import EntityController from 'controllers/EntityController'
import GroupController from 'controllers/GroupController'
import FlowController from 'controllers/FlowController'
import ReportController from 'controllers/ReportController'

import ProjectTemplateService from 'services/ProjectTemplateService'

const multiOptions = [
  {
    specification: path.join(__dirname, '../swagger/projects.spec.json'),
    service: ProjectController
  },
  {
    specification: path.join(__dirname, '../swagger/project-templates.spec.json'),
    service: ProjectTemplateController
  },
  {
    specification: path.join(__dirname, '../swagger/entities.spec.json'),
    service: EntityController
  },
  {
    specification: path.join(__dirname, '../swagger/groups.spec.json'),
    service: GroupController
  },
  {
    specification: path.join(__dirname, '../swagger/flows.spec.json'),
    service: FlowController
  },
  {
    specification: path.join(__dirname, '../swagger/users.spec.json'),
    service: UserController
  },
  {
    specification: path.join(__dirname, '../swagger/auth.spec.json'),
    service: AuthController
  },
  {
    specification: path.join(__dirname, '../swagger/accounts.spec.json'),
    service: AccountController
  },
  {
    specification: path.join(__dirname, '../swagger/reports.spec.json'),
    service: ReportController
  }
]

module.exports = async function(fastify, opts) {
  multiOptions.forEach(options => fastify.register(openapiGlue, options))
}
