import 'reflect-metadata'
import 'module-alias/register'
import Crypto from 'crypto'
import config from 'config'
import { hashPassword, loginToken } from '@lib/jwt'
import { IConfigAuthService } from '@typings/config'
const authConfig = config.get<IConfigAuthService>('services.auth')

// test user id
const TEST_ID = 0

const cmds = {
  token: () => getToken(parseInt(process.argv[3]), process.argv[4]),
  secret: () => createSecret(),
  hash: () => hash(process.argv[3]),
}

if (cmds[process.argv[2]]) {
  cmds[process.argv[2]]()
}

// Randomly create a safe secret for usage in the server
function createSecret() {
  const secret = Crypto.randomBytes(256).toString('base64')
  console.log('Randomly generated secret for usage in JWT_SECRET environment variable:\n')
  console.log("export JWT_SECRET='" + secret + "'")
}

// Obtain a JWT auth token for test purposes
async function getToken(id: number = TEST_ID, version: string | number = authConfig.version) {
  console.log(`JWT authentication token for test user with id ${id} and version ${version} is:`)
  console.log(await loginToken({ id }))
}

// Get a password hash
async function hash(password) {
  if (!password) {
    console.log('Password is required to generate hash...')
    return
  }
  const hash = await hashPassword(password)
  console.log(`Password hash is ${hash}`)
}
