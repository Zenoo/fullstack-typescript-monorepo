# Fullstack TypeScript Monorepo

A starter for React, MUI, Vite, Express, and PostgreSQL. It includes a login and password reset flow, an account page, and a server-backed user admin table. The `core` workspace contains code and types shared by the browser and the server.

## Start a project

Use **Use this template** on GitHub, then install Node.js 24 and the pnpm version pinned in `package.json`. With Corepack installed, run `corepack enable`. If you use npm to provision the package manager, run `npm install --global pnpm@12.18.0`.

Create a local PostgreSQL database and copy `server/.env.sample` to `server/.env`. Set `DATABASE_URL` to that database. The sample uses port 50380 for Express and port 3000 for Vite.

```sh
pnpm install --frozen-lockfile
pnpm db:sync:dev
pnpm db:seed
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The development seed adds `admin` and `test` accounts with matching passwords to an empty user table. The admin interface is available at `/app/admin/user/list`.

Package installation and frontend builds run without a database connection. `pnpm dev`, `pnpm check`, and `pnpm build` generate Prisma Client from `server/prisma/schema.prisma` as part of their workflow. After a schema change, run `pnpm db:sync:dev` and restart the watcher if generated types changed. Use `pnpm db:migrate:manual` to create a migration for review and `pnpm studio` to inspect data.

## Checks

- `pnpm check` generates Prisma Client, checks server and client types, lints the repository, validates translations, and runs Node tests.
- `pnpm lint:fix` applies the shared ESLint formatting rules across the workspaces.
- `pnpm build` also creates the production frontend in `client/build`.
- `pnpm preview` builds and serves the production frontend and API together from Express using your local environment.

GitHub Actions runs the checks and builds the client on pull requests and pushes to `main`. Release Please opens versioning PRs from conventional commits on `main`.

## Deploy

Build on the OS and architecture that will run Prisma. Configure `DATABASE_URL`, `NODE_ENV=production`, `SELF_URL` with the public HTTPS origin, and a random `CSRF_SECRET` of at least 32 characters. Keep the same secret across instances. Set the SMTP variables and `MAIL_FROM` to enable password reset emails.

```sh
pnpm install --frozen-lockfile --prod=false
pnpm build
pnpm db:sync:prod
pnpm start
```

The migration command applies checked-in migrations without creating sample accounts. Express serves the client and API on the same origin. `GET /api/health/live` checks the HTTP process. `GET /api/health/ready` checks database connectivity and returns `503` as soon as shutdown begins.

Set `CORS_ORIGINS` to a comma-separated list of exact frontend origins if the API needs cross-origin access. Browser requests using the CSRF cookie must be same-site. Behind a reverse proxy, set `TRUST_PROXY` to the IP addresses or CIDR ranges of trusted proxies. Forwarded headers are ignored by default.

API responses include an `X-Request-Id` header. Set `LOG_REQUESTS=true` to log each request's ID, route pattern, status, and duration as JSON.

The API mounts the request lock once after the public routes. Authenticated requests return `409 Conflict` when the same account has an open request for the same HTTP method and endpoint, including its route parameters. The lock is local to each server process and releases when the response finishes or the connection closes. A disconnect can release the lock while the handler is still working.

Set `OTEL_EXPORTER_OTLP_ENDPOINT` (or `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`) to enable HTTP, Express, and Prisma tracing over OTLP/HTTP. Use `OTEL_SERVICE_NAME` and the standard OpenTelemetry exporter variables to configure the destination and service name.

## Workspace layout

| Directory | Contents |
| --- | --- |
| `client/` | Browser app, MUI components, and locale namespaces loaded on demand |
| `core/` | Shared TypeScript types and helpers |
| `server/` | Express API, server translations, Prisma schema, migrations, and development seed |
| `prisma/` | Workspace entry point for generated Prisma types, browser enums, and the server client |

For an existing checkout, replace the old npm workflow with the pnpm commands above, then apply the new migrations. Existing unexpired sessions keep working. Existing password reset links need to be requested again.
