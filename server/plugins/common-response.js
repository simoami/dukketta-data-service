const fastifyPlugin = require('fastify-plugin')

function commonWrapper(req, rep, payload) {
  if (!payload || typeof payload != 'object') {
    return payload
  }

  const txnId = req.id
  const datetime = new Date().toISOString()
  const statusCode = rep.res.statusCode || 200

  return Object.assign(
    {
      txnId,
      datetime,
      statusCode
    },
    payload
  )
}

async function commonResponse(fastify, opts) {
  fastify.addHook('preSerialization', async (req, rep, payload) => {
    return commonWrapper(req, rep, payload)
  })
}

module.exports = fastifyPlugin(commonResponse, {
  name: 'common-response',
  fastify: '>=2.x'
})

module.exports.commonWrapper = commonWrapper
