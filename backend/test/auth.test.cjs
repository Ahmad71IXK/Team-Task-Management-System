const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID, createHash } = require('node:crypto');
const request = require('supertest');
const { PGlite } = require('@electric-sql/pglite');
const { PGLiteSocketServer } = require('@electric-sql/pglite-socket');
const { DataSource } = require('typeorm');
const { seedDemo } = require('../dist/database/seeds/demo');
const { visibleProjects } = require('../dist/projects/project-access');
const { visibleTasks } = require('../dist/tasks/task-access');

test('NestJS auth and developer directory', async t => {
  const db = await PGlite.create();
  const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 0 });
  let app;
  t.after(async () => {
    await app?.close();
    await server.stop();
    await db.close();
  });
  await server.start();
  const origin = 'http://localhost:5173';
  Object.assign(process.env, {
    NODE_ENV: 'test', APP_ORIGIN: origin, COOKIE_SECURE: 'false', SESSION_TTL_HOURS: '1',
    DATABASE_URL: 'postgres://postgres@' + server.getServerConn() + '/postgres',
  });
  app = await require('../dist/main').createApp();
  await app.init();
  const source = app.get(DataSource);
  await source.runMigrations();
  const password = randomUUID();
  const api = request(app.getHttpServer());
  const login = (email, secret = password) => api.post('/api/auth/login')
    .set('Origin', origin).send({ email, password: secret });

  await t.test('seed matches dashboard fixtures and preserves edits', async () => {
    const now = Date.now();
    assert.equal(await seedDemo(source, password, now), true);
    await source.query("UPDATE projects SET description='edited' WHERE name='Atlas'");
    assert.equal(await seedDemo(source, randomUUID()), false);
    assert.equal(await source.getRepository('User').count(), 3);
    assert.equal(await source.getRepository('Project').count(), 3);
    assert.equal(await source.getRepository('ProjectMember').count(), 4);
    assert.equal(await source.getRepository('Project').countBy({ description: 'edited' }), 1);
    assert.equal(await source.getRepository('TaskHistory').count(), 6);
    assert.equal(await source.getRepository('TaskComment').count(), 1);
    const tasks = await source.getRepository('Task').find();
    assert.equal(tasks.length, 6);
    for (const status of ['TODO', 'IN_PROGRESS', 'DONE']) {
      assert.equal(tasks.filter(row => row.status === status).length, 2);
    }
    assert.equal(tasks.filter(row => row.status !== 'DONE' && row.deadline < now).length, 2);
    const hashes = await source.query('SELECT password_hash FROM users');
    for (const row of hashes) assert.ok(row.password_hash.startsWith('$argon2id$'));
  });

  await t.test('membership limits projects and assignment limits tasks within Atlas', async () => {
    const users = source.getRepository('User');
    const projects = source.getRepository('Project');
    const tasks = source.getRepository('Task');
    const ada = await users.findOneByOrFail({ name: 'Ada' });
    const ben = await users.findOneByOrFail({ name: 'Ben' });
    const manager = await users.findOneByOrFail({ role: 'MANAGER' });
    const atlas = await projects.findOneByOrFail({ name: 'Atlas' });
    assert.equal(await visibleProjects(projects, manager).getCount(), 3);
    assert.equal(await visibleTasks(tasks, manager).getCount(), 6);
    const names = await visibleProjects(projects, ada).getMany();
    assert.deepEqual(names.map(p => p.name).sort(), ['Atlas', 'Cedar']);
    const onAtlas = actor => visibleTasks(tasks, actor)
      .andWhere('task.projectId = :project', { project: atlas.id });
    assert.equal(await onAtlas(ada).getCount(), 3);
    const benTasks = await onAtlas(ben).getMany();
    assert.equal(benTasks.length, 1);
    assert.equal(await onAtlas(ada).andWhere('task.id = :id', { id: benTasks[0].id }).getCount(), 0);
  });

  await t.test('protected routes, origin and DTO validation', async () => {
    await api.get('/api/auth/me').expect(401);
    await api.get('/api/developers').expect(401);
    await api.post('/api/auth/login').send({}).expect(403);
    await api.post('/api/auth/login').set('Origin', origin)
      .send({ email: 'ada@example.test', password, role: 'MANAGER' }).expect(400);
    const wrong = await login('ada@example.test', randomUUID()).expect(401);
    const unknown = await login('unknown@example.test').expect(401);
    assert.deepEqual(wrong.body, unknown.body);
    assert.equal(await source.getRepository('Session').count(), 0);
  });

  await t.test('developer session, role restriction and revocation', async () => {
    const result = await login(' ADA@example.test ').expect(200);
    assert.equal(result.body.role, 'DEVELOPER');
    assert.deepEqual(Object.keys(result.body).sort(), ['email', 'id', 'name', 'role']);
    const header = result.headers['set-cookie'][0];
    assert.match(header, /HttpOnly/);
    assert.match(header, /SameSite=Lax/);
    const cookie = header.split(';')[0];
    const [session] = await source.query('SELECT token_hash FROM sessions');
    assert.equal(session.token_hash, createHash('sha256').update(cookie.split('=')[1]).digest('hex'));
    await api.get('/api/auth/me').set('Cookie', cookie).expect(200, result.body);
    await api.get('/api/developers').set('Cookie', cookie).expect(403);
    await api.post('/api/auth/logout').set('Origin', 'https://other.test').set('Cookie', cookie).expect(403);
    await api.post('/api/auth/logout').set('Origin', origin).set('Cookie', cookie).expect(204);
    await api.get('/api/auth/me').set('Cookie', cookie).expect(401);
    assert.equal(await source.getRepository('Session').count(), 0);
  });

  await t.test('manager directory, limited fields and expired session', async () => {
    const result = await login('manager@example.test').expect(200);
    const cookie = result.headers['set-cookie'][0].split(';')[0];
    const list = await api.get('/api/developers').set('Cookie', cookie).expect(200);
    assert.deepEqual(list.body.map(row => row.name), ['Ada', 'Ben']);
    assert.deepEqual(Object.keys(list.body[0]).sort(), ['id', 'name']);
    await source.query("UPDATE sessions SET created_at=now()-interval '2 hours', expires_at=now()-interval '1 hour'");
    await api.get('/api/developers').set('Cookie', cookie).expect(401);
  });

  await t.test('login attempts are rate limited', async () => {
    for (let i = 0; i < 11; i++) {
      const result = await login('invalid');
      if (result.status === 429) return;
      assert.equal(result.status, 400);
    }
    assert.fail('Login did not return 429');
  });
});
