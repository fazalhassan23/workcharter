// Removes a person's details for good. Run it on the server:
//   node dist/cli/erase-user.js someone@example.com --yes
import { loadEnv } from '../config/env.js';
import { DatabaseService } from '../database/database.service.js';
import { eraseUser } from './user-data.js';

const [email = '', confirmed] = process.argv.slice(2);

if (confirmed === '--yes') {
  const database = new DatabaseService(loadEnv());
  const placeholder = await eraseUser(database, email);
  await database.onModuleDestroy();
  if (placeholder) {
    console.log(`Removed. What they wrote now shows as "${placeholder}".`);
  } else {
    console.error(`No account has the address ${email}.`);
    process.exitCode = 1;
  }
} else {
  console.error('This cannot be undone. Take a backup, then run:');
  console.error('  node dist/cli/erase-user.js <email> --yes');
  process.exitCode = 1;
}
