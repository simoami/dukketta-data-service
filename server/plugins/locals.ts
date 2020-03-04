import { FastifyInstance } from 'fastify'
import fastifyPlugin from 'fastify-plugin'

export const localsPlugin = fastifyPlugin(
  async (fastify: FastifyInstance) => {
    fastify.decorateRequest('locals', {})
    fastify.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        request.locals = {
          ipAddress: request.ip,
          userAgent: request.headers['user-agent'],
          referrer: request.headers.referer,
        }
      } catch (err) {
        reply.send(err)
      }
    })
  },
  {
    name: 'locals',
    fastify: '>=2.x',
  },
)

export interface IRequestLocals {
  ipAddress: string
  userAgent: string | null
  referrer: string | null
}

declare module 'fastify' {
  // eslint-disable-next-line @typescript-eslint/interface-name-prefix
  interface FastifyRequest {
    locals: IRequestLocals
  }
}
