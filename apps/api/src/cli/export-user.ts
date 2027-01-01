// Prints what is held about one person, as JSON. Run it on the server:
//   node dist/cli/export-user.js someone@example.com
import { loadEnv } from '../config/env.js';
import { DatabaseService } from '../database/database.service.js';
import { exportUser } from './user-data.js';

const email = process.argv[2] ?? '';
const database = new DatabaseService(loadEnv());
const data = await exportUser(database, email);
await database.onModuleDestroy();

if (data) {
  console.log(JSON.stringify(data, null, 2));
} else {
  console.error('Usage: node dist/cli/export-user.js <email of an account>');
  process.exitCode = 1;
}
