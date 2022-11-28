import { FastifyInstance } from 'fastify'
import fastifyPlugin from 'fastify-plugin'
import { URL } from 'url'
import { Organization } from '@models/Organization'
import { IOrganizationService } from '@services/IOrganizationService'
import { container } from '../inversify.config'
import { TYPES } from '../typings/inversify'
const ignoredPaths = ['/healthz']
const isValid = subdomain => !!subdomain

export const tenantPlugin = fastifyPlugin(
  async (fastify: FastifyInstance) => {
    const organizationService = container.get<IOrganizationService>(TYPES.OrganizationService)
    fastify.decorateRequest('tenant', '')
    fastify.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
      const { url } = request.req
      if (ignoredPaths.indexOf(url) > -1) {
        return
      }
      try {
        const {
          headers: { referer },
        } = request
        let subdomain = request.headers['x-organization-id']
        if (!subdomain && referer) {
          subdomain = new URL(referer).pathname.split('/')[1]
        }

        if (isValid(subdomain)) {
          // request.log.info('request subdomain: %s', subdomain)
          const tenant = await organizationService
            .findByField({
              name: 'subdomain',
              value: subdomain,
            })
            .first()
          request.tenant = tenant
        } else {
          request.log.info('no valid subdomain identified:', subdomain)
        }
      } catch (err) {
        reply.send(err)
      }
    })
  },
  {
    name: 'tenant',
    fastify: '>=2.x',
  },
)

declare module 'fastify' {
  // eslint-disable-next-line @typescript-eslint/interface-name-prefix
  interface FastifyRequest {
    tenant: Organization
  }
}
