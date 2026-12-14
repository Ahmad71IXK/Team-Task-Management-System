const { DataSource } = require('typeorm');
const { testDatabase } = require('./test-app.cjs');

async function start() {
  // Browser tests always use their own in-memory database, even on developer machines.
  delete process.env.TEST_POSTGRES_URL;
  const database = await testDatabase();
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: database.url,
    DB_POOL_SIZE: '1',
    APP_ORIGIN: 'http://127.0.0.1:5174',
    COOKIE_SECURE: 'false',
    SESSION_TTL_HOURS: '1',
  });

  const { createApp } = require('../dist/main');
  const { seedDemo } = require('../dist/database/seeds/demo');
  const app = await createApp();
  await app.init();
  const source = app.get(DataSource);
  await source.runMigrations();
  await seedDemo(source, process.env.E2E_PASSWORD);
  await app.listen(3100, '127.0.0.1');

  async function close() {
    await app.close();
    await database.close();
  }
  process.once('SIGTERM', close);
  process.once('SIGINT', close);
}

start().catch(error => {
  console.error('Cannot start browser test API:', error.message);
  process.exit(1);
});
