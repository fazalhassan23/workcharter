# Development

## Requirements

- Node.js 24 (22.12 or newer works)
- pnpm 10 (`corepack enable`)
- Docker, for the database and the integration tests

## First run

```sh
pnpm install
docker run -d --name workcharter-db -p 5432:5432 \
  -e POSTGRES_USER=workcharter -e POSTGRES_PASSWORD=password -e POSTGRES_DB=workcharter \
  postgres:17-alpine

export DATABASE_URL=postgresql://workcharter:password@localhost:5432/workcharter
pnpm --filter @workcharter/api exec prisma migrate deploy
pnpm dev
```

The API prints the setup code when it starts on an empty database.

The web app runs on <http://localhost:5173> and forwards `/api` to the API on port 8080.

## Database changes

Edit `apps/api/prisma/schema.prisma`, then create a migration:

```sh
pnpm --filter @workcharter/api exec prisma migrate dev --name what-changed
```

## Commands

| Command                 | What it does                               |
| ----------------------- | ------------------------------------------ |
| `pnpm check`            | Format check, lint, type check, unit tests |
| `pnpm test:integration` | API tests against a real PostgreSQL        |
| `pnpm build`            | Production build                           |
| `pnpm format`           | Rewrite files with Prettier                |

## RTK

[RTK](https://github.com/rtk-ai/rtk) shortens command output so coding agents use fewer
tokens. It is optional and only affects Claude Code.

- Cloud sessions install a pinned release on start (`.claude/hooks/session-start.sh`).
- On your machine, install it yourself and the hook in `.claude/settings.json` picks it up.
- Lint commands are left alone because `rtk lint` runs ESLint, not oxlint.

The default RTK build includes a component under BUSL-1.1. It is a development tool and
is not part of WorkCharter. Install the `rtk-oss` edition if you want Apache-2.0 only.

## Colours

Components use named colours (`bg-surface`, `text-muted`, `border-line`) from
`apps/web/src/index.css`, never a Tailwind palette colour, so that light and dark both keep
working. `apps/web/public/theme.js` picks the theme before the page is drawn; it is a
separate file because the content security policy forbids inline scripts.

## Browser tests

`pnpm test:e2e` builds the app, starts it on a new PostgreSQL container and drives it in
Chromium: the main flows, what a guest may see, and an accessibility check (axe, WCAG 2.2 AA)
of each page in both themes. It needs Docker. The first time, fetch the browser with
`pnpm --filter @workcharter/e2e exec playwright install chromium`.

An automatic check finds only some accessibility problems, so also try new screens with the
keyboard alone.

## API description

`docs/openapi.json` lists every endpoint and what it accepts. It is written from the server
code, and `pnpm test:integration` fails when it is out of date. To rewrite it:

```sh
pnpm --filter @workcharter/api exec vitest run --config vitest.integration.config.ts openapi -u
```
