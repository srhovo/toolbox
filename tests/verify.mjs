// Read the public entry points without interacting with any browser profile.
import { createHash } from 'node:crypto'
import { current } from './shared.mjs'

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const expected = digest(current)
console.log('Expected SHA-256', expected)
const sites = ['https://srhovo.github.io/toolbox/', 'https://xiaxuetoolbox.pages.dev/']
const checks = sites.flatMap((site) => [site, site + '?v=' + expected.slice(0, 12)])
await Promise.all(
  checks.map(async (url) => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const bytes = Buffer.from(await response.arrayBuffer())
      if (!bytes.equals(current)) throw new Error('different content ' + digest(bytes))
      console.log('OK', url, bytes.length, 'bytes')
    } catch (error) {
      process.exitCode = 1
      console.error(url, error.message)
    }
  }),
)
