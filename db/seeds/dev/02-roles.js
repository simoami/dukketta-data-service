import TABLES from '../../lib/tables'
exports.seed = function(knex, Promise) {
  return Promise.all([
    knex(TABLES.ROLES).insert({
      id: 1,
      name: 'Account Owner',
      slug: 'account_owner',
      scope: 'user',
      description:
        'User who creates the account or is delegated the Owner role. Account Owners have global control over the account'
    }),
    knex(TABLES.ROLES).insert({
      id: 2,
      name: 'Administrator',
      slug: 'admin',
      scope: 'user',
      description:
        'Administrators can access and change everything except subscriptions and billing'
    }),
    knex(TABLES.ROLES).insert({
      id: 3,
      name: 'Member',
      slug: 'member',
      scope: 'user',
      description:
        'Members can create projects and manage their own projects. They can view or manage other projects subject to project-specific permissions'
    }),
    knex(TABLES.ROLES).insert({
      id: 4,
      name: 'Project Owner',
      slug: 'project_owner',
      scope: 'project',
      description:
        'Auto assigned to the member creating the project and is allowed to handle all aspects of the project including deleting the project or inviting contributers, observers and guests to the project'
    }),
    knex(TABLES.ROLES).insert({
      id: 5,
      name: 'Collaborator',
      slug: 'collaborator',
      scope: 'project',
      description:
        'Users who are invited to contribute to the project. They can view, edit, export the project and invite other contributers'
    }),
    knex(TABLES.ROLES).insert({
      id: 6,
      name: 'Observer',
      slug: 'observer',
      scope: 'project',
      description:
        'Observers are given limited access to a given project. They can drill down to flow reports'
    }),
    knex(TABLES.ROLES).insert({
      id: 7,
      name: 'Guest',
      slug: 'guest',
      scope: 'project',
      description:
        'Guests can only view a signle report via a shared link without the ability to drill down to flow reports'
    })
  ])
    .then(() => {
      return Promise.all([
        knex(TABLES.PERMISSIONS).insert({
          id: 1,
          name: 'Create Project',
          slug: 'projects:create'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 2,
          name: 'View Project',
          slug: 'projects:view'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 3,
          name: 'Edit Project',
          slug: 'projects:edit'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 4,
          name: 'Delete Project',
          slug: 'projects:delete'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 5,
          name: 'Share Project',
          slug: 'projects:share'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 6,
          name: 'View Report',
          slug: 'reports:view'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 7,
          name: 'Export Report',
          slug: 'reports:export'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 8,
          name: 'Manage Users',
          slug: 'users:manage'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 9,
          name: 'Manage App Settings',
          slug: 'account:settings:manage'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 10,
          name: 'Manage Account',
          slug: 'accounts:subscription:manage'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 100,
          name: 'Access Projects',
          slug: 'module:projects'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 101,
          name: 'Access Flows',
          slug: 'module:flows'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 102,
          name: 'Access Reports',
          slug: 'module:reports'
        }),
        knex(TABLES.PERMISSIONS).insert({
          id: 103,
          name: 'Access Account Settings',
          slug: 'module:account'
        })
      ])
    })
    .then(() => {
      return Promise.all([
        // User Role: Account Owner
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 1
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 2
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 3
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 4
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 5
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 6
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 7
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 8
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 9
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 10
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 100
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 101
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 102
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 1,
          permission_id: 103
        }),
        // User Role: Administrator
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 1
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 2
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 3
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 4
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 5
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 6
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 7
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 8
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 9
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 100
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 101
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 102
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 2,
          permission_id: 103
        }),
        // User Role: Member
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 3,
          permission_id: 1
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 3,
          permission_id: 100
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 3,
          permission_id: 101
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 3,
          permission_id: 102
        }),
        // Project Role: Owner
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 4,
          permission_id: 2
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 4,
          permission_id: 3
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 4,
          permission_id: 4
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 4,
          permission_id: 5
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 4,
          permission_id: 6
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 4,
          permission_id: 7
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 4,
          permission_id: 100
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 4,
          permission_id: 101
        }),
        // Project Role: Collaborator
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 5,
          permission_id: 2
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 5,
          permission_id: 3
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 5,
          permission_id: 5
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 5,
          permission_id: 6
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 5,
          permission_id: 7
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 5,
          permission_id: 100
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 5,
          permission_id: 101
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 5,
          permission_id: 102
        }),
        // Project Role: Observer
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 6,
          permission_id: 2
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 6,
          permission_id: 3
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 6,
          permission_id: 6
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 6,
          permission_id: 7
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 6,
          permission_id: 100
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 6,
          permission_id: 101
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 6,
          permission_id: 102
        }),
        // Project Role: Guest
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 7,
          permission_id: 6
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 7,
          permission_id: 7
        }),
        knex(TABLES.ROLE_TO_PERMISSIONS).insert({
          role_id: 7,
          permission_id: 102
        })
      ])
    })
}
