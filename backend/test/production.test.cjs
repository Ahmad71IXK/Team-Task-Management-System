const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { startTestApp } = require('./test-app.cjs');
const { seedDemo } = require('../dist/database/seeds/demo');

test('production hides API docs, checks readiness and sets secure cookies', async t => {
  const { api, origin, source } = await startTestApp(t, { production: true, migrate: false });
  for (const path of ['/api/docs', '/api/docs/openapi.json', '/api/docs/swagger-ui-bundle.js']) {
    await api.get(path).expect(404);
  }
  await api.get('/api/health').expect(503, {
    code: 'SERVICE_UNAVAILABLE', message: 'Service is not ready.',
  });
  await source.runMigrations();
  await api.get('/api/health').expect(200, { status: 'ok' });
  const password = randomUUID();
  await seedDemo(source, password);
  const login = await api.post('/api/auth/login').set('Origin', origin)
    .send({ email: 'manager@example.test', password }).expect(200);
  assert.match(login.headers['set-cookie'][0], /; Secure/);
});
