const { test } = require('node:test');
const { startTestApp } = require('./test-app.cjs');

test('a single trusted reverse proxy preserves separate client login limits', async t => {
  const { api, origin } = await startTestApp(t, { trustProxy: true });
  const attempt = ip => api.post('/api/auth/login')
    .set('Origin', origin)
    .set('X-Forwarded-For', ip)
    .send({});

  for (let i = 0; i < 10; i++) {
    await attempt('192.0.2.1').expect(400);
  }
  await attempt('192.0.2.1').expect(429);
  await attempt('192.0.2.2').expect(400);
});
