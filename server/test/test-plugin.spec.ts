process.env.PORT = '3003'
import 'module-alias/register'
import 'reflect-metadata'
import { healthcheckPlugin } from '../plugins/healthcheck'
import buildFastify from '../'

// const specification = '../swagger/projects.spec.json'
// const service = require('../services/ProjectService.js')

// const opts = {
//   specification,
//   service
// }

describe('testing healthcheck', () => {
  // t.plan(2);
  // const fastify = Fastify();
  // fastify.register(fastifyPlugin, opts);
  // const fastify = await buildFastify()
  let fastify
  beforeEach(async () => {
    fastify = await buildFastify({ healthcheckPlugin })
  })
  afterEach(() => fastify.close())

  it('should respond to a healthcheck request', async () => {
    const res = await fastify.inject({
      method: 'GET',
      url: '/healthz',
      payload: undefined,
      headers: undefined,
    })
    expect(res.statusCode).toEqual(200)
    expect(res.payload).toEqual('OK')
  })
})
