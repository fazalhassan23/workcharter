import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.spec.ts'],
    testTimeout: 30_000,
    // pulling the database image on a fresh machine takes a while
    hookTimeout: 180_000,
  },
});
