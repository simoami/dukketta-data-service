// implementation of the operations in the openapi specification
import Project from 'models/Project'
import Role from 'models/Role'
import { copy } from 'lib/common'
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
        roleId: role.id
      }
    ]

    return await Project.query()
      .insertGraph(data)
      .context(context)
  }

  async createFromTemplate(data, templateData, context) {
    data.entities = templateData.entities
    const project = await this.create(data, context)
    return project
  }

  async getProjectGraph(id) {
    const project = await this.findById(id).include('entities.groups.flows')
    const json = {
      ...copy(project, ['name', 'description', 'sortOrder', 'forecastYears', 'fiscalStartMonth']),
      entities: mapEntitiesToJson(project.entities)
    }
    return json
  }
}

function mapEntitiesToJson(entities) {
  return (entities || []).map(entity => ({
    ...copy(entity, ['name', 'description', 'sortOrder']),
    groups: mapGroupsToJson(entity.groups)
  }))
}

function mapGroupsToJson(groups) {
  return (groups || []).map(group => ({
    ...copy(group, ['name', 'description', 'sortOrder']),
    flows: mapFlowsToJson(group.flows)
  }))
}

function mapFlowsToJson(flows) {
  return (flows || []).map(flow => ({
    ...copy(flow, [
      'name',
      'description',
      'sortOrder',
      'type',
      'balanceSheet',
      'balanceSheetSubcategory',
      'cashFlow',
      'profitLoss',
      'profitLossSubcategory',
      'source'
    ]),
    loanData: flow.loanData
      ? {
          ...copy(flow.loanData, ['loanType'])
        }
      : null,
    source: flow.source
  }))
}
