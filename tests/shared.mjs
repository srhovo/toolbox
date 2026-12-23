import { chromium, webkit } from 'playwright'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'

export const current = await readFile(new URL('../index.html', import.meta.url))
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
