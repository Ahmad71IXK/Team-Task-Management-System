import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const target = new URL('../.env', import.meta.url)
const template = readFileSync(new URL('../.env.example', import.meta.url), 'utf8')
const settings = template
  .replace(/^POSTGRES_PASSWORD=$/m, 'POSTGRES_PASSWORD=' + randomBytes(32).toString('hex'))
  .replace(/^DEMO_PASSWORD=$/m, 'DEMO_PASSWORD=' + randomBytes(18).toString('hex'))

try {
  writeFileSync(target, settings, { flag: 'wx', mode: 0o600 })
  console.log('Created .env for Docker Compose. See DEMO_PASSWORD for the demo login.')
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.log('Keeping your existing .env.')
}
