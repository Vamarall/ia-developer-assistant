import 'reflect-metadata';
import { validateEnv } from './env.validation.js';

const valid = {
  DB_HOST: 'localhost',
  DB_PORT: '5432',
  DB_USERNAME: 'postgres',
  DB_PASSWORD: 'postgres',
  DB_DATABASE: 'app',
  JWT_ACCESS_SECRET: 's'.repeat(32),
};

describe('validateEnv', () => {
  it('accepts a valid environment and converts numbers', () => {
    expect(
      validateEnv({ ...valid, JWT_ACCESS_TTL_SECONDS: '900' }),
    ).toMatchObject({
      DB_PORT: 5432,
      JWT_ACCESS_TTL_SECONDS: 900,
    });
  });

  it('rejects a missing or short JWT secret without printing its value', () => {
    expect(() =>
      validateEnv({ ...valid, JWT_ACCESS_SECRET: undefined }),
    ).toThrow(/JWT_ACCESS_SECRET/);
    let message = '';
    try {
      validateEnv({ ...valid, JWT_ACCESS_SECRET: 'short-secret-value' });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/JWT_ACCESS_SECRET/);
    expect(message).not.toContain('short-secret-value');
  });

  it('accepts a proxy hop count and rejects a negative one', () => {
    expect(validateEnv({ ...valid, TRUST_PROXY_HOPS: '1' })).toMatchObject({
      TRUST_PROXY_HOPS: 1,
    });
    expect(() => validateEnv({ ...valid, TRUST_PROXY_HOPS: '-1' })).toThrow(
      /TRUST_PROXY_HOPS/,
    );
  });

  it('rejects TTLs below one minute', () => {
    expect(() =>
      validateEnv({ ...valid, JWT_ACCESS_TTL_SECONDS: '10' }),
    ).toThrow(/JWT_ACCESS_TTL_SECONDS/);
  });
});
