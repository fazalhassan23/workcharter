// For when every admin is locked out. Run it on the server:
//   node dist/cli/reset-admin-password.js admin@example.com
import { loadEnv } from '../config/env.js';
import { DatabaseService } from '../database/database.service.js';
import { resetAdmin } from './reset-admin.js';

const email = process.argv[2] ?? '';
const database = new DatabaseService(loadEnv());
const password = await resetAdmin(database, email);
await database.onModuleDestroy();

if (password) {
  console.log(`Temporary password for ${email}: ${password}`);
} else {
  console.error('Usage: node dist/cli/reset-admin-password.js <email of an admin>');
  process.exitCode = 1;
}
