import { hashPassword, temporaryPassword } from '../auth/password.js';
import type { DatabaseService } from '../database/database.service.js';

/** Returns the new temporary password, or null when no admin has this address. */
export async function resetAdmin(database: DatabaseService, email: string): Promise<string | null> {
  const admin = await database.client.user.findFirst({
    where: { email: email.trim().toLowerCase(), role: 'ADMIN' },
  });
  if (!admin) return null;

  const password = temporaryPassword();
  await database.client.user.update({
    where: { id: admin.id },
    data: {
      passwordHash: await hashPassword(password),
      mustChangePassword: true,
      active: true,
      sessions: { deleteMany: {} },
    },
  });
  return password;
}
