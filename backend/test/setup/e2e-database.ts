/// <reference types="vite/client" />
import { DataSource, DataSourceOptions } from 'typeorm';

/**
 * Vitest globalSetup for e2e: makes sure the isolated test database exists
 * and is migrated before any test runs.
 */
export default async function setup(): Promise<void> {
  const database = process.env.DB_DATABASE ?? '';

  // Guard rail: e2e tests truncate tables, so never point them at a
  // database that is not explicitly a test database.
  if (!/^[a-z0-9_]+_test$/.test(database)) {
    throw new Error(
      `Refusing to run e2e tests against "${database}": DB_DATABASE must end with "_test".`,
    );
  }

  const connection: DataSourceOptions = {
    type: 'postgres',
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
  };

  const admin = await new DataSource({
    ...connection,
    database: 'postgres',
  }).initialize();
  try {
    const rows: unknown[] = await admin.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [database],
    );
    // CREATE DATABASE cannot take bind parameters; the name was validated above.
    if (rows.length === 0) await admin.query(`CREATE DATABASE "${database}"`);
  } finally {
    await admin.destroy();
  }

  // Same migrations as the real database, so tests run on the real schema.
  const migrations = classesFrom(
    import.meta.glob('../../src/database/migrations/*.ts', { eager: true }),
  );

  const dataSource = await new DataSource({
    ...connection,
    database,
    migrations,
  }).initialize();
  try {
    // The CreateUsers migration calls uuid_generate_v4() but does not create
    // the extension that provides it. See the report: a migration should own it.
    await dataSource.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    await dataSource.runMigrations();
  } finally {
    await dataSource.destroy();
  }
}

type Constructor = new () => object;

function classesFrom(modules: Record<string, unknown>): Constructor[] {
  return Object.values(modules).flatMap((module) =>
    Object.values(module as Record<string, unknown>).filter(
      (value): value is Constructor => typeof value === 'function',
    ),
  );
}
