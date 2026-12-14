import { randomBytes } from 'node:crypto'
import { defineConfig } from '@playwright/test'

process.env.E2E_PASSWORD ??= randomBytes(24).toString('hex')
const baseURL = 'http://127.0.0.1:5174'
const api = 'http://127.0.0.1:3100'

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 40_000,
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: [
    {
      command: 'npm --prefix ../backend run build && node ../backend/test/browser-server.cjs',
      url: api + '/api/health',
      timeout: 90_000,
    },
    {
      command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 5174',
      env: { API_TARGET: api },
      url: baseURL,
    },
  ],
})
