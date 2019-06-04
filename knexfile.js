const config = require('config')
const dbConfig = config.get('services.dbConfig')
const { host, port, database, user, password } = dbConfig;
const { knexSnakeCaseMappers } = require('objection');

// const pg = require('pg');
// pg.defaults.ssl = true;

module.exports = {
  client: 'postgresql',
  connection: {
    host: host,
    database: database,
    user: user,
    password: password
  },
  pool: {
    min: 2,
    max: 10
  },
  migrations: {
    tableName: 'migrations'
  },
  ...knexSnakeCaseMappers()
};
