import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // `prisma generate` runs without a database, so an empty URL is fine there
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
