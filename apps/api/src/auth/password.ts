import { randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';

// the library defaults to Argon2id with the parameters OWASP recommends
export const hashPassword = (password: string): Promise<string> => hash(password);

let placeholderHash: Promise<string> | undefined;

/** Takes as long for an unknown account as for a wrong password. */
export async function verifyPassword(password: string, passwordHash?: string): Promise<boolean> {
  placeholderHash ??= hashPassword(randomBytes(32).toString('hex'));
  const matches = await verify(passwordHash ?? (await placeholderHash), password);
  return matches && passwordHash !== undefined;
}

export const temporaryPassword = (): string => randomBytes(12).toString('base64url');
