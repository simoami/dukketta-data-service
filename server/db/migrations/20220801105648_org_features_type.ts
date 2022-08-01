import * as Knex from 'knex'
import TABLES from '../lib/tables'

export async function up(knex: Knex): Promise<any> {
  await knex.schema.alterTable(TABLES.ORGANIZATIONS, table => {
    table
      .string('features', 1000)
      .defaultTo('')
      .alter()
  })
  await knex.schema.alterTable(TABLES.PLANS, table => {
    table
      .string('features', 1000)
      .defaultTo('')
      .alter()
  })

  // update records accordingly
  await knex(TABLES.ORGANIZATIONS)
    .update({
      features: '',
    })
    .where('features', '[]')
  await knex(TABLES.PLANS)
    .update({
      features: '',
    })
    .where('features', '[]')
}

export async function down(knex: Knex): Promise<any> {
  await knex(TABLES.ORGANIZATIONS)
    .update({
      features: '[]',
    })
    .where('features', '')
  await knex(TABLES.PLANS)
    .update({
      features: '[]',
    })
    .where('features', '')

  // update records accordingly
  await knex.schema.alterTable(TABLES.ORGANIZATIONS, table => {
    table
      .json('features')
      .defaultTo([])
      .alter()
  })
  await knex.schema.alterTable(TABLES.PLANS, table => {
    table
      .json('features')
      .defaultTo([])
      .alter()
  })
}
