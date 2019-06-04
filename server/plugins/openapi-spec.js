import openapiGlue from 'fastify-openapi-glue';
import ProjectService from 'services/ProjectService';
import EntityService from 'services/EntityService';
import GroupService from 'services/GroupService';
import FlowService from 'services/FlowService';
import ProjectTemplateService from 'services/ProjectTemplateService';
import path from 'path'

const multiOptions = [
  {
    specification: path.join(__dirname, '../swagger/projects.spec.json'),
    service: opts => new ProjectService(opts)
  },
  {
    specification: path.join(__dirname, '../swagger/project-templates.spec.json'),
    service: opts => new ProjectTemplateService(opts)
  },
  {
    specification: path.join(__dirname, '../swagger/entities.spec.json'),
    service: opts => new EntityService(opts)
  },
  {
    specification: path.join(__dirname, '../swagger/groups.spec.json'),
    service: opts => new GroupService(opts)
  },
  {
    specification: path.join(__dirname, '../swagger/flows.spec.json'),
    service: opts => new FlowService(opts)
  }
];

module.exports = async function (fastify, opts) {
  multiOptions.forEach(options => fastify.register(openapiGlue, options));
};
