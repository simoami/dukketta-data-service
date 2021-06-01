import { FastifyInstance } from 'fastify'
import fastifyPlugin from 'fastify-plugin'
import { URL } from 'url'
import {
  decodeToken,
  TokenResponse,
  ApiKeyResponse,
  checkReferrerRestrictions,
  checkIpRestrictions,
} from '@lib/jwt'
import { Token } from '@lib/enums'
import { Errors } from '@lib/errors'
import { includesDomainInCommaList } from '@lib/common'
const ignoredPaths = ['/healthz']
const REG_AUTH_HEADER = /^Bearer$/i
const badRequestErrorMessage = 'Format is Authorization: Bearer [token]'

export const accessTokenPlugin = fastifyPlugin(
  async (fastify: FastifyInstance) => {
    fastify.decorateRequest('accessToken', null)
    fastify.addHook('onRequest', async (req: FastifyRequest, rep: FastifyReply) => {
      const { url } = req.req
      if (ignoredPaths.indexOf(url) > -1) {
        return
      }
      try {
        let token
        if (req.cookies && req.cookies.token) {
          token = req.cookies.token
        } else if (req.headers && req.headers.authorization) {
          const parts = req.headers.authorization.split(' ')
          if (parts.length === 2) {
            const scheme = parts[0]
            token = parts[1]

            if (!REG_AUTH_HEADER.test(scheme)) {
              throw Errors.VALIDATION_ERROR(badRequestErrorMessage)
            }
          } else throw Errors.VALIDATION_ERROR(badRequestErrorMessage)
        }
        if (token) {
          let decodedToken: TokenResponse
          try {
            decodedToken = decodeToken<TokenResponse>(token, Token.AUTH_TOKEN)
          } catch (err) {}
          // TODO add blacklisted tokens with redis cache support
          // await checkInvalidatedToken(token)
          if (decodedToken) req.accessToken = decodedToken
        } else {
          let apiKeyJwt: string = req.query && req.query.key
          if (req.headers && req.headers['x-api-key']) {
            apiKeyJwt = req.headers['x-api-key']
          }
          if (apiKeyJwt) {
            if (apiKeyJwt.startsWith('Bearer ')) apiKeyJwt = apiKeyJwt.replace('Bearer ', '')
            let apiKeyToken: ApiKeyResponse
            try {
              apiKeyToken = decodeToken<ApiKeyResponse>(apiKeyJwt, Token.API_KEY)
            } catch (err) {}

            if (apiKeyToken) {
              // TODO add blacklisted tokens with redis cache support
              // await checkInvalidatedToken(apiKeyJwt);
              checkIpRestrictions(apiKeyToken, req.locals)
              const origin = req.req.Origin
              if (origin) {
                const referrerDomain = new URL(origin).hostname
                checkReferrerRestrictions(apiKeyToken, referrerDomain)
                if (apiKeyToken.referrerRestrictions) {
                  if (includesDomainInCommaList(apiKeyToken.referrerRestrictions, referrerDomain)) {
                    rep.header('Access-Control-Allow-Origin', origin)
                  }
                } else {
                  rep.header('Access-Control-Allow-Origin', '*')
                }
              }
              if (apiKeyToken) req.accessToken = apiKeyToken
            }
          }
        }
      } catch (err) {
        req.log.info(err)
        // don't fail request if token expired or has errors. not having the access token decoded is already enough.
        // rep.send(err)
      }
    })
  },
  {
    name: 'access-token',
    fastify: '>=2.x',
  },
)

declare module 'fastify' {
  // eslint-disable-next-line @typescript-eslint/interface-name-prefix
  interface FastifyRequest {
    accessToken: TokenResponse | ApiKeyResponse
  }
}
