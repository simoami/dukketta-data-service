import TABLES from '../../lib/tables'
exports.seed = async function (knex) {
  await knex(TABLES.PLANS).insert({
    id: 'b2fa059b-c9ff-4e75-ae3a-3750e0430001',
    name: 'Free Trial',
    duration: 15,
    price: 0,
    maxProjects: 1,
    maxUsers: 1,
    maxForecastYears: 3,
    features: [],
  })
  await knex(TABLES.PLANS).insert({
    id: 'b2fa059b-c9ff-4e75-ae3a-3750e0430002',
    name: 'Starter',
    duration: 30,
    price: 15,
    maxProjects: 1,
    maxUsers: 1,
    maxForecastYears: 3,
    features: [],
  })
  await knex(TABLES.PLANS).insert({
    id: 'b2fa059b-c9ff-4e75-ae3a-3750e0430003',
    name: 'Small Business',
    duration: 30,
    price: 25,
    maxProjects: 5,
    maxUsers: 5,
    maxForecastYears: 5,
    features: [],
  })
  await knex(TABLES.ACCOUNTS).insert({
    id: 'fd854230-b218-4710-9003-e85f9b650001',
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
    planId: 'b2fa059b-c9ff-4e75-ae3a-3750e0430002',
  })
  await knex(TABLES.ACCOUNTS).insert({
    id: 'fd854230-b218-4710-9003-e85f9b650002',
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
    planId: 'b2fa059b-c9ff-4e75-ae3a-3750e0430002',
  })
  // Admin user membership with Dukketta
  await knex(TABLES.MEMBERSHIPS).insert({
    organizationId: 'fd854230-b218-4710-9003-e85f9b650001',
    userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
    roleId: 1,
  })
  // Admin user membership with Northwind
  await knex(TABLES.MEMBERSHIPS).insert({
    organizationId: 'fd854230-b218-4710-9003-e85f9b650002',
    userId: '0f2b8666-1669-46e8-8422-c759ebb7cdc7',
    roleId: 2,
  })
  // Test user membership with Dukketta
  await knex(TABLES.MEMBERSHIPS).insert({
    organizationId: 'fd854230-b218-4710-9003-e85f9b650001',
    userId: '61c71131-0ab9-4469-9398-3a8b24f94c13',
    roleId: 2,
  })
  // Test user membership with Northwind
  await knex(TABLES.MEMBERSHIPS).insert({
    organizationId: 'fd854230-b218-4710-9003-e85f9b650002',
    userId: '61c71131-0ab9-4469-9398-3a8b24f94c13',
    roleId: 3,
  })
}
