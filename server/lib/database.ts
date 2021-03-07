import Knex from 'knex'
import { Model } from 'objection'

import knexConfig from '../db/knexfile'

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
  return new Promise<void>((resolve, reject) => {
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
