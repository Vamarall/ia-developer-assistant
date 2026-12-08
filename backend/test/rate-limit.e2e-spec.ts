import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { applyTrustProxy } from '../src/config/http.config.js';
import { validationPipeOptions } from '../src/config/validation.config.js';

// A low limit for this file only. It must be set before AppModule is
// imported, since the config is read when the module is evaluated (Vitest
// isolates modules per test file, so other suites keep their own value).
const LIMIT = 2;
const originalLimit = process.env.AUTH_RATE_LIMIT;
process.env.AUTH_RATE_LIMIT = String(LIMIT);
const { AppModule } = await import('../src/app.module.js');

describe('Rate limiting behind a proxy (e2e)', () => {
  const credentials = { email: 'nobody@example.com', password: 'wrong-pass' };

  async function createApp(
    trustProxyHops: number,
  ): Promise<INestApplication<App>> {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app = moduleRef.createNestApplication<NestExpressApplication>();
    applyTrustProxy(app, trustProxyHops);
    app.useGlobalPipes(new ValidationPipe(validationPipeOptions));
    await app.init();
    return app as unknown as INestApplication<App>;
  }

  const loginFrom = (app: INestApplication<App>, clientIp: string) =>
    request(app.getHttpServer())
      .post('/auth/login')
      .set('X-Forwarded-For', clientIp)
      .send(credentials);

  afterAll(() => {
    process.env.AUTH_RATE_LIMIT = originalLimit;
  });

  it('limits each client separately when the proxy is trusted', async () => {
    const app = await createApp(1);
    try {
      for (let i = 0; i < LIMIT; i++) {
        await loginFrom(app, '203.0.113.1').expect(401);
      }
      await loginFrom(app, '203.0.113.1').expect(429);
      // Another client behind the same proxy still has its own budget.
      await loginFrom(app, '203.0.113.2').expect(401);
    } finally {
      await app.close();
    }
  });

  it('without trust proxy, all clients share one bucket (the problem fixed)', async () => {
    const app = await createApp(0);
    try {
      for (let i = 0; i < LIMIT; i++) {
        await loginFrom(app, `198.51.100.${i + 1}`).expect(401);
      }
      await loginFrom(app, '198.51.100.99').expect(429);
    } finally {
      await app.close();
    }
  });

  it('a client cannot dodge the limit by forging X-Forwarded-For', async () => {
    const app = await createApp(1);
    try {
      // With 1 trusted hop, Express uses the rightmost entry (added by the
      // proxy); anything the client prepends is ignored.
      for (let i = 0; i < LIMIT; i++) {
        await loginFrom(app, `10.0.0.${i}, 203.0.113.7`).expect(401);
      }
      await loginFrom(app, '10.9.9.9, 203.0.113.7').expect(429);
    } finally {
      await app.close();
    }
  });

  it('also throttles logout', async () => {
    const app = await createApp(1);
    try {
      const logout = () =>
        request(app.getHttpServer())
          .post('/auth/logout')
          .set('X-Forwarded-For', '203.0.113.50')
          .send({ refreshToken: 'garbage' });
      for (let i = 0; i < LIMIT; i++) await logout().expect(204);
      await logout().expect(429);
    } finally {
      await app.close();
    }
  });
});
