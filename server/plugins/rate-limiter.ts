import { FastifyInstance } from 'fastify'
import fastifyPlugin from 'fastify-plugin'
import config from 'config'
import ms from 'ms'
import {
  // RateLimiterRedis,
  RateLimiterMemory,
  // BurstyRateLimiter,
  RateLimiterRes,
} from 'rate-limiter-flexible'
import { Errors } from '@lib/errors'
import { IConfigRateLimits } from '@typings/config'
import { decodeToken, ApiKeyResponse } from '@lib/jwt'
import { Token } from '@lib/enums'

const rateLimitConfig = config.get<IConfigRateLimits>('rateLimits')

/*
  bruteForceCount: 5
  bruteForceDelay: 250
  bruteForceTime: 300000
  publicRateLimitMax: 1000
  publicRateLimitTime: 60000
  rateLimitMax: 1000
  rateLimitTime: 1m
*/

const rateLimiter = new RateLimiterMemory({
  // redis: client,
  keyPrefix: 'ratelimit',
  points: rateLimitConfig.rateLimitMax,
  duration: ms(rateLimitConfig.rateLimitTime) / 1000,
})
const publicRateLimiter = new RateLimiterMemory({
  // redis: client,
  keyPrefix: 'public-ratelimit',
  points: rateLimitConfig.publicRateLimitMax,
  duration: ms(rateLimitConfig.publicRateLimitTime) / 1000,
})

const apiRateConsume = (req: FastifyRequest, rep: FastifyReply) => {
  rep.header('X-Rate-Limit-Type', 'api-key')
  rep.header('X-RateLimit-Limit', rateLimitConfig.rateLimitMax)
  return rateLimiter.consume(req.ip, 1)
}
const publicRateConsume = (req: FastifyRequest, rep: FastifyReply) => {
  rep.header('X-Rate-Limit-Type', 'public')
  rep.header('X-RateLimit-Limit', rateLimitConfig.publicRateLimitMax)
  return publicRateLimiter.consume(req.ip, 1)
}

export const rateLimiterPlugin = fastifyPlugin(
  async (fastify: FastifyInstance, _opts, next) => {
    fastify.addHook('onRoute', routeOptions => {
      // if (routeOptions.config && typeof routeOptions.config.rateLimit === 'undefined') {
      buildRouteRate(routeOptions)
      // }
    })
    next()
  },
  {
    name: 'rateLimiter',
    fastify: '>=2.x',
  },
)

function buildRouteRate(routeOptions) {
  if (Array.isArray(routeOptions.preHandler)) {
    routeOptions.preHandler.push(preHandler)
  } else if (typeof routeOptions.preHandler === 'function') {
    routeOptions.preHandler = [routeOptions.preHandler, preHandler]
  } else {
    routeOptions.preHandler = [preHandler]
  }

  async function preHandler(request: FastifyRequest, reply: FastifyReply) {
    try {
      let rateConsumeFn = publicRateConsume
      let apiKeyJwt: string = request.query && request.query.key
      if (request.headers && request.headers['x-api-key']) {
        apiKeyJwt = request.headers['x-api-key']
      }
      if (apiKeyJwt) {
        try {
          if (apiKeyJwt.startsWith('Bearer ')) apiKeyJwt = apiKeyJwt.replace('Bearer ', '')
          const details = (await decodeToken(apiKeyJwt, Token.API_KEY)) as ApiKeyResponse
          if (details.organizationId) {
            rateConsumeFn = apiRateConsume
          }
        } catch (error) {}
      }
      const res: RateLimiterRes = await rateConsumeFn(request, reply)
      reply.header('X-RateLimit-Remaining', res.remainingPoints)
      reply.header('X-RateLimit-Reset', new Date(Date.now() + res.msBeforeNext))
    } catch (err) {
      if (err instanceof Error) {
        // If some Redis error and `insuranceLimiter` is not set
        throw Errors.INTERNAL_SERVER_ERROR(err.message)
      } else {
        // Not enough points to consume
        const res = err as RateLimiterRes
        reply.header('X-RateLimit-Remaining', res.remainingPoints)
        reply.header('Retry-After', Math.round(res.msBeforeNext / 1000) || 1)
        const error = Errors.TOO_MANY_REQUESTS('Rate limit exceeded')
        // reply.send(error)
        throw error
      }
    }
  }
}
