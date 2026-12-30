import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { current, mobile } from './shared.mjs'

// Hold the end of the document so correctness doesn't depend on a particular network speed.
export async function checkStreaming(browser) {
  const cut = current.indexOf('<dialog')
  assert.ok(cut > current.indexOf('</main>'))
  let finish
  const server = createServer((req, res) => {
    if (req.url !== '/') return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.write(current.subarray(0, cut))
    finish = () => res.end(current.subarray(cut))
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  try {
    for (const [userAgent, route, title] of [
      ['Android Mobile Chrome/141', 'android', '安装前请先备份'],
      ['Android Mobile MicroMessenger/8.0', 'wechat', '请在浏览器中继续下载'],
      ['iPhone Mobile QQ/9.0', 'online', '这是安卓安装包'],
    ]) {
      const p = await browser.newPage({ ...mobile, userAgent, reducedMotion: 'reduce' })
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      await p.route('**/*', (r) => {
        if (r.request().url() === url) return r.continue()
        errors.push(r.request().url())
        return r.abort()
      })
      try {
        await p.goto(url, { waitUntil: 'commit' })
        await p.locator('#fridge .actions').waitFor({ timeout: 10000 })
        const state = await p.evaluate(() => ({
          ready: document.readyState,
          sheet: !!document.querySelector('dialog'),
          routes: [...document.querySelectorAll('.choice:checked')].map((el) => el.id),
        }))
        assert.deepEqual(state, {
          ready: 'loading', sheet: false, routes: [route, 'ccm-' + route, 'fridge-' + route],
        })
        // A manual switch made during loading must survive the last chunk.
        if (route !== 'android') await p.locator('label[for="ccm-android"]').tap()
        await p.locator('#ccm [data-migrate]').first().tap()
        assert.equal(p.url(), url)
        finish()
        await p.waitForLoadState('domcontentloaded')
        assert.equal(await p.locator('#title').textContent(), title)
        assert.equal(await p.locator('#ccm-android').isChecked(), true)
        assert.equal(await p.locator('#sheet[open] .hint').count(), 1)
        await p.keyboard.press('Escape')
        assert.equal(p.url(), url)
        assert.deepEqual(errors, [])
      } finally {
        await p.close()
      }
    }
    console.log('  initial routes and guarded taps before the last HTML chunk ✓')
  } finally {
    server.closeAllConnections()
    server.close()
  }
}
