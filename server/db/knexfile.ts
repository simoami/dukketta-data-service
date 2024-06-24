process.env.NODE_CONFIG_DIR = '../../config'
require('ts-node/register')
import { normalize, join } from 'path'
import config from 'config'
import { knexSnakeCaseMappers } from 'objection'
import pg from 'pg'
import { IConfigDBService } from '@typings/config'

const dbConfig = config.get<IConfigDBService>('services.db')
const {
  host,
  port,
  database,
  user,
  password,
  secure,
  poolMin = 2,
  poolMax = 10,
  debug = false,
  env = 'development',
} = dbConfig
if (secure) {
  pg.ssl = true
}

const knexConfig = {
  client: 'postgresql',
  connection: {
    database: database,
    host: host,
    port: port,
    password: password,
    user: user,
  },
  debug,
  asyncStackTrace: debug,
  migrations: {
    directory: normalize(join(__dirname, '/migrations')),
    tableName: 'migrations',
  },
  pool: {
    max: poolMax,
    min: poolMin,
  },
  seeds: {
    directory: normalize(join(__dirname, `/seeds/${env}`)),
  },
  useNullAsDefault: true,
  ...knexSnakeCaseMappers(),
}

export default knexConfig
module.exports = knexConfig
