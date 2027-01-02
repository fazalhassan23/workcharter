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
- A project a person may not see answers 404. One they may see but not change answers 403.
- Item numbers come from a counter on the project row, and changes to a project's items
  lock that row. Keys are never reused, and the history records the values really replaced.
- Every change to an item is kept in `item_events`, which later reports are built from.
- An update carries only the fields that changed, so people editing different fields do
  not undo each other. A stale edit of a description is refused with 409.
- Custom field values live in `items.custom`, keyed by field id, and are checked against
  the field's type on every write.
- Any status move is allowed unless a project restricts moves. A listed move can require
  values first, and these are judged on the item as the same save leaves it.
- The API reads JSON bodies only, so another site cannot submit a form to it.
- Rate limits are kept in memory, which is enough for a single application container.
- Live updates use Socket.IO inside the one application container, so no Redis or message
  broker is needed.
- An item's type is stored as its name: one of the four built in, or one from `item_types`.
  Only epics behave differently from the rest.
- Descriptions and comments are stored as the Markdown that was typed, and turned into
  formatting in the browser, where HTML in them is never run.
- Accounts are created by an admin. There is no public sign-up and no default password.
- No telemetry.
- The interface's words are in `apps/web/src/locales`, one file for each language, picked from
  the browser's language with English filling any gap. Messages from the server and emails
  are English only.
- A live update says only that a project changed. Browsers then ask again, so the usual
  permission checks decide what each person sees. Because every viewer asks again, the
  server sends at most one update a second for a project, and a browser fetches one round
  at a time, and not at all while its tab is hidden.
- A page of a project's items is the same for everyone who may see the project, so requests
  that arrive while it is being read share that reading. Each is still checked for access
  first, and nothing is cached afterwards.
- A project's items are sent a page at a time, and the browser fetches all the pages before
  filtering and sorting them. A view is the query string of the project page, which is also
  what a saved view stores.
- An item opened in the panel has the item's own address. The page it was opened from is
  kept in the browser's history entry, so the address alone shows the full item page.
- Lists show an edit or a move before the server answers, and fetch again if it refuses.
- Manual order is a number on each item. A move shifts the items after it.
- While a sprint runs, `sprint_snapshots` records what each item counts for whenever that
  changes. The burndown is read from these, with days ending at midnight UTC.
- Attached files are kept in the data folder, outside the database, under ids the server
  chooses. They are always served as downloads, so an uploaded page cannot run on the site.
- Notifications are rows in the database. When a mail server is set, a timer emails the
  unsent ones, so there is no separate queue to run and nothing is lost on a restart.
- The download of all data is written item by item, so that a large installation is never
  all in memory.
- Search matches parts of words with PostgreSQL trigram indexes, so no search server is
  needed and results are filtered by the same access rules as everything else.
