# WorkCharter

Self-hosted, open source (AGPL-3.0) project management. Layout and decisions are in
`docs/architecture.md`, commands in `docs/development.md`.

## Workflow

- Never commit to `main`. One branch and one pull request per change.
- A pull request is merged only when CI is green.
- Every behaviour change comes with a test and, where it matters to users or
  contributors, a doc update in the same pull request.
- Run `pnpm check` before pushing. Run `pnpm test:integration` when the API or the
  database changes.
- The repository owner is the commit author. Credit Claude with a single
  `Co-Authored-By` line and nothing else: no session links, no "Generated with" footers.

## Code

- Write it the way a careful person would: plain names, small functions, no speculative
  abstractions, no dead code.
- Comment why, not what. Most code needs no comment.
- TypeScript strict mode. No `any`; parse untrusted input with zod.
- Relative imports in `apps/api` and `packages/shared` end in `.js` (ESM).
- Types and validation used by both sides belong in `packages/shared`.

## API

- One NestJS module per area. Controllers stay thin, logic lives in services.
- Check role and project membership on the server for every request. Hidden resources
  answer 404, not 403.
- Never log passwords, tokens or connection strings.
- Change the schema only through a Prisma migration, and never edit a released one.

## Web

- Server state goes through TanStack Query.
- Use semantic HTML. Everything must work with a keyboard (WCAG 2.2 AA).

## Tests

- Unit tests sit next to the code as `*.spec.ts`.
- API integration tests are in `apps/api/test` and use a real PostgreSQL.
- Test behaviour through public interfaces, not implementation details.
