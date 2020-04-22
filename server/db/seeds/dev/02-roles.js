import TABLES from '../../lib/tables'
exports.seed = async knex => {
  await knex(TABLES.ROLES).insert({
    id: 1,
    name: 'Account Owner',
    slug: 'account_owner',
    scope: 'user',
    description: 'User who creates the account or is delegated the Owner role. Account Owners have global control over the account',
  })
  await knex(TABLES.ROLES).insert({
    id: 2,
    name: 'Administrator',
    slug: 'admin',
    scope: 'user',
    description: 'Administrators can access and change everything except subscriptions and billing',
  })
  await knex(TABLES.ROLES).insert({
    id: 3,
    name: 'Member',
    slug: 'member',
    scope: 'user',
    description:
      'Members can create projects and manage their own projects. They can view or manage other projects subject to project-specific permissions',
  })
  await knex(TABLES.ROLES).insert({
    id: 4,
    name: 'Project Owner',
    slug: 'project_owner',
    scope: 'project',
    description:
      'Auto assigned to the member creating the project and is allowed to handle all aspects of the project including deleting the project or inviting contributers, observers and guests to the project',
  })
  await knex(TABLES.ROLES).insert({
    id: 5,
    name: 'Collaborator',
    slug: 'collaborator',
    scope: 'project',
    description:
      'Users who are invited to contribute to the project. They can view, edit, export the project and invite other contributers',
  })
  await knex(TABLES.ROLES).insert({
    id: 6,
    name: 'Observer',
    slug: 'observer',
    scope: 'project',
    description: 'Observers are given limited access to a given project. They can drill down to flow reports',
  })
  await knex(TABLES.ROLES).insert({
    id: 7,
    name: 'Guest',
    slug: 'guest',
    scope: 'project',
    description: 'Guests can only view a signle report via a shared link without the ability to drill down to flow reports',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 1,
    name: 'Create Project',
    slug: 'projects:create',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 2,
    name: 'View Project',
    slug: 'projects:read',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 3,
    name: 'Edit Project',
    slug: 'projects:update',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 4,
    name: 'Delete Project',
    slug: 'projects:delete',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 5,
    name: 'Share Project',
    slug: 'projects:share',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 6,
    name: 'View Report',
    slug: 'reports:read',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 7,
    name: 'Export Report',
    slug: 'reports:export',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 8,
    name: 'Manage Users',
    slug: 'users:manage',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 9,
    name: 'Manage App Settings',
    slug: 'account:settings:manage',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 10,
    name: 'Manage Account',
    slug: 'organizations:subscription:manage',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 100,
    name: 'Access Projects',
    slug: 'module:projects',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 101,
    name: 'Access Flows',
    slug: 'module:flows',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 102,
    name: 'Access Reports',
    slug: 'module:reports',
  })
  await knex(TABLES.PERMISSIONS).insert({
    id: 103,
    name: 'Access Account Settings',
    slug: 'module:account',
  })
  // User Role: Account Owner
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 1,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 2,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 3,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 4,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 5,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 6,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 7,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 8,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 9,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 10,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 100,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 101,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 102,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 1,
    permission_id: 103,
  })
  // User Role: Administrator
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 1,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 2,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 3,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 4,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 5,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 6,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 7,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 8,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 9,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 100,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 101,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 102,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 2,
    permission_id: 103,
  })
  // User Role: Member
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 3,
    permission_id: 1,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 3,
    permission_id: 100,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 3,
    permission_id: 101,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 3,
    permission_id: 102,
  })
  // Project Role: Owner
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 4,
    permission_id: 2,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 4,
    permission_id: 3,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 4,
    permission_id: 4,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 4,
    permission_id: 5,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 4,
    permission_id: 6,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 4,
    permission_id: 7,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 4,
    permission_id: 100,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 4,
    permission_id: 101,
  })
  // Project Role: Collaborator
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 5,
    permission_id: 2,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 5,
    permission_id: 3,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 5,
    permission_id: 5,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 5,
    permission_id: 6,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 5,
    permission_id: 7,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 5,
    permission_id: 100,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 5,
    permission_id: 101,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 5,
    permission_id: 102,
  })
  // Project Role: Observer
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 6,
    permission_id: 2,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 6,
    permission_id: 3,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 6,
    permission_id: 6,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 6,
    permission_id: 7,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 6,
    permission_id: 100,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 6,
    permission_id: 101,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 6,
    permission_id: 102,
  })
  // Project Role: Guest
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 7,
    permission_id: 6,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 7,
    permission_id: 7,
  })
  await knex(TABLES.ROLE_TO_PERMISSIONS).insert({
    role_id: 7,
    permission_id: 102,
  })
}
