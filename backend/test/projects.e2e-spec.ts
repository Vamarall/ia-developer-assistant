import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { validationPipeOptions } from '../src/config/validation.config.js';
import { AccessTokenService } from '../src/modules/auth/shared/access-token.service.js';

interface ProjectBody {
  id: string;
  ownerId: string;
  name: string;
  description: string | null;
  context: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Caller {
  id: string;
  bearer: string;
}

describe('Projects (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;
  let db: DataSource;
  // Two real users: resource isolation is only meaningful between owners.
  let alice: Caller;
  let bob: Caller;
  const missingId = '00000000-0000-4000-8000-000000000000';

  const as = (caller: Caller) => ({
    post: (url: string) => http.post(url).set('Authorization', caller.bearer),
    get: (url: string) => http.get(url).set('Authorization', caller.bearer),
    patch: (url: string) => http.patch(url).set('Authorization', caller.bearer),
    delete: (url: string) =>
      http.delete(url).set('Authorization', caller.bearer),
  });

  const createCaller = async (name: string, email: string): Promise<Caller> => {
    const res = await http
      .post('/users')
      .send({ name, email, password: 'correct-horse' })
      .expect(201);
    const id = (res.body as { id: string }).id;
    return {
      id,
      bearer: `Bearer ${await app.get(AccessTokenService).sign(id)}`,
    };
  };

  const createProject = async (
    caller: Caller,
    body: Record<string, unknown> = { name: 'Project' },
  ): Promise<ProjectBody> =>
    (await as(caller).post('/projects').send(body).expect(201))
      .body as ProjectBody;

  const findRow = async (id: string) =>
    (
      (await db.query('SELECT * FROM projects WHERE id = $1', [id])) as {
        owner_id: string;
        name: string;
      }[]
    )[0];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe(validationPipeOptions));
    await app.init();
    http = request(app.getHttpServer());
    db = app.get(DataSource);
  });

  beforeEach(async () => {
    // CASCADE: projects reference users, so they are truncated too.
    await db.query('TRUNCATE TABLE "users" CASCADE');
    alice = await createCaller('Alice', 'alice@example.com');
    bob = await createCaller('Bob', 'bob@example.com');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /projects', () => {
    it('creates a project owned by the caller (201)', async () => {
      const res = await as(alice)
        .post('/projects')
        .send({
          name: '  Billing service ',
          description: 'Payments',
          context: 'Uses Stripe.',
        })
        .expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        ownerId: alice.id,
        name: 'Billing service',
        description: 'Payments',
        context: 'Uses Stripe.',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('defaults description and context to null and allows duplicate names', async () => {
      const first = await createProject(alice, { name: 'Same' });
      const second = await createProject(alice, { name: 'Same' });

      expect(first).toMatchObject({ description: null, context: null });
      expect(second.id).not.toBe(first.id);
    });

    it('returns 400 for invalid payloads', async () => {
      const invalid = [
        {},
        { name: '' },
        { name: '   ' },
        { name: 'x'.repeat(101) },
        { name: 'API', description: 'x'.repeat(501) },
        { name: 'API', context: 'x'.repeat(10_001) },
      ];
      for (const body of invalid) {
        await as(alice).post('/projects').send(body).expect(400);
      }
    });

    it('rejects ownerId in the body (400) and never creates the project', async () => {
      await as(alice)
        .post('/projects')
        .send({ name: 'Sneaky', ownerId: bob.id })
        .expect(400);

      const [{ count }] = (await db.query(
        'SELECT count(*)::int AS count FROM projects',
      )) as { count: number }[];
      expect(count).toBe(0);
    });

    it('returns 401 when the token belongs to a deleted user', async () => {
      await db.query('DELETE FROM users WHERE id = $1', [alice.id]);
      await as(alice).post('/projects').send({ name: 'Orphan' }).expect(401);
    });
  });

  describe('GET /projects', () => {
    it("returns only the caller's projects", async () => {
      await createProject(alice, { name: 'Alice 1' });
      await createProject(bob, { name: 'Bob 1' });
      await createProject(alice, { name: 'Alice 2' });

      const res = await as(alice).get('/projects').expect(200);

      expect((res.body.data as ProjectBody[]).map((p) => p.name)).toEqual([
        'Alice 2',
        'Alice 1',
      ]);
      expect(
        (res.body.data as ProjectBody[]).every((p) => p.ownerId === alice.id),
      ).toBe(true);
      expect(res.body.meta).toEqual({
        page: 1,
        limit: 20,
        total: 2,
        totalPages: 1,
      });
    });

    it('paginates newest first with metadata', async () => {
      for (let i = 1; i <= 5; i++) {
        await createProject(alice, { name: `P${i}` });
      }

      const page1 = await as(alice).get('/projects?page=1&limit=2').expect(200);
      const page3 = await as(alice).get('/projects?page=3&limit=2').expect(200);

      expect(page1.body.meta).toEqual({
        page: 1,
        limit: 2,
        total: 5,
        totalPages: 3,
      });
      expect((page1.body.data as ProjectBody[]).map((p) => p.name)).toEqual([
        'P5',
        'P4',
      ]);
      expect((page3.body.data as ProjectBody[]).map((p) => p.name)).toEqual([
        'P1',
      ]);
    });

    it('breaks createdAt ties by id (descending)', async () => {
      const a = await createProject(alice, { name: 'A' });
      const b = await createProject(alice, { name: 'B' });
      await db.query(
        `UPDATE projects SET created_at = '2026-01-01T00:00:00Z' WHERE owner_id = $1`,
        [alice.id],
      );

      const res = await as(alice).get('/projects').expect(200);

      const expected = [a.id, b.id].sort().reverse();
      expect((res.body.data as ProjectBody[]).map((p) => p.id)).toEqual(
        expected,
      );
    });

    it('returns 400 for invalid pagination', async () => {
      await as(alice).get('/projects?limit=101').expect(400);
      await as(alice).get('/projects?page=0').expect(400);
      await as(alice).get('/projects?limit=abc').expect(400);
    });
  });

  describe('GET /projects/:id', () => {
    it('returns the project (200)', async () => {
      const project = await createProject(alice);
      const res = await as(alice).get(`/projects/${project.id}`).expect(200);
      expect(res.body).toEqual(project);
    });

    it('returns 404 for a missing project and 400 for an invalid UUID', async () => {
      await as(alice).get(`/projects/${missingId}`).expect(404);
      await as(alice).get('/projects/not-a-uuid').expect(400);
    });

    it("returns 404 for another user's project", async () => {
      const project = await createProject(bob);
      const res = await as(alice).get(`/projects/${project.id}`).expect(404);
      // Indistinguishable from a missing project.
      expect(res.body.message).toBe('Project not found.');
    });
  });

  describe('PATCH /projects/:id', () => {
    it('updates only the fields sent (200)', async () => {
      const project = await createProject(alice, {
        name: 'Old',
        description: 'Keep me',
      });

      const res = await as(alice)
        .patch(`/projects/${project.id}`)
        .send({ name: '  New ' })
        .expect(200);

      expect(res.body).toMatchObject({
        id: project.id,
        ownerId: alice.id,
        name: 'New',
        description: 'Keep me',
      });
      expect(new Date(res.body.updatedAt).getTime()).toBeGreaterThanOrEqual(
        new Date(project.updatedAt).getTime(),
      );
    });

    it('clears description and context with null', async () => {
      const project = await createProject(alice, {
        name: 'API',
        description: 'd',
        context: 'c',
      });

      const res = await as(alice)
        .patch(`/projects/${project.id}`)
        .send({ description: null, context: null })
        .expect(200);

      expect(res.body).toMatchObject({ description: null, context: null });
    });

    it('returns 400 for an empty payload, null or blank name', async () => {
      const project = await createProject(alice);
      await as(alice).patch(`/projects/${project.id}`).send({}).expect(400);
      await as(alice)
        .patch(`/projects/${project.id}`)
        .send({ name: null })
        .expect(400);
      await as(alice)
        .patch(`/projects/${project.id}`)
        .send({ name: '  ' })
        .expect(400);
    });

    it('rejects an ownership transfer (400) and keeps the owner', async () => {
      const project = await createProject(alice);

      await as(alice)
        .patch(`/projects/${project.id}`)
        .send({ ownerId: bob.id })
        .expect(400);
      await as(alice)
        .patch(`/projects/${project.id}`)
        .send({ name: 'Renamed', ownerId: bob.id })
        .expect(400);

      const row = await findRow(project.id);
      expect(row.owner_id).toBe(alice.id);
      expect(row.name).toBe(project.name);
    });

    it("returns 404 for another user's project and leaves it unchanged", async () => {
      const project = await createProject(bob, { name: 'Bob only' });

      await as(alice)
        .patch(`/projects/${project.id}`)
        .send({ name: 'Hijacked' })
        .expect(404);

      expect((await findRow(project.id)).name).toBe('Bob only');
    });

    it('returns 404 for a missing project and 400 for an invalid UUID', async () => {
      await as(alice)
        .patch(`/projects/${missingId}`)
        .send({ name: 'X' })
        .expect(404);
      await as(alice)
        .patch('/projects/not-a-uuid')
        .send({ name: 'X' })
        .expect(400);
    });
  });

  describe('DELETE /projects/:id', () => {
    it('deletes the project (204, empty body)', async () => {
      const project = await createProject(alice);

      const res = await as(alice).delete(`/projects/${project.id}`).expect(204);

      expect(res.text).toBe('');
      expect(await findRow(project.id)).toBeUndefined();
      await as(alice).get(`/projects/${project.id}`).expect(404);
    });

    it("returns 404 for another user's project and keeps it", async () => {
      const project = await createProject(bob);

      await as(alice).delete(`/projects/${project.id}`).expect(404);

      expect(await findRow(project.id)).toBeDefined();
    });

    it('returns 404 for a missing project and 400 for an invalid UUID', async () => {
      await as(alice).delete(`/projects/${missingId}`).expect(404);
      await as(alice).delete('/projects/not-a-uuid').expect(400);
    });
  });

  describe('authentication and data exposure', () => {
    it('returns 401 on every route without a valid token', async () => {
      const project = await createProject(alice);

      await http.post('/projects').send({ name: 'X' }).expect(401);
      await http.get('/projects').expect(401);
      await http.get(`/projects/${project.id}`).expect(401);
      await http
        .patch(`/projects/${project.id}`)
        .send({ name: 'X' })
        .expect(401);
      await http.delete(`/projects/${project.id}`).expect(401);
      await http
        .get('/projects')
        .set('Authorization', 'Bearer not-a-jwt')
        .expect(401);
    });

    it('never includes owner (user) data in responses', async () => {
      const project = await createProject(alice);
      const one = await as(alice).get(`/projects/${project.id}`).expect(200);
      const list = await as(alice).get('/projects').expect(200);

      for (const body of [project, one.body, list.body.data[0]]) {
        expect(body).not.toHaveProperty('owner');
        expect(JSON.stringify(body)).not.toContain('alice@example.com');
      }
    });

    it("deletes a user's projects when the user is deleted (cascade)", async () => {
      const project = await createProject(alice);
      await db.query('DELETE FROM users WHERE id = $1', [alice.id]);
      expect(await findRow(project.id)).toBeUndefined();
    });
  });
});
