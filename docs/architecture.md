# Architecture

One application container and PostgreSQL, started with Docker Compose. Nothing needs
internet access at runtime, so it works the same on an office machine or a cloud server.

```
browser ──HTTP──> app (NestJS: REST API + built React app) ──> db (PostgreSQL)
```

| Path              | Contents                                  |
| ----------------- | ----------------------------------------- |
| `apps/api`        | NestJS API, Prisma                        |
| `apps/web`        | React, Vite, TanStack Query, Tailwind CSS |
| `packages/shared` | Types and validation used by both         |
| `deploy`          | Dockerfile and Compose file               |

## Decisions

- One installation holds one organisation, so records carry no tenant column.
- The API lives under `/api/v1` and checks permissions on every request.
- Sign-in uses server-side sessions in an `HttpOnly`, `SameSite=Strict` cookie, and the
  database keeps only a digest of each token. Passwords are hashed with Argon2id.
- Every route needs a session unless it is marked `@Public()`. `@AdminOnly()` routes
  answer 404 to everyone else.
- The API reads JSON bodies only, so another site cannot submit a form to it.
- Rate limits are kept in memory, which is enough for a single application container.
- Background jobs will use pg-boss and live updates Socket.IO, so no Redis or message
  broker is needed.
- Accounts are created by an admin. There is no public sign-up and no default password.
- No telemetry.
