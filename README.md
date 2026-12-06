# Dukketta Data Service

Core API for Dukketta.

Dukketta is a financial forecasting SaaS. Users build a project for a company, model revenue, costs, financing and cash flows, and get P&L, balance sheet and cash-flow statements by month, quarter and year, with Excel export. Each customer organization is a tenant with its own members, roles and subdomain.

This service handles organizations (tenants), members and roles, sign-up and login with 2FA and API keys, projects and financial statement data. It calls [dukketta-reporting-service](https://github.com/simoami/dukketta-reporting-service) for calculations and [dukketta-export-service](https://github.com/simoami/dukketta-export-service) for exports.

Stack: Node, TypeScript, Fastify with routes generated from an OpenAPI spec (`fastify-openapi-glue`), Objection and Knex on PostgreSQL, Redis, InversifyJS, CASL for permissions, Jest.

## Run locally

Requirements: Node 14+, Yarn, Docker (for Postgres and Redis).

1. Start Postgres and Redis. Set `POSTGRES_PASSWORD` in `docker-compose.yml` first:
   ```
   docker compose up -d
   ```
2. Configure through environment variables (mapping in `config/custom-environment-variables.yml`), at least:
   ```
   export DB_HOST=localhost DB_DATABASE=dukketta DB_USER=dukketta-user DB_PASSWORD=<password>
   export AUTH_SECRET=<a secret from yarn auth:secret>
   export REPORTING_SERVICE_URL=http://localhost:8081 EXPORT_SERVICE_URL=http://localhost:8082
   ```
3. Install, migrate, seed and start:
   ```
   yarn install
   yarn db:migrate
   yarn db:seed
   yarn build
   PORT=8080 yarn start
   ```
4. Check health: `curl http://localhost:8080/healthz` returns `OK`.

`NODE_CONFIG_ENV` selects `config/dev.yml` or `config/prod.yml`. Other commands: `yarn dev` (watch mode), `yarn test`, `yarn db:rollback`, `yarn auth:hash <password>`, `yarn auth:token <user_id> <version>`. Kubernetes manifests are in `k8s/`.

Secrets were removed from this repository's history. Values shown as `***REMOVED***` must be supplied through environment variables or local config. Seed user password hashes were also removed, so create a hash with `yarn auth:hash` before logging in with a seed user.

## Repositories

| Repo | Role |
| --- | --- |
| [dukketta-ui](https://github.com/simoami/dukketta-ui) | React front end: projects, model editors, report views |
| [dukketta-data-service](https://github.com/simoami/dukketta-data-service) | Core API (Node, TypeScript, Fastify, Postgres): tenants, auth, projects, statements |
| [dukketta-reporting-service](https://github.com/simoami/dukketta-reporting-service) | Python calculation engine that turns models into financial statements |
| [dukketta-export-service](https://github.com/simoami/dukketta-export-service) | Python service that exports reports to Excel |
| [dukketta-api-server](https://github.com/simoami/dukketta-api-server) | First-generation API (LoopBack, MongoDB), replaced by data-service |
| [dukketta-api-testing](https://github.com/simoami/dukketta-api-testing) | Postman/Newman API test suites for the calculation engine |

```
browser -> dukketta-ui -> data-service (Postgres, Redis) -> reporting-service
                                                         -> export-service
```

## License

MIT. See [LICENSE](LICENSE).
