import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { validationPipeOptions } from '../src/config/validation.config.js';
import { AccessTokenService } from '../src/modules/auth/shared/access-token.service.js';

interface DocumentBody {
  id: string;
  projectId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

interface Caller {
  id: string;
  bearer: string;
}

describe('Documents (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;
  let db: DataSource;
  // Two real users, each with a project: isolation is only meaningful
  // between owners.
  let alice: Caller;
  let bob: Caller;
  let aliceProject: string;
  let bobProject: string;
  const missingId = '00000000-0000-4000-8000-000000000000';

  const as = (caller: Caller) => ({
    post: (url: string) => http.post(url).set('Authorization', caller.bearer),
    get: (url: string) => http.get(url).set('Authorization', caller.bearer),
    patch: (url: string) => http.patch(url).set('Authorization', caller.bearer),
    delete: (url: string) =>
      http.delete(url).set('Authorization', caller.bearer),
  });

  const docsUrl = (projectId: string) => `/projects/${projectId}/documents`;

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

  const createProject = async (caller: Caller, name = 'Project') =>
    (
      (await as(caller).post('/projects').send({ name }).expect(201)).body as {
        id: string;
      }
    ).id;

  const createDocument = async (
    caller: Caller,
    projectId: string,
    body: Record<string, unknown> = { title: 'Doc', content: 'Body' },
  ): Promise<DocumentBody> =>
    (await as(caller).post(docsUrl(projectId)).send(body).expect(201))
      .body as DocumentBody;

  const findRow = async (id: string) =>
    (
      (await db.query('SELECT * FROM documents WHERE id = $1', [id])) as {
        project_id: string;
        title: string;
        content: string;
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
    // CASCADE: projects reference users and documents reference projects.
    await db.query('TRUNCATE TABLE "users" CASCADE');
    alice = await createCaller('Alice', 'alice@example.com');
    bob = await createCaller('Bob', 'bob@example.com');
    aliceProject = await createProject(alice, 'Alice project');
    bobProject = await createProject(bob, 'Bob project');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /projects/:projectId/documents', () => {
    it('creates a document in the project (201)', async () => {
      const res = await as(alice)
        .post(docsUrl(aliceProject))
        .send({ title: '  Overview ', content: '  # Title\n' })
        .expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        projectId: aliceProject,
        title: 'Overview',
        content: '  # Title\n',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('returns 400 for invalid payloads', async () => {
      const invalid = [
        {},
        { title: 'T' },
        { content: 'C' },
        { title: '', content: 'C' },
        { title: '   ', content: 'C' },
        { title: 'x'.repeat(256), content: 'C' },
        { title: 'T', content: '' },
        { title: 'T', content: ' \n\t' },
        { title: 'T', content: 'x'.repeat(50_001) },
      ];
      for (const body of invalid) {
        await as(alice).post(docsUrl(aliceProject)).send(body).expect(400);
      }
    });

    it('rejects projectId in the body (400) and creates nothing', async () => {
      await as(alice)
        .post(docsUrl(aliceProject))
        .send({ title: 'T', content: 'C', projectId: bobProject })
        .expect(400);

      const [{ count }] = (await db.query(
        'SELECT count(*)::int AS count FROM documents',
      )) as { count: number }[];
      expect(count).toBe(0);
    });

    it("returns 404 for another user's project and creates nothing", async () => {
      const res = await as(alice)
        .post(docsUrl(bobProject))
        .send({ title: 'T', content: 'C' })
        .expect(404);

      expect(res.body.message).toBe('Project not found.');
      const [{ count }] = (await db.query(
        'SELECT count(*)::int AS count FROM documents',
      )) as { count: number }[];
      expect(count).toBe(0);
    });

    it('returns 404 for a missing project and 400 for an invalid UUID', async () => {
      const body = { title: 'T', content: 'C' };
      await as(alice).post(docsUrl(missingId)).send(body).expect(404);
      await as(alice).post(docsUrl('not-a-uuid')).send(body).expect(400);
    });
  });

  describe('GET /projects/:projectId/documents', () => {
    it("lists only the project's documents, without content", async () => {
      await createDocument(alice, aliceProject, { title: 'A1', content: 'x' });
      const otherProject = await createProject(alice, 'Other');
      await createDocument(alice, otherProject, { title: 'O1', content: 'x' });
      await createDocument(bob, bobProject, { title: 'B1', content: 'x' });
      await createDocument(alice, aliceProject, { title: 'A2', content: 'x' });

      const res = await as(alice).get(docsUrl(aliceProject)).expect(200);

      const data = res.body.data as Record<string, unknown>[];
      expect(data.map((d) => d.title)).toEqual(['A2', 'A1']);
      for (const item of data) {
        expect(Object.keys(item).sort()).toEqual([
          'createdAt',
          'id',
          'projectId',
          'title',
          'updatedAt',
        ]);
        expect(item.projectId).toBe(aliceProject);
      }
      expect(res.body.meta).toEqual({
        page: 1,
        limit: 20,
        total: 2,
        totalPages: 1,
      });
    });

    it('paginates newest first with metadata', async () => {
      for (let i = 1; i <= 5; i++) {
        await createDocument(alice, aliceProject, {
          title: `D${i}`,
          content: 'x',
        });
      }

      const url = docsUrl(aliceProject);
      const page1 = await as(alice).get(`${url}?page=1&limit=2`).expect(200);
      const page3 = await as(alice).get(`${url}?page=3&limit=2`).expect(200);

      expect(page1.body.meta).toEqual({
        page: 1,
        limit: 2,
        total: 5,
        totalPages: 3,
      });
      expect((page1.body.data as DocumentBody[]).map((d) => d.title)).toEqual([
        'D5',
        'D4',
      ]);
      expect((page3.body.data as DocumentBody[]).map((d) => d.title)).toEqual([
        'D1',
      ]);
    });

    it('breaks createdAt ties by id (descending)', async () => {
      const a = await createDocument(alice, aliceProject);
      const b = await createDocument(alice, aliceProject);
      await db.query(
        `UPDATE documents SET created_at = '2026-01-01T00:00:00Z' WHERE project_id = $1`,
        [aliceProject],
      );

      const res = await as(alice).get(docsUrl(aliceProject)).expect(200);

      expect((res.body.data as DocumentBody[]).map((d) => d.id)).toEqual(
        [a.id, b.id].sort().reverse(),
      );
    });

    it('returns 400 for invalid pagination', async () => {
      const url = docsUrl(aliceProject);
      await as(alice).get(`${url}?limit=101`).expect(400);
      await as(alice).get(`${url}?page=0`).expect(400);
      await as(alice).get(`${url}?limit=abc`).expect(400);
    });

    it("returns 404 for another user's project (not an empty list)", async () => {
      await createDocument(bob, bobProject);
      await as(alice).get(docsUrl(bobProject)).expect(404);
    });
  });

  describe('GET /projects/:projectId/documents/:id', () => {
    it('returns the document with its content (200)', async () => {
      const doc = await createDocument(alice, aliceProject);
      const res = await as(alice)
        .get(`${docsUrl(aliceProject)}/${doc.id}`)
        .expect(200);
      expect(res.body).toEqual(doc);
    });

    it("returns 404 for another user's document", async () => {
      const doc = await createDocument(bob, bobProject);

      // Through Bob's project id: the ownership check fails.
      const viaBobProject = await as(alice)
        .get(`${docsUrl(bobProject)}/${doc.id}`)
        .expect(404);
      expect(viaBobProject.body.message).toBe('Project not found.');

      // Through Alice's own project id: the document is not in it.
      const viaOwnProject = await as(alice)
        .get(`${docsUrl(aliceProject)}/${doc.id}`)
        .expect(404);
      expect(viaOwnProject.body.message).toBe('Document not found.');
    });

    it('returns 404 for a document of another project of the same owner', async () => {
      const otherProject = await createProject(alice, 'Other');
      const doc = await createDocument(alice, otherProject);

      await as(alice)
        .get(`${docsUrl(aliceProject)}/${doc.id}`)
        .expect(404);
    });

    it('returns 404 for a missing document and 400 for invalid UUIDs', async () => {
      const url = docsUrl(aliceProject);
      await as(alice).get(`${url}/${missingId}`).expect(404);
      await as(alice).get(`${url}/not-a-uuid`).expect(400);
      await as(alice)
        .get(`${docsUrl('not-a-uuid')}/${missingId}`)
        .expect(400);
    });
  });

  describe('PATCH /projects/:projectId/documents/:id', () => {
    it('updates only the fields sent (200)', async () => {
      const doc = await createDocument(alice, aliceProject, {
        title: 'Old',
        content: 'Keep me',
      });

      const res = await as(alice)
        .patch(`${docsUrl(aliceProject)}/${doc.id}`)
        .send({ title: '  New ' })
        .expect(200);

      expect(res.body).toMatchObject({
        id: doc.id,
        projectId: aliceProject,
        title: 'New',
        content: 'Keep me',
      });
      expect(new Date(res.body.updatedAt).getTime()).toBeGreaterThanOrEqual(
        new Date(doc.updatedAt).getTime(),
      );
    });

    it('returns 400 for an empty payload, null or blank fields', async () => {
      const doc = await createDocument(alice, aliceProject);
      const url = `${docsUrl(aliceProject)}/${doc.id}`;
      for (const body of [
        {},
        { title: null },
        { title: '  ' },
        { content: null },
        { content: '\n' },
      ]) {
        await as(alice).patch(url).send(body).expect(400);
      }
    });

    it('rejects moving the document (projectId → 400) and keeps it in place', async () => {
      const doc = await createDocument(alice, aliceProject);
      const otherProject = await createProject(alice, 'Other');
      const url = `${docsUrl(aliceProject)}/${doc.id}`;

      await as(alice).patch(url).send({ projectId: otherProject }).expect(400);
      await as(alice)
        .patch(url)
        .send({ title: 'Renamed', projectId: otherProject })
        .expect(400);

      const row = await findRow(doc.id);
      expect(row.project_id).toBe(aliceProject);
      expect(row.title).toBe(doc.title);
    });

    it("returns 404 for another user's document and leaves it unchanged", async () => {
      const doc = await createDocument(bob, bobProject, {
        title: 'Bob only',
        content: 'secret',
      });

      await as(alice)
        .patch(`${docsUrl(bobProject)}/${doc.id}`)
        .send({ title: 'Hijacked' })
        .expect(404);
      await as(alice)
        .patch(`${docsUrl(aliceProject)}/${doc.id}`)
        .send({ title: 'Hijacked' })
        .expect(404);

      expect((await findRow(doc.id)).title).toBe('Bob only');
    });

    it('returns 404 for a missing document and 400 for an invalid UUID', async () => {
      const url = docsUrl(aliceProject);
      await as(alice)
        .patch(`${url}/${missingId}`)
        .send({ title: 'X' })
        .expect(404);
      await as(alice)
        .patch(`${url}/not-a-uuid`)
        .send({ title: 'X' })
        .expect(400);
    });
  });

  describe('DELETE /projects/:projectId/documents/:id', () => {
    it('deletes the document (204, empty body)', async () => {
      const doc = await createDocument(alice, aliceProject);
      const url = `${docsUrl(aliceProject)}/${doc.id}`;

      const res = await as(alice).delete(url).expect(204);

      expect(res.text).toBe('');
      expect(await findRow(doc.id)).toBeUndefined();
      await as(alice).get(url).expect(404);
    });

    it("returns 404 for another user's document and keeps it", async () => {
      const doc = await createDocument(bob, bobProject);

      await as(alice)
        .delete(`${docsUrl(bobProject)}/${doc.id}`)
        .expect(404);
      await as(alice)
        .delete(`${docsUrl(aliceProject)}/${doc.id}`)
        .expect(404);

      expect(await findRow(doc.id)).toBeDefined();
    });

    it('returns 404 for a missing document and 400 for an invalid UUID', async () => {
      const url = docsUrl(aliceProject);
      await as(alice).delete(`${url}/${missingId}`).expect(404);
      await as(alice).delete(`${url}/not-a-uuid`).expect(400);
    });
  });

  describe('authentication, data exposure and cascades', () => {
    it('returns 401 on every route without a valid token', async () => {
      const doc = await createDocument(alice, aliceProject);
      const url = docsUrl(aliceProject);

      await http.post(url).send({ title: 'T', content: 'C' }).expect(401);
      await http.get(url).expect(401);
      await http.get(`${url}/${doc.id}`).expect(401);
      await http.patch(`${url}/${doc.id}`).send({ title: 'X' }).expect(401);
      await http.delete(`${url}/${doc.id}`).expect(401);
      await http.get(url).set('Authorization', 'Bearer not-a-jwt').expect(401);
    });

    it('never includes project data in responses', async () => {
      const doc = await createDocument(alice, aliceProject);
      const one = await as(alice)
        .get(`${docsUrl(aliceProject)}/${doc.id}`)
        .expect(200);
      const list = await as(alice).get(docsUrl(aliceProject)).expect(200);

      for (const body of [doc, one.body, list.body.data[0]]) {
        expect(body).not.toHaveProperty('project');
        expect(JSON.stringify(body)).not.toContain('Alice project');
      }
    });

    it("deletes a project's documents when the project is deleted", async () => {
      const doc = await createDocument(alice, aliceProject);
      await as(alice).delete(`/projects/${aliceProject}`).expect(204);
      expect(await findRow(doc.id)).toBeUndefined();
    });

    it("deletes a user's documents when the user is deleted (cascade chain)", async () => {
      const doc = await createDocument(alice, aliceProject);
      await db.query('DELETE FROM users WHERE id = $1', [alice.id]);
      expect(await findRow(doc.id)).toBeUndefined();
    });

    it('enforces the not-blank rules in the database (CHECK constraints)', async () => {
      for (const [title, content] of [
        ['   ', 'C'],
        ['T', ' \n\t '],
      ]) {
        await expect(
          db.query(
            'INSERT INTO documents (project_id, title, content) VALUES ($1, $2, $3)',
            [aliceProject, title, content],
          ),
        ).rejects.toThrow(/CHK_documents_/);
      }
    });
  });
});
