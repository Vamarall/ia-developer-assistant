import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { validationPipeOptions } from '../src/config/validation.config.js';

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
  const missingId = '00000000-0000-4000-8000-000000000000';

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
    await app.get(DataSource).query('TRUNCATE TABLE "users"');
  });

  afterAll(async () => {
    await app.close();
  });

  const createUser = async (name: string, email: string): Promise<UserBody> =>
    (await http.post('/users').send({ name, email }).expect(201))
      .body as UserBody;

  describe('POST /users', () => {
    it('creates a user (201)', async () => {
      const res = await http
        .post('/users')
        .send({ name: '  Ada Lovelace ', email: 'ada@example.com' })
        .expect(201);

      expect(res.body).toMatchObject({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
      });
      expect(res.body).toHaveProperty('id');
    });

    it('returns 409 for a duplicate e-mail', async () => {
      await createUser('Ada', 'ada@example.com');
      await http
        .post('/users')
        .send({ name: 'Other', email: 'ada@example.com' })
        .expect(409);
    });

    it('returns 409 for concurrent requests with the same e-mail', async () => {
      const payload = { name: 'Ada', email: 'race@example.com' };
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
        .send({ name: 'Ada', email: 'ada@example.com', id: missingId })
        .expect(400);
    });
  });

  describe('GET /users/:id', () => {
    it('returns the user (200)', async () => {
      const user = await createUser('Ada', 'ada@example.com');
      const res = await http.get(`/users/${user.id}`).expect(200);
      expect(res.body).toEqual(user);
    });

    it('returns 404 when missing and 400 for an invalid UUID', async () => {
      await http.get(`/users/${missingId}`).expect(404);
      await http.get('/users/not-a-uuid').expect(400);
    });
  });

  describe('GET /users', () => {
    it('paginates with deterministic order and metadata', async () => {
      for (let i = 1; i <= 5; i++)
        await createUser(`User ${i}`, `user${i}@example.com`);

      const page1 = await http.get('/users?page=1&limit=2').expect(200);
      const page3 = await http.get('/users?page=3&limit=2').expect(200);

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

      const byName = await http.get('/users?search=LOVELACE').expect(200);
      const byEmail = await http.get('/users?search=NAVY').expect(200);

      expect((byName.body.data as UserBody[]).map((u) => u.name)).toEqual([
        'Ada Lovelace',
      ]);
      expect((byEmail.body.data as UserBody[]).map((u) => u.name)).toEqual([
        'Grace Hopper',
      ]);
    });

    it('treats LIKE wildcards in search literally', async () => {
      await createUser('Ada', 'ada@example.com');
      const res = await http.get('/users?search=%25').expect(200);
      expect(res.body.meta.total).toBe(0);
    });

    it('returns 400 for invalid pagination', async () => {
      await http.get('/users?limit=101').expect(400);
      await http.get('/users?page=0').expect(400);
    });
  });

  describe('PATCH /users/:id', () => {
    it('updates only the fields sent (200)', async () => {
      const user = await createUser('Ada', 'ada@example.com');
      const res = await http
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

      await http
        .patch(`/users/${ada.id}`)
        .send({ email: 'ada@example.com' })
        .expect(200);
      await http
        .patch(`/users/${ada.id}`)
        .send({ email: 'grace@example.com' })
        .expect(409);
    });

    it('returns 404, and 400 for null values or an invalid UUID', async () => {
      const user = await createUser('Ada', 'ada@example.com');
      await http.patch(`/users/${missingId}`).send({ name: 'X Y' }).expect(404);
      await http.patch(`/users/${user.id}`).send({ name: null }).expect(400);
      await http.patch('/users/not-a-uuid').send({ name: 'X Y' }).expect(400);
    });
  });

  describe('DELETE /users/:id', () => {
    it('deletes the user (204, empty body)', async () => {
      const user = await createUser('Ada', 'ada@example.com');
      const res = await http.delete(`/users/${user.id}`).expect(204);

      expect(res.text).toBe('');
      await http.get(`/users/${user.id}`).expect(404);
    });

    it('returns 404 when missing and 400 for an invalid UUID', async () => {
      await http.delete(`/users/${missingId}`).expect(404);
      await http.delete('/users/not-a-uuid').expect(400);
    });
  });
});
