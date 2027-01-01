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
- Background jobs will use pg-boss and live updates Socket.IO, so no Redis or message
  broker is needed.
- Accounts are created by an admin. There is no public sign-up and no default password.
- No telemetry.
