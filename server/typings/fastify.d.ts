/* eslint-disable @typescript-eslint/interface-name-prefix */
import fastify = require('fastify')

declare global {
  type FastifyMiddleware = fastify.FastifyMiddleware<
    http.Server,
    http.IncomingMessage,
    http.ServerResponse
  >
  type FastifyRequest = fastify.FastifyRequest<http.IncomingMessage>
  type FastifyReply = fastify.FastifyReply<http.ServerResponse>
}

declare module 'fastify' {
  export interface FastifyRequest<HttpRequest> {
    headers?: Dict<string>
  }
  export interface FastifyReply<HttpResponse> {
    getHeader: (key: string) => string
    hasHeader: (key: string) => boolean
  }
  export interface FastifyInstance<HttpServer, HttpRequest, HttpResponse> {
    blipp(): void
  }
}
