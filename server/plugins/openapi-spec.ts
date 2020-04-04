import openapiGlue from 'fastify-openapi-glue'
import path from 'path'

import * as AuthController from '@controllers/AuthController'
import * as EntityController from '@controllers/EntityController'
import * as FlowController from '@controllers/FlowController'
import * as GroupController from '@controllers/GroupController'
import * as MembershipController from '@controllers/MembershipController'
import * as OrganizationController from '@controllers/OrganizationController'
import * as ProjectController from '@controllers/ProjectController'
import * as ProjectTemplateController from '@controllers/ProjectTemplateController'
import * as RoleController from '@controllers/RoleController'
import * as ReportController from '@controllers/ReportController'
import * as UserController from '@controllers/UserController'
import * as ApiKeyController from '@controllers/ApiKeyController'

// TODO DI restore
const multiOptions: Array<{ specification: string; service: object }> = [
  {
    specification: path.join(__dirname, '../api-specs/projects.spec.yaml'),
    service: ProjectController,
  },
  {
    specification: path.join(__dirname, '../api-specs/project-templates.spec.yaml'),
    service: ProjectTemplateController,
  },
  {
    specification: path.join(__dirname, '../api-specs/entities.spec.yaml'),
    service: EntityController,
  },
  {
    specification: path.join(__dirname, '../api-specs/groups.spec.yaml'),
    service: GroupController,
  },
  {
    specification: path.join(__dirname, '../api-specs/flows.spec.yaml'),
    service: FlowController,
  },
  {
    specification: path.join(__dirname, '../api-specs/users.spec.yaml'),
    service: UserController,
  },
  {
    specification: path.join(__dirname, '../api-specs/memberships.spec.yaml'),
    service: MembershipController,
  },
  {
    specification: path.join(__dirname, '../api-specs/auth.spec.yaml'),
    service: AuthController,
  },
  {
    specification: path.join(__dirname, '../api-specs/organizations.spec.yaml'),
    service: OrganizationController,
  },
  {
    specification: path.join(__dirname, '../api-specs/roles.spec.yaml'),
    service: RoleController,
  },
  {
    specification: path.join(__dirname, '../api-specs/reports.spec.yaml'),
    service: ReportController,
  },
  {
    specification: path.join(__dirname, '../api-specs/api-keys.spec.yaml'),
    service: ApiKeyController,
  },
]

const plugin = async fastify => {
  multiOptions.forEach(options =>
    fastify.register(openapiGlue, {
      ...options,
      prefix: '/api',
    }),
  )
}

export default plugin
