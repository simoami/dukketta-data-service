import Fastify from 'fastify'
import config from 'config'
import uuidv4 from 'uuid/v4'

import tenant from 'plugins/tenant'
import accessToken from 'plugins/access-token'
import commonResponse from 'plugins/common-response'
import openApiSpec from 'plugins/openapi-spec'
import * as database from 'lib/database'

process.send = process.send || function() {}

function build(opts = {}) {
  const fastify = Fastify(opts)

  /* PLUGIN */
  // augment reply object with http error code methods. Sets recommended prod defaults.
  fastify.register(require('fastify-sensible'), { errorHandler: false })
  fastify.register(require('fastify-cookie'))
  if (opts.tenant) fastify.register(opts.tenant)
  if (opts.openApiSpec) fastify.register(opts.openApiSpec)
  if (opts.commonResponse) fastify.register(opts.commonResponse)
  if (opts.accessToken) fastify.register(opts.accessToken)

  /* DECORATOR */

  /*  ROUTES */
  // Healthcheck endpoint`
  fastify.get('/healthz', async () => 'OK')

  /* ERROR HANDLE */
  fastify.setErrorHandler(async (err, req, rep) => {
    const payload = { error: err.message }
    if (err && err.isBoom) {
      rep
        .code(err.output.statusCode)
        .type('application/json')
        .headers(err.output.headers)
      Object.assign(payload, err.data)
    }
    req.log.error(err)
    return commonResponse.commonWrapper(req, rep, payload)
  })
  fastify.server.setTimeout(config.get('serverTimeout'))

  /* READY */
  fastify.ready().then(() => {
    console.log('\nDEFINED ROUTES\n', fastify.printRoutes())
    if (require.main === module) {
      fastify.log.info('Setup database configuration')
      database.connect()
      fastify.log.info('Database Connected!')
    }
    // Below signal is sent to PM2 which expects it when setting
    // wait_ready: true in process file
    process.send('ready')
  })
  return fastify
}

const serve = async fastify => {
  try {
    await fastify.listen(config.get('port'), config.get('host'))
    console.info(`Fastify server listening on ${fastify.server.address().port}...`)
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

module.exports = build

if (require.main === module) {
  const fastify = build({
    logger: {
      level: 'info',
      redact: {
        paths: ['gotOptions', 'password', 'secret', 'token'],
        censor: '**'
      },
      useLevelLabels: true,
      changeLevelName: 'levelname'
    },
    requestIdHeader: 'x-request-id',
    genReqId: req => req.headers['x-request-id'] || uuidv4(),
    bodyLimit: Math.pow(1024, 2) * 50, // 50MB
    tenant,
    openApiSpec,
    commonResponse,
    accessToken
  })
  // successful connection, start server
  serve(fastify)

  // mongoose.connect(uri, { autoIndex: false, useNewUrlParser: true }).then(() => {
  //   console.info('Initializing Fastify API...')
  //   // successful connection, start server
  //   serve(fastify);
  // }, (err) => {
  //   // can't connect to db, exit
  //   fastify.log.error(err);
  //   process.exit(1);
  // });
}
