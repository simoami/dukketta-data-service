import TABLES from '../../lib/tables'
exports.seed = async function(knex) {
  await knex(TABLES.PLANS).insert({
    id: 1,
    name: 'Free Trial',
    duration: 15,
    price: 0,
    maxProjects: 1,
    maxUsers: 1,
    maxForecastYears: 3,
    features: [],
  })
  await knex(TABLES.PLANS).insert({
    id: 2,
    name: 'Starter',
    duration: 30,
    price: 15,
    maxProjects: 1,
    maxUsers: 1,
    maxForecastYears: 3,
    features: [],
  })
  await knex(TABLES.PLANS).insert({
    id: 3,
    name: 'Small Business',
    duration: 30,
    price: 25,
    maxProjects: 5,
    maxUsers: 5,
    maxForecastYears: 5,
    features: [],
  })
  await knex(TABLES.ORGANIZATIONS).insert({
    id: 1,
    name: 'Dukketta',
    subdomain: 'dukketta',
    currentPeriodEnds: null,
    stripeSubscriptionId: null,
    stripeCustomerId: null,
    active: true,
    maxProjects: 10,
    maxUsers: 5,
    maxForecastYears: 5,
    features: [],
    planId: 2,
  })
  await knex(TABLES.ORGANIZATIONS).insert({
    id: 2,
    name: 'Northwind',
    subdomain: 'northwind',
    currentPeriodEnds: null,
    stripeSubscriptionId: null,
    stripeCustomerId: null,
    active: true,
    maxProjects: 10,
    maxUsers: 5,
    maxForecastYears: 5,
    features: [],
    planId: 2,
  })
  // Admin user membership with Dukketta
  await knex(TABLES.MEMBERSHIPS).insert({
    organizationId: 1,
    userId: 1,
    roleId: 1,
  })
  // Admin user membership with Northwind
  await knex(TABLES.MEMBERSHIPS).insert({
    organizationId: 2,
    userId: 1,
    roleId: 2,
  })
  // Test user membership with Dukketta
  await knex(TABLES.MEMBERSHIPS).insert({
    organizationId: 1,
    userId: 2,
    roleId: 2,
  })
  // Test user membership with Northwind
  await knex(TABLES.MEMBERSHIPS).insert({
    organizationId: 2,
    userId: 2,
    roleId: 3,
  })
}
