import 'dotenv/config';

function integer(name: string, fallback: number, max: number) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1 || value > max) throw new Error('Invalid ' + name);
  return value;
}

function settings() {
  const environment = process.env.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(environment)) {
    throw new Error('NODE_ENV must be development, test or production.');
  }
  const url = process.env.DATABASE_URL;
  if (!url || !URL.canParse(url) || !['postgres:', 'postgresql:'].includes(new URL(url).protocol)) {
    throw new Error('A PostgreSQL DATABASE_URL is required.');
  }
  const origin = process.env.APP_ORIGIN;
  if (!origin || !URL.canParse(origin) || !/^https?:\/\//.test(origin) || new URL(origin).origin !== origin) {
    throw new Error('APP_ORIGIN must be an HTTP(S) origin without a trailing slash.');
  }
  const secure = process.env.COOKIE_SECURE ?? 'true';
  if (!['true', 'false'].includes(secure)) throw new Error('Invalid COOKIE_SECURE');
  if (environment === 'production' && (secure !== 'true' || !origin.startsWith('https:'))) {
    throw new Error('Production requires HTTPS and secure cookies.');
  }
  return {
    docsEnabled: environment !== 'production',
    trustProxy: process.env.TRUST_PROXY === 'true',
    devtools: environment === 'development' && process.env.NEST_DEVTOOLS === 'true',
    url, origin, secure: secure === 'true', port: integer('PORT', 3000, 65535),
    poolSize: integer('DB_POOL_SIZE', 10, 100),
    ttl: integer('SESSION_TTL_HOURS', 12, 720) * 3600000,
  };
}

export const config = settings();
