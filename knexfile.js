const path = require('path')
const config = require('config')
const dbConfig = config.get('services.db')
const {
  host,
  port,
  database,
  user,
  password,
  secure,
  poolMin = 2,
  poolMax = 10,
  debug = false
} = dbConfig

const { knexSnakeCaseMappers } = require('objection')
const env = process.env.NODE_ENV || 'development'
const pg = require('pg')
if (secure) {
  pg.defaults.ssl = true
}

module.exports = {
  client: 'postgresql',
  useNullAsDefault: true,
  connection: {
    host: host,
    database: database,
    user: user,
    password: password
  },
  pool: {
    min: poolMin,
    max: poolMax
  },
  debug,
  migrations: {
    tableName: 'migrations',
    directory: path.normalize(path.join(__dirname, '/db/migrations'))
  },
  seeds: {
    directory: path.normalize(path.join(__dirname, `/db/seeds/${env}`))
  },
  ...knexSnakeCaseMappers()
}
