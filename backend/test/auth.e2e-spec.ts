import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { validationPipeOptions } from '../src/config/validation.config.js';

interface TokenPairBody {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;
  let userId: string;
  const email = 'ada@example.com';
  const password = 'correct-horse';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe(validationPipeOptions));
    await app.init();
    http = request(app.getHttpServer());
  });

  beforeEach(async () => {
    await app.get(DataSource).query('TRUNCATE TABLE "users" CASCADE');
    const res = await http
      .post('/users')
      .send({ name: 'Ada', email, password })
      .expect(201);
    userId = (res.body as { id: string }).id;
  });

  afterAll(async () => {
    await app.close();
  });

  const login = async (): Promise<TokenPairBody> =>
    (await http.post('/auth/login').send({ email, password }).expect(200))
      .body as TokenPairBody;

  const refresh = (refreshToken: string) =>
    http.post('/auth/refresh').send({ refreshToken });

  const me = (accessToken: string) =>
    http.get('/auth/me').set('Authorization', `Bearer ${accessToken}`);

  describe('POST /auth/login', () => {
    it('returns a token pair for valid credentials (200)', async () => {
      const body = await login();

      expect(body).toEqual({
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
        tokenType: 'Bearer',
        expiresIn: 900,
      });
      await me(body.accessToken).expect(200, { id: userId });
    });

    it('stores only the hash of the refresh token', async () => {
      const { refreshToken } = await login();
      const rows = (await app
        .get(DataSource)
        .query('SELECT refresh_token_hash FROM auth_sessions')) as {
        refresh_token_hash: string;
      }[];

      expect(rows).toHaveLength(1);
      expect(rows[0].refresh_token_hash).toMatch(/^[0-9a-f]{64}$/);
      expect(refreshToken).not.toContain(rows[0].refresh_token_hash);
      expect(rows[0].refresh_token_hash).not.toContain(
        refreshToken.split('.')[1],
      );
    });

    it('answers a wrong password and an unknown e-mail identically (401)', async () => {
      const wrongPassword = await http
        .post('/auth/login')
        .send({ email, password: 'wrong-horse' })
        .expect(401);
      const unknownEmail = await http
        .post('/auth/login')
        .send({ email: 'nobody@example.com', password })
        .expect(401);

      expect(wrongPassword.body).toEqual(unknownEmail.body);
      expect(wrongPassword.body.message).toBe('Invalid credentials.');
    });

    it('returns 400 for an invalid payload', async () => {
      await http.post('/auth/login').send({ email: 'nope' }).expect(400);
    });
  });

  describe('protected routes', () => {
    it('returns 401 without a token', async () => {
      const res = await http.get('/auth/me').expect(401);
      expect(res.headers['www-authenticate']).toBe('Bearer');
    });

    it('returns 401 for a malformed or forged token', async () => {
      await me('not-a-jwt').expect(401);
      const forged = await new JwtService({
        secret: 'x'.repeat(32),
      }).signAsync({ sub: userId });
      await me(forged).expect(401);
    });

    it('returns 401 for an expired token', async () => {
      // The app's own secret, but no default expiresIn, so `exp` can be set.
      const expired = await new JwtService({
        secret: process.env.JWT_ACCESS_SECRET,
      }).signAsync({ sub: userId, exp: Math.floor(Date.now() / 1000) - 1 });
      await me(expired).expect(401);
    });

    it('keeps public routes open', async () => {
      await http.get('/health').expect(200);
    });
  });

  describe('POST /auth/refresh', () => {
    it('returns a new pair and rotates the refresh token', async () => {
      const first = await login();
      const res = await refresh(first.refreshToken).expect(200);
      const second = res.body as TokenPairBody;

      expect(second.refreshToken).not.toBe(first.refreshToken);
      await me(second.accessToken).expect(200, { id: userId });
      // Same session: the session id part stays, the secret changes.
      expect(second.refreshToken.split('.')[0]).toBe(
        first.refreshToken.split('.')[0],
      );
    });

    it('rejects reuse of a rotated token and revokes the whole session', async () => {
      const first = await login();
      const second = (await refresh(first.refreshToken).expect(200))
        .body as TokenPairBody;

      // The old token is replayed (stolen?): rejected...
      await refresh(first.refreshToken).expect(401);
      // ...and the legitimate newer token is revoked with it.
      await refresh(second.refreshToken).expect(401);
    });

    it('lets only one of two concurrent refreshes with the same token succeed', async () => {
      const { refreshToken } = await login();
      const statuses = (
        await Promise.all([refresh(refreshToken), refresh(refreshToken)])
      )
        .map((res) => res.status)
        .sort((a, b) => a - b);

      expect(statuses).toEqual([200, 401]);
    });

    it('rejects an expired session', async () => {
      const { refreshToken } = await login();
      await app
        .get(DataSource)
        .query(
          "UPDATE auth_sessions SET expires_at = now() - interval '1 second'",
        );
      await refresh(refreshToken).expect(401);
    });

    it('rejects unknown and malformed tokens with the same 401', async () => {
      const unknown = await refresh(
        `00000000-0000-4000-8000-000000000000.${'a'.repeat(43)}`,
      ).expect(401);
      const malformed = await refresh('garbage').expect(401);
      expect(unknown.body).toEqual(malformed.body);
    });

    it('ends sessions when the user is deleted', async () => {
      const { refreshToken } = await login();
      await app
        .get(DataSource)
        .query('DELETE FROM users WHERE id = $1', [userId]);
      await refresh(refreshToken).expect(401);
    });
  });

  describe('POST /auth/logout', () => {
    it('revokes the session (204) so its refresh token stops working', async () => {
      const { refreshToken } = await login();

      const res = await http
        .post('/auth/logout')
        .send({ refreshToken })
        .expect(204);
      expect(res.text).toBe('');
      await refresh(refreshToken).expect(401);
    });

    it('is idempotent and answers 204 for unknown tokens', async () => {
      const { refreshToken } = await login();
      await http.post('/auth/logout').send({ refreshToken }).expect(204);
      await http.post('/auth/logout').send({ refreshToken }).expect(204);
      await http
        .post('/auth/logout')
        .send({ refreshToken: 'garbage' })
        .expect(204);
    });

    it('does not revoke a session from its id alone (secret must match)', async () => {
      const { refreshToken } = await login();
      const [sessionId] = refreshToken.split('.');

      // Attacker knows the session id (e.g. from a log line), not the secret.
      await http
        .post('/auth/logout')
        .send({ refreshToken: `${sessionId}.${'A'.repeat(43)}` })
        .expect(204);
      await refresh(refreshToken).expect(200);
    });

    it('ignores an outdated (rotated) token instead of revoking', async () => {
      const first = await login();
      const second = (await refresh(first.refreshToken).expect(200))
        .body as TokenPairBody;

      await http
        .post('/auth/logout')
        .send({ refreshToken: first.refreshToken })
        .expect(204);
      await refresh(second.refreshToken).expect(200);
    });

    it('only ends its own session', async () => {
      const a = await login();
      const b = await login();
      await http
        .post('/auth/logout')
        .send({ refreshToken: a.refreshToken })
        .expect(204);
      await refresh(b.refreshToken).expect(200);
    });

    it('leaves already-issued access tokens valid until they expire (documented)', async () => {
      const { accessToken, refreshToken } = await login();
      await http.post('/auth/logout').send({ refreshToken }).expect(204);
      await me(accessToken).expect(200);
    });
  });
});
