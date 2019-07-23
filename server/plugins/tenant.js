import fastifyPlugin from 'fastify-plugin'
import AccountService from '../services/AccountService'
// import URL from 'url'

const ignoredUrls = ['/healthz']
const isValid = subdomain => !!subdomain

async function tenant(fastify, opts) {
  const accountService = new AccountService()
  fastify.decorate('lookupTenant', async (request, reply, next) => {
    const { url } = request.req
    if (ignoredUrls.indexOf(url) > -1) {
      return
    }
    try {
      if (request.headers && request.headers.host) {
        let host = request.headers.host.split(':')[0]
        host = host.trim()
        const parts = host.split('.')
        const subdomain = parts.length > 1 ? parts[0] : ''
        if (isValid(subdomain)) {
          fastify.log.info('request subdomain', subdomain)
          const matches = await accountService.findByField({ name: 'subdomain', value: subdomain })
          request.tenant = matches.length > 0 ? matches[0] : undefined
        } else {
          fastify.log.info('no valid subdomain identified', subdomain)
        }
      }
    } catch (err) {
      reply.send(err)
    }
  })
  fastify.addHook('onRequest', fastify.lookupTenant)
}

module.exports = fastifyPlugin(tenant, {
  name: 'tenant',
  fastify: '>=2.x'
})
