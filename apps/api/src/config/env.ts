import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  PORT: z.coerce.number().int().positive().default(8080),
  /** Folder holding the built web app. Unset in development, where Vite serves it. */
  WEB_ROOT: z.string().optional(),
  /** Folder for uploaded files. */
  DATA_DIR: z.string().default('data'),
  ATTACHMENT_LIMIT_MB: z.coerce.number().int().positive().default(25),
  /** Mail server for notification emails, such as smtp://user:password@host:587. */
  SMTP_URL: z.union([z.literal(''), z.url({ protocol: /^smtps?$/ })]).optional(),
  MAIL_FROM: z.string().default('workcharter@localhost'),
  /** Where people reach the site, for links in emails. */
  PUBLIC_URL: z.string().optional(),
  /** Set to true behind a reverse proxy, to trust its X-Forwarded-* headers. */
  TRUST_PROXY: z.stringbool().default(false),
  APP_VERSION: z.string().default('dev'),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid configuration:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
