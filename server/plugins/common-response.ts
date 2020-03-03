import { FastifyInstance } from 'fastify'
import fastifyPlugin from 'fastify-plugin'

export const commonWrapper = (req: FastifyRequest, rep: FastifyReply, payload) => {
  if (!payload || typeof payload !== 'object') {
    return payload
  }

  const txnId = req.id
  const datetime = new Date().toISOString()
  const statusCode = rep.res.statusCode || 200

  return {
    txnId,
    datetime,
    statusCode,
    ...payload,
  }
}

export const commonResponsePlugin = fastifyPlugin(
  async (fastify: FastifyInstance) => {
    fastify.addHook('preSerialization', async (req, rep, payload) => {
      return commonWrapper(req, rep, payload)
    })
  },
  {
    name: 'common-response',
    fastify: '>=2.x',
  },
)
