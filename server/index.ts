import 'reflect-metadata'
import 'module-alias/register'
import boom from '@hapi/boom'
import * as Sentry from '@sentry/node'
import fastify from 'fastify'
import fastifyBlipp from 'fastify-blipp'
import fastifyCookie from 'fastify-cookie'
import * as http from 'http'
import { AddressInfo } from 'net'
import uuidv4 from 'uuid/v4'
import config from 'config'
import { tenantPlugin } from '@plugins/tenant'
import openApiSpec from '@plugins/openapi-spec'
import { localsPlugin } from '@plugins/locals'
import { healthcheckPlugin } from '@plugins/healthcheck'
import { commonResponsePlugin, commonWrapper } from '@plugins/common-response'
import { accessTokenPlugin } from '@plugins/access-token'
import { rateLimiterPlugin } from '@plugins/rate-limiter'
import * as database from '@lib/database'
import { IConfigSentry } from './typings/config'

const sentryConfig = config.get<IConfigSentry>('services.sentry')
const sentryEnabled = !!(sentryConfig && sentryConfig.environment !== 'local')
process.send = process.send || (() => true)

async function build(opts: any = {}) {
  const server: fastify.FastifyInstance<
    http.Server,
    http.IncomingMessage,
    http.ServerResponse
  > = fastify(opts)

  /* PLUGIN */
  // augment reply object with http error code methods. Sets recommended prod defaults.
  server.register(fastifyBlipp)
  server.register(fastifyCookie)
  if (opts.localsPlugin) {
    server.register(opts.localsPlugin)
  }
  if (opts.tenantPlugin) {
    server.register(opts.tenantPlugin)
  }
  if (opts.commonResponsePlugin) {
    server.register(opts.commonResponsePlugin)
  }
  if (opts.accessTokenPlugin) {
    server.register(opts.accessTokenPlugin)
  }
  if (opts.rateLimiterPlugin) {
    // should be defined before binding routes
    server.register(opts.rateLimiterPlugin)
  }
  if (opts.openApiSpec) {
    server.register(opts.openApiSpec)
  }
  if (opts.healthcheckPlugin) {
    server.register(opts.healthcheckPlugin)
  }

  /* DECORATOR */

  /* ERROR HANDLER */
  server.setErrorHandler(async (error: boom & { validation: any }, req, rep) => {
    if (Array.isArray(error.validation)) {
      const validation = error.validation[0]
      error = boom.preconditionFailed(
        'Parameter `' + validation.dataPath.substr(1) + '` ' + validation.message,
      ) as any
    } else if (!error.isBoom) {
      error = boom.boomify(error)
    }

    const { statusCode, /* payload, */ headers } = error.output

    rep
      .code(statusCode)
      .type('application/json')
      .headers(headers)

    if (statusCode >= 400 && statusCode < 500) {
      req.log.info(error)
    } else {
      req.log.error(error)
    }

    // Sentry
    sentryEnabled &&
      statusCode >= 500 &&
      Sentry.withScope(scope => {
        scope.setUser({
          id: String(req.accessToken?.id ?? ''),
          ip_address: req.locals.ipAddress,
        })
        scope.setTag('organization', String(req.tenant?.id ?? ''))
        scope.setTag('path', `${req.raw.method} ${req.raw.url}`)
        scope.setTag('reqId', req.id)
        req.body && scope.setTag('body', JSON.stringify(req.body))
        Sentry.captureException(error)
      })

    return commonWrapper(req, rep, { error: error.message, ...error.data })
  })
  server.server.setTimeout(config.get<number>('serverTimeout'))

  /* READY */
  server.ready().then(() => {
    if (require.main === module) {
      server.log.info('Setup database configuration')
      database.connect()
      server.log.info('Database Connected!')
      if (sentryEnabled) {
        server.log.info(`Initialize Sentry client for ${sentryConfig.environment}`)
        Sentry.init(sentryConfig)
      }
    }
    // Below signal is sent to PM2 which expects it when setting
    // wait_ready: true in process file
    process.send('ready')
  })

  // successful connection, start server
  try {
    await server.listen(config.get<number>('port'), config.get<string>('host'))
    server.blipp()
    console.info(`Server listening on port ${(server.server.address() as AddressInfo).port}`)
  } catch (err) {
    server.log.error(err)
    process.exit(1)
  }

  if (require.main === module) {
    process.on('uncaughtException', error => {
      console.error(error)
    })
    process.on('unhandledRejection', error => {
      console.error(error)
    })
  }
  return server
}

export default build

if (require.main === module) {
  build({
    logger: {
      prettyPrint: process.env.NODE_ENV !== 'production',
      level: 'info',
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.refreshToken',
          'req.headers.token',
          'req.headers.cookie',
          'req.headers["x-api-key"]',
          'gotOptions',
          'password',
          'secret',
          'token',
          'refreshToken',
        ],
        censor: '**',
      },
      useLevelLabels: true,
      levelKey: 'levelname',
      // timestamp: pino.stdTimeFunctions.epochTime,
      messageKey: 'message',
      serializers: {
        req(req) {
          return {
            type: 'TxnStart',
            method: req.method,
            url: req.url,
            headers: req.headers,
            parameters: req.parameters,
            hostname: req.hostname,
            remoteAddress: req.ip,
            remotePort: req.connection.remotePort,
          }
        },
        res(res) {
          return {
            type: 'TxnEnd',
            statusCode: res.statusCode,
            headers: res.headers,
          }
        },
        // err: () => ({ xxx: 'xxx' }), // pino.stdSerializers.err
      },
    },
    requestIdHeader: 'x-request-id',
    genReqId: req => req.headers['x-request-id'] || uuidv4(),
    bodyLimit: Math.pow(1024, 2) * 50, // 50MB
    localsPlugin,
    tenantPlugin,
    openApiSpec,
    commonResponsePlugin,
    accessTokenPlugin,
    healthcheckPlugin,
    rateLimiterPlugin,
  })
}

// declare module 'fastify' {
//   interface FastifyRequest<
//     HttpRequest,
//     Query = fastify.DefaultQuery,
//     Params = fastify.DefaultParams,
//     Headers = fastify.DefaultHeaders,
//     Body = any
//   > {
//     cookies: Dict<string>
//     authed: boolean
//     ip: string
//     hostname: string
//     doc: Partial<Security.Doc>
//   }

//   interface CookieSerializeOptions {
//     domain?: string;
//     encode?(val: string): string;
//     expires?: Date;
//     httpOnly?: boolean;
//     maxAge?: number;
//     path?: string;
//     sameSite?: boolean | 'lax' | 'strict';
//     secure?: boolean;
//     signed?: boolean;
//   }

//   interface FastifyReply<HttpResponse> {
//     /**
//      * Set response cookie
//      * @param name Cookie name
//      * @param value Cookie value
//      * @param options Serialize options
//      */
//     setCookie(
//       name: string,
//       value: string,
//       options?: CookieSerializeOptions
//     ): FastifyReply<HttpResponse>;
//   }
// }
