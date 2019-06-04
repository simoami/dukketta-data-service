exports.up = function(knex, Promise) {
  return knex.schema
    .createTable('projects', table => {
      table
        .string('id', 36)
        .primary();
      table
        .string('user_id', 36)
        .notNullable()
        // .references('id')
        // .inTable('users')
        // .onDelete('SET NULL')
        .index();
      table.string('name').notNullable()
      table.string('description')
      table.string('start_period', 10).notNullable()
      table
        .enu('currency', ['usd', 'eur'])
        .defaultTo('usd')
        .notNullable()
      table.integer('forecast_years').defaultTo(1)
      table.integer('fiscal_start_month').defaultTo(1)
      table.string('template_id')
      table.timestamp('created_at', { useTz: false }).defaultTo(knex.fn.now()).notNullable()
      table.string('created_by').notNullable()
      table.timestamp('updated_at', { useTz: false })
      table.string('updated_by')
      table.integer('sort_order').unsigned().defaultTo(0)
    })
    .createTable('entities', table => {
      table.string('id', 36).primary();
      table
        .string('user_id', 36)
        .notNullable()
        // .references('id')
        // .inTable('users')
        // .onDelete('SET NULL')
        .index();
      table
        .string('project_id', 36)
        .notNullable()
        .references('id')
        .inTable('projects')
        .onDelete('CASCADE')
        .index();
      table.string('name').notNullable()
      table.string('description')
      table.timestamp('created_at', { useTz: false }).defaultTo(knex.fn.now())
      table.string('created_by').notNullable()
      table.timestamp('updated_at', { useTz: false })
      table.string('updated_by')
      table.integer('sort_order').unsigned().defaultTo(0)
    })
    .createTable('groups', table => {
      table.string('id', 36).primary();
      table
        .string('user_id', 36)
        .notNullable()
        // .references('id')
        // .inTable('users')
        // .onDelete('SET NULL')
        .index();
      table
        .string('project_id', 36)
        .notNullable()
        .references('id')
        .inTable('projects')
        .onDelete('CASCADE')
        .index();
      table
        .string('entity_id', 36)
        .notNullable()
        .references('id')
        .inTable('entities')
        .onDelete('CASCADE')
        .index();
      table.string('name').notNullable()
      table.string('description')
      table.timestamp('created_at', { useTz: false }).defaultTo(knex.fn.now())
      table.string('created_by').notNullable()
      table.timestamp('updated_at', { useTz: false })
      table.string('updated_by')
      table.integer('sort_order').unsigned().defaultTo(0)
    })
    .createTable('flows', table => {
      table.string('id', 36).primary();
      table
        .string('user_id', 36)
        .notNullable()
        // .references('id')
        // .inTable('users')
        // .onDelete('SET NULL')
        .index();
      table
        .string('project_id', 36)
        .notNullable()
        .references('id')
        .inTable('projects')
        .onDelete('CASCADE')
        .index();
      table
        .string('entity_id', 36)
        .notNullable()
        .references('id')
        .inTable('entities')
        .onDelete('CASCADE')
        .index();
      table
        .string('group_id', 36)
        .notNullable()
        .references('id')
        .inTable('groups')
        .onDelete('CASCADE')
        .index();
      table.string('name').notNullable()
      table.string('description')
      table
        .enu('type', ['inflow', 'outflow', 'loan'])
        .notNullable()
      table
        .enu('cash_flow', ['operating', 'investing', 'financing'])
        .notNullable()
      table
        .enu('profit_loss', ['direct', 'indirect', 'taxes', 'dividends', 'none'])
        .notNullable()
      table
        .enu('profit_loss_subcategory', [
          '', 'revenue', 'cogs', 'sga', 'unusual-income', 'unusual-expense', 'other-income',
          'other-expense', 'interest-income', 'interest-expense', 'taxes-operating', 'taxes-financing',
          'taxes-investing', 'dividends', 'depreciation'
        ])
      table
        .enu('balance_sheet', ['assets', 'liabilities', 'equity'])
        .notNullable()
      table
        .enu('balance_sheet_subcategory', [
          '', 'cash', 'receivables', 'prepaid-expenses', 'accrued-income',
          'inventory', 'securities', 'other-assets', 'accrued-expenses',
          'payables', 'unearned-income', 'debt', 'other-liabilities', 'retained-earnings',
          'other-equity', 'funding'
        ])
      table.integer('start_period')
        .defaultTo(0)
        .notNullable()
      table.boolean('disabled')
        .defaultTo(false)
        .notNullable()
      table.json('pricing')
      table.json('forecast')
      table.json('seasonality')
      table.json('loan_data')
      table.timestamp('created_at', { useTz: false }).defaultTo(knex.fn.now())
      table.string('created_by').notNullable()
      table.timestamp('updated_at', { useTz: false })
      table.string('updated_by')
      table.string('source')
      table.integer('sort_order').unsigned().defaultTo(0)
    })
    .createTable('project_templates', table => {
      table.string('id', 36).primary();
      table
        .string('user_id', 36)
        .notNullable()
        // .references('id')
        // .inTable('users')
        // .onDelete('SET NULL')
        .index();
      table.string('name').notNullable()
      table.string('description')
      table.string('start_period', 10).notNullable()
      table.string('currency').notNullable()
      table.boolean('shared').defaultTo(false)
      table.text('data')
      table.integer('sort_order').unsigned().defaultTo(0)
    })
};

exports.down = function(knex, Promise) {
  return knex.schema
    .dropTableIfExists('project_templates')
    .dropTableIfExists('flows')
    .dropTableIfExists('groups')
    .dropTableIfExists('entities')
    .dropTableIfExists('projects')
};
