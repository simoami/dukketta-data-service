import Knex from 'knex'
import { Model } from 'objection'
import config from 'config'
const dbConfig = config.get('services.db')

import knexConfig from '../../knexfile'

let knex

export async function connect() {
  if (!knex) {
    knex = Knex(knexConfig)
    Model.knex(knex)
  }
  await knex.raw('select 1+1 as result')
  return knex
}

export function disconnect() {
  return new Promise((resolve, reject) => {
    if (!knex) {
      resolve()
      return
    }

    knex.destroy(error => {
      if (error) {
        reject(error)
      } else {
        knex = null
        resolve()
      }
    })
  })
}
