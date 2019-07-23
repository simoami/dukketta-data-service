const fastifyPlugin = require('fastify-plugin')
import Auth from 'lib/auth'

const ignoredUrls = ['/healthz']
const REG_AUTH_HEADER = /^Bearer$/i
const badRequestErrorMessage = 'Format is Authorization: Bearer [token]'

async function accessToken(fastify, opts) {
  fastify.decorate('verifyAuthToken', async (req, rep, next) => {
    const { url } = req.req
    if (ignoredUrls.indexOf(url) > -1) {
      return
    }
    try {
      let token
      if (req.cookies && req.cookies.token) {
        token = req.cookies.token
      } else if (req.headers && req.headers.authorization) {
        let parts = req.headers.authorization.split(' ')
        if (parts.length === 2) {
          let scheme = parts[0]
          token = parts[1]

          if (!REG_AUTH_HEADER.test(scheme)) {
            return rep.badRequest(badRequestErrorMessage)
          }
        } else {
          return rep.badRequest(badRequestErrorMessage)
        }
      }
      if (token) {
        let decodedToken = await Auth.decodeToken(token, Auth.token.AUTH)
        req.accessToken = decodedToken
        // await req.jwtVerify()
      }
    } catch (err) {
      // don't fail request if token expired or has errors. not having the access token decoded is already enough.
      // rep.send(err)
    }
  })
  fastify.addHook('onRequest', fastify.verifyAuthToken)
}

module.exports = fastifyPlugin(accessToken, {
  name: 'access-token',
  fastify: '>=2.x'
})
