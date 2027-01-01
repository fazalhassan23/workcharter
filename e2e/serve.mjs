// The built application on a new, empty database, for the browser tests.
import { execFileSync, spawn } from 'node:child_process';
import { createWriteStream, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PostgreSqlContainer } from '@testcontainers/postgresql';

const api = fileURLToPath(new URL('../apps/api', import.meta.url));
const postgres = await new PostgreSqlContainer('postgres:17-alpine').start();
const env = {
  ...process.env,
  DATABASE_URL: postgres.getConnectionUri(),
  DATA_DIR: mkdtempSync(join(tmpdir(), 'workcharter-e2e-')),
  WEB_ROOT: fileURLToPath(new URL('../apps/web/dist', import.meta.url)),
};
execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], { cwd: api, env, stdio: 'inherit' });

// the setup code is only ever printed, so the tests read it from the log like an operator would
const log = createWriteStream(new URL('server.log', import.meta.url));
const server = spawn('node', ['dist/main.js'], { cwd: api, env });
for (const stream of [server.stdout, server.stderr]) {
  stream.pipe(log, { end: false });
  stream.pipe(process.stdout, { end: false });
}
server.on('exit', (code) => process.exit(code ?? 1));
process.on('SIGTERM', () => server.kill());
