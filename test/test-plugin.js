const t = require("tap");
const test = t.test;
const Fastify = require("fastify");
const fastifyPlugin = require("../index.js");

const specification = "../openApi.json";
const service = require("../service.js");

const opts = {
  specification,
  service
};


test("testing addPet", t => {
  t.plan(2);
  const fastify = Fastify();
  fastify.register(fastifyPlugin, opts);

  fastify.inject(
    {
      method: "POST",
      url: "/v2/pet",
      payload: undefined, //insert body data here!!
      headers: undefined 
    },
    (err, res) => {
      t.error(err);
      t.strictEqual(res.statusCode, 200);
    }
  );
});



