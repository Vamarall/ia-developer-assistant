import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';

// .env.test wins over .env (the first file that defines a variable wins), so
// e2e tests use the isolated test database while reusing the credentials.
config({ path: ['.env.test', '.env'], quiet: true });

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    globalSetup: ['./test/setup/e2e-database.ts'],
    // Suites share one database, so run files one at a time.
    fileParallelism: false,
  },
});
