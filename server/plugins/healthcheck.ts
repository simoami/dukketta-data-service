import fastifyPlugin from 'fastify-plugin'

export const healthcheckPlugin = fastifyPlugin(
  async (server, _opts, next) => {
    // Healthcheck endpoint`
    server.route({
      url: '/healthz',
      logLevel: 'warn',
      method: ['GET', 'HEAD'],
      handler: async (_request, reply) => {
        return reply.send('OK')
      },
    })
    next()
  },
  {
    name: 'healthcheck',
    fastify: '>=2.x',
  },
)
