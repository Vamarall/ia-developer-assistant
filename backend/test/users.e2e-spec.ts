import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { validationPipeOptions } from '../src/config/validation.config.js';
import { AccessTokenService } from '../src/modules/auth/shared/access-token.service.js';
import { randomUUID } from 'node:crypto';

interface UserBody {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

describe('Users (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;
  let bearer: string;
  // Protected routes: the guard only checks the JWT, so a token signed for
  // any id is enough here (and adds no row that would skew list counts).
  const api = {
    get: (url: string) => http.get(url).set('Authorization', bearer),
    patch: (url: string) => http.patch(url).set('Authorization', bearer),
    delete: (url: string) => http.delete(url).set('Authorization', bearer),
  };
  const password = 'correct-horse';
  const missingId = '00000000-0000-4000-8000-000000000000';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe(validationPipeOptions));
    await app.init();
    http = request(app.getHttpServer());
    bearer = `Bearer ${await app.get(AccessTokenService).sign(randomUUID())}`;
  });

  beforeEach(async () => {
    await app.get(DataSource).query('TRUNCATE TABLE "users" CASCADE');
  });

  afterAll(async () => {
    await app.close();
  });

  const createUser = async (name: string, email: string): Promise<UserBody> =>
    (await http.post('/users').send({ name, email, password }).expect(201))
      .body as UserBody;

  describe('POST /users', () => {
    it('creates a user (201)', async () => {
      const res = await http
        .post('/users')
        .send({ name: '  Ada Lovelace ', email: 'ada@example.com', password })
        .expect(201);

      expect(res.body).toMatchObject({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
      });
      expect(res.body).toHaveProperty('id');
      expect(res.body).not.toHaveProperty('passwordHash');
      expect(res.body).not.toHaveProperty('password');
    });

    it('is public and stores the password only as an Argon2id hash', async () => {
      const user = await createUser('Ada', 'ada@example.com');
      const [row] = (await app
        .get(DataSource)
        .query('SELECT password_hash FROM users WHERE id = $1', [user.id])) as {
        password_hash: string;
      }[];

      expect(row.password_hash).toMatch(/^\$argon2id\$/);
      expect(row.password_hash).not.toContain(password);
    });

    it('returns 400 for a missing or short password', async () => {
      await http
        .post('/users')
        .send({ name: 'Ada', email: 'ada@example.com' })
        .expect(400);
      await http
        .post('/users')
        .send({ name: 'Ada', email: 'ada@example.com', password: 'short' })
        .expect(400);
    });

    it('returns 409 for a duplicate e-mail', async () => {
      await createUser('Ada', 'ada@example.com');
      await http
        .post('/users')
        .send({ name: 'Other', email: 'ada@example.com', password })
        .expect(409);
    });

    it('returns 409 for concurrent requests with the same e-mail', async () => {
      const payload = { name: 'Ada', email: 'race@example.com', password };
      const statuses = (
        await Promise.all(
          [1, 2, 3].map(() => http.post('/users').send(payload)),
        )
      )
        .map((res) => res.status)
        .sort((a, b) => a - b);

      expect(statuses).toEqual([201, 409, 409]);
    });

    it('returns 400 for invalid payloads and unknown fields', async () => {
      await http.post('/users').send({ name: ' ', email: 'nope' }).expect(400);
      await http
        .post('/users')
        .send({
          name: 'Ada',
          email: 'ada@example.com',
          password,
          id: missingId,
        })
        .expect(400);
    });
  });

  describe('GET /users/:id', () => {
    it('returns the user (200)', async () => {
      const user = await createUser('Ada', 'ada@example.com');
      const res = await api.get(`/users/${user.id}`).expect(200);
      expect(res.body).toEqual(user);
    });

    it('returns 404 when missing and 400 for an invalid UUID', async () => {
      await api.get(`/users/${missingId}`).expect(404);
      await api.get('/users/not-a-uuid').expect(400);
    });
  });

  describe('GET /users', () => {
    it('paginates with deterministic order and metadata', async () => {
      for (let i = 1; i <= 5; i++)
        await createUser(`User ${i}`, `user${i}@example.com`);

      const page1 = await api.get('/users?page=1&limit=2').expect(200);
      const page3 = await api.get('/users?page=3&limit=2').expect(200);

      expect(page1.body.meta).toEqual({
        page: 1,
        limit: 2,
        total: 5,
        totalPages: 3,
      });
      expect((page1.body.data as UserBody[]).map((u) => u.name)).toEqual([
        'User 5',
        'User 4',
      ]);
      expect((page3.body.data as UserBody[]).map((u) => u.name)).toEqual([
        'User 1',
      ]);
    });

    it('searches name or e-mail case-insensitively', async () => {
      await createUser('Ada Lovelace', 'ada@example.com');
      await createUser('Grace Hopper', 'grace@navy.mil');
      await createUser('Alan Turing', 'alan@example.com');

      const byName = await api.get('/users?search=LOVELACE').expect(200);
      const byEmail = await api.get('/users?search=NAVY').expect(200);

      expect((byName.body.data as UserBody[]).map((u) => u.name)).toEqual([
        'Ada Lovelace',
      ]);
      expect((byEmail.body.data as UserBody[]).map((u) => u.name)).toEqual([
        'Grace Hopper',
      ]);
    });

    it('treats LIKE wildcards in search literally', async () => {
      await createUser('Ada', 'ada@example.com');
      const res = await api.get('/users?search=%25').expect(200);
      expect(res.body.meta.total).toBe(0);
    });

    it('returns 400 for invalid pagination', async () => {
      await api.get('/users?limit=101').expect(400);
      await api.get('/users?page=0').expect(400);
    });
  });

  describe('PATCH /users/:id', () => {
    it('updates only the fields sent (200)', async () => {
      const user = await createUser('Ada', 'ada@example.com');
      const res = await api
        .patch(`/users/${user.id}`)
        .send({ name: 'Ada L.' })
        .expect(200);

      expect(res.body).toMatchObject({
        id: user.id,
        name: 'Ada L.',
        email: 'ada@example.com',
      });
    });

    it('accepts the user own e-mail and rejects another user e-mail (409)', async () => {
      const ada = await createUser('Ada', 'ada@example.com');
      await createUser('Grace', 'grace@example.com');

      await api
        .patch(`/users/${ada.id}`)
        .send({ email: 'ada@example.com' })
        .expect(200);
      await api
        .patch(`/users/${ada.id}`)
        .send({ email: 'grace@example.com' })
        .expect(409);
    });

    it('returns 404, and 400 for null values or an invalid UUID', async () => {
      const user = await createUser('Ada', 'ada@example.com');
      await api.patch(`/users/${missingId}`).send({ name: 'X Y' }).expect(404);
      await api.patch(`/users/${user.id}`).send({ name: null }).expect(400);
      await api.patch('/users/not-a-uuid').send({ name: 'X Y' }).expect(400);
    });
  });

  describe('DELETE /users/:id', () => {
    it('deletes the user (204, empty body)', async () => {
      const user = await createUser('Ada', 'ada@example.com');
      const res = await api.delete(`/users/${user.id}`).expect(204);

      expect(res.text).toBe('');
      await api.get(`/users/${user.id}`).expect(404);
    });

    it('returns 404 when missing and 400 for an invalid UUID', async () => {
      await api.delete(`/users/${missingId}`).expect(404);
      await api.delete('/users/not-a-uuid').expect(400);
    });
  });
  describe('authentication', () => {
    it('returns 401 on protected routes without a valid token', async () => {
      const user = await createUser('Ada', 'ada@example.com');

      await http.get('/users').expect(401);
      await http.get(`/users/${user.id}`).expect(401);
      await http.patch(`/users/${user.id}`).send({ name: 'X Y' }).expect(401);
      await http.delete(`/users/${user.id}`).expect(401);
      await http
        .get('/users')
        .set('Authorization', 'Bearer not-a-jwt')
        .expect(401);
    });

    it('never returns the password hash', async () => {
      const user = await createUser('Ada', 'ada@example.com');
      const one = await api.get(`/users/${user.id}`).expect(200);
      const list = await api.get('/users').expect(200);
      const updated = await api
        .patch(`/users/${user.id}`)
        .send({ name: 'Ada L.' })
        .expect(200);

      for (const body of [one.body, list.body.data[0], updated.body]) {
        expect(body).not.toHaveProperty('passwordHash');
      }
    });
  });
});
