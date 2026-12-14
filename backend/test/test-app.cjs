const { randomUUID } = require('node:crypto');
const { PGlite } = require('@electric-sql/pglite');
const { PGLiteSocketServer } = require('@electric-sql/pglite-socket');
const { Client } = require('pg');
const { DataSource } = require('typeorm');
const request = require('supertest');

async function testDatabase() {
  if (process.env.TEST_POSTGRES_URL) {
    // Only migrate a fresh, uniquely named database owned by this test.
    const url = new URL(process.env.TEST_POSTGRES_URL);
    const admin = new Client({ connectionString: url.href });
    const name = 'team_test_' + randomUUID().replaceAll('-', '');
    await admin.connect();
    try {
      await admin.query('CREATE DATABASE ' + name);
    } catch (error) {
      await admin.end();
      throw error;
    }
    url.pathname = '/' + name;
    return {
      url: url.href,
      async close() {
        try {
          await admin.query('DROP DATABASE ' + name);
        } finally {
          await admin.end();
        }
      },
    };
  }

  const db = await PGlite.create();
  const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 0 });
  await server.start();
  return {
    url: 'postgres://postgres@' + server.getServerConn() + '/postgres',
    async close() {
      await server.stop();
      await db.close();
    },
  };
}

async function startTestApp(t, { production = false, migrate = true, trustProxy = false } = {}) {
  const database = await testDatabase();
  let app;
  t.after(async () => {
    try {
      await app?.close();
    } finally {
      await database.close();
    }
  });
  const origin = production ? 'https://app.example.test' : 'http://localhost:5173';
  Object.assign(process.env, {
    NODE_ENV: production ? 'production' : 'test',
    APP_ORIGIN: origin, COOKIE_SECURE: String(production), TRUST_PROXY: String(trustProxy), SESSION_TTL_HOURS: '1',
    // PGlite has one backend connection. PostgreSQL can exercise concurrent row locks.
    DB_POOL_SIZE: process.env.TEST_POSTGRES_URL ? '5' : '1',
    DATABASE_URL: database.url,
  });
  app = await require('../dist/main').createApp();
  await app.init();
  const source = app.get(DataSource);
  if (migrate) await source.runMigrations();
  return { source, origin, api: request(app.getHttpServer()) };
}

module.exports = { startTestApp, testDatabase };
