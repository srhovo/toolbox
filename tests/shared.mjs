import { chromium, webkit } from 'playwright'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'

export const current = await readFile(new URL('../index.html', import.meta.url))
// Same cards, URLs, artwork and fonts as the candidate. A file also works in shallow clones.
export async function baseline() {
  if (process.env.BASELINE_HTML) return readFile(process.env.BASELINE_HTML)
  return execFileSync('git', ['show', '391f097391dfa736f4b95f11becc2f396ac458cd:index.html'], {
    cwd: new URL('..', import.meta.url),
  })
}
export const mobile = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  locale: 'zh-CN',
}
export const launch = (engine) =>
  engine === 'webkit'
    ? webkit.launch({ executablePath: process.env.WEBKIT_PATH || undefined })
    : chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })

export async function serve(run, previous) {
  const server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(req.url === '/before' ? previous : current)
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    await run('http://127.0.0.1:' + server.address().port)
  } finally {
    server.closeAllConnections()
    server.close()
  }
}
