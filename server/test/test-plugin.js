const t = require("tap");
const test = t.test;
const Fastify = require("fastify");
const buildFastify = require("../index.js");

const specification = "../swagger/projects.spec.json";
const service = require("../services/ProjectService.js");

const opts = {
  specification,
  service
};

test("testing healthcheck", t => {
  // t.plan(2);
  // const fastify = Fastify();
  // fastify.register(fastifyPlugin, opts);
  const fastify = buildFastify()

  t.tearDown(() => fastify.close())

  fastify.inject(
    {
      method: "GET",
      url: "/healthz",
      payload: undefined,
      headers: undefined 
    },
    (err, res) => {
      t.error(err);
      t.strictEqual(res.statusCode, 200);
      t.deepEqual(res.payload, 'OK');
      t.end()
    }
  );
});



