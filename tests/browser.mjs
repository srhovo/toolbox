import assert from 'node:assert/strict'
import { launch, mobile, serve } from './shared.mjs'

const groups = [
  ['#madan', 'https://madan.pages.dev/', 'https://www.pgyer.com/madanqi-android'],
  ['#ccm', 'https://xiaxueccm.pages.dev/', 'https://www.pgyer.com/xueccm'],
  ['#ccm details', 'https://xiaxueorca.pages.dev/', 'https://www.pgyer.com/xueorca'],
  ['#fridge', 'https://srhovo.github.io/FridgeChef/'],
]
const downloads = groups.filter((row) => row[2]).map((row) => row[2])
const hash = (url) => '#dl=' + encodeURIComponent(url)
const sizes = [
  [320, 568],
  [360, 720],
  [390, 844],
  [430, 932],
  [768, 1024],
  [844, 390],
  [1366, 900],
]

async function exercise(engine, base) {
  const b = await launch(engine)
  console.log(engine, b.version())
  const errors = []
  async function page(options = {}) {
    const p = await b.newPage({ ...mobile, ...options })
    p.setDefaultTimeout(5500)
    p.on('pageerror', (e) => errors.push(e.message))
    // Never navigate to real download sites or write to the host clipboard.
    await p.route('**/*', (route) => {
      if (new URL(route.request().url()).origin === base) return route.continue()
      errors.push(route.request().url())
      return route.abort()
    })
    await p.addInitScript(() => {
      window.copied = []
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text) => {
            if (window.deny) throw new Error('Permission denied')
            window.copied.push(text)
          },
        },
      })
      document.execCommand = (cmd) => {
        const field = document.querySelector('textarea')
        if (cmd !== 'copy' || !field || window.block) return false
        window.copied.push(field.value)
        return true
      }
    })
    return p
  }
  try {
    const p = await page()
    await p.goto(base)
    const tap = (selector) => p.locator(selector).tap()
    const copied = () => p.evaluate(() => window.copied.at(-1))
    const visible = () => p.locator('dialog[open]').isVisible()
    const close = async () => {
      await tap('.close')
      assert.equal(await visible(), false)
    }
    assert.equal(await p.locator('article').count(), 3)
    assert.equal(await p.locator('main a').count(), 7)
    assert.equal(await p.locator('details').getAttribute('open'), null)
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height })
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
      const issues = await p.evaluate(() =>
        [...document.querySelectorAll('a,button,summary')]
          .filter((el) => {
            const box = el.getBoundingClientRect()
            return (
              box.width &&
              (box.height < 44 || box.width < 44 || box.right > innerWidth + 1 || box.left < 0)
            )
          })
          .map((el) => el.textContent),
      )
      assert.deepEqual(issues, [], 'touch targets ' + width)
      if (width === 390)
        assert.ok(
          await p.locator('#fridge').evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
        )
      await tap('#ccm .more')
      assert.equal(await p.locator('.row').count(), 4)
      assert.ok(await p.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      await close()
    }
    await p.setViewportSize(mobile.viewport)
    await tap('summary')
    for (const [group, ...urls] of groups) {
      const bar = group + ' > .actions'
      assert.deepEqual(await p.locator(bar + ' a').evaluateAll((links) => links.map((a) => a.href)), urls)
      await tap(bar + ' .share')
      const txt = await copied()
      assert.deepEqual(txt.match(/https?:\/\/\S+/g), urls)
      assert.equal(txt.includes('\\n'), false)
      if (urls.length === 1) assert.equal(txt, urls[0])
      else assert.equal(txt.split('\n').length, 3)
    }
    for (const id of ['#madan', '#ccm', '#fridge']) {
      await tap(id + ' .more')
      const urls = await p.locator(id + ' a').evaluateAll((links) => links.map((a) => a.href))
      const rows = p.locator('dialog .row')
      assert.equal(await rows.count(), urls.length)
      for (let i = 0; i < urls.length; i++) {
        await rows.nth(i).locator('.copy').tap()
        assert.equal(await copied(), urls[i])
      }
      await close()
    }
    await p.evaluate(() => (window.deny = true))
    await tap('#fridge .share')
    assert.equal(await copied(), groups[3][1])
    await p.evaluate(() => (window.block = true))
    await tap('#madan .share')
    assert.match(await p.locator('pre').textContent(), /https:\/\/madan.pages.dev\//)
    await close()
    await p.locator('#openGuide').focus()
    await p.keyboard.press('Enter')
    assert.match(await p.locator('#content').textContent(), /Safari/)
    await p.keyboard.press('Escape')
    await p.locator('dialog[open]').waitFor({ state: 'detached' })
    assert.equal(await p.evaluate(() => document.activeElement.id), 'openGuide')
    await tap('#openGuide')
    await p.mouse.click(5, 5)
    assert.equal(await visible(), false)
    assert.equal(await p.locator('textarea').count(), 0)
    await p.close()
    console.log('  layout, share links, permission fallbacks, dialogs and focus ✓')

    for (const [ua, name] of [
      ['Android Mobile MicroMessenger/8.0', '微信'],
      ['iPhone Mobile QQ/9.0', 'QQ'],
    ]) {
      const view = await page({ userAgent: ua })
      await view.goto(base + '/?ref=test')
      await view.locator('summary').tap()
      for (const [group, web, url] of groups.slice(0, 3)) {
        await view.locator(group + ' > .actions [data-open-browser]').tap()
        await view.locator('dialog[open]').waitFor()
        assert.ok((await view.locator('#content').textContent()).includes(name))
        assert.equal(new URL(view.url()).hash, hash(url))
        assert.equal(await view.locator('.url').textContent(), url)
        await view.locator('.copy').tap()
        assert.equal(await view.evaluate(() => copied.at(-1)), url)
        await view.locator('[data-close]').tap()
        assert.equal(view.url(), base + '/?ref=test')
      }
      await view.goto(base + '/resume' + hash(downloads[2]))
      await view.locator('dialog[open]').waitFor()
      assert.equal(await view.locator('.url').textContent(), downloads[2])
      await view.close()
    }
    const normal = await page()
    const opened = []
    for (const dest of downloads)
      await normal.route(dest, (route) => {
        opened.push(route.request().url())
        return route.fulfill({ body: 'mock download' })
      })
    for (const dest of downloads) {
      await normal.goto(base + '/resume' + hash(dest), { waitUntil: 'commit' }).catch((err) => {
        if (!/interrupted|aborted/i.test(err.message)) throw err
      })
      await normal.waitForURL(dest)
    }
    assert.deepEqual(opened, downloads)
    for (const fragment of ['#dl=%', hash('https://example.invalid/'), hash(downloads[1] + '/other')]) {
      await normal.goto(base + '/other' + fragment)
      await normal.waitForFunction(() => location.hash === '')
      assert.equal(normal.url(), base + '/other')
    }
    await normal.close()
    const plain = await page({ javaScriptEnabled: false })
    await plain.goto(base)
    await plain.locator('summary').tap()
    assert.equal(await plain.locator('a:visible').count(), 7)
    assert.equal(await plain.locator('button:visible').count(), 0)
    await plain.close()
    const legacy = await page({ userAgent: 'Android Mobile MicroMessenger/8.0' })
    await legacy.addInitScript(() => {
      const prototype = Object.getPrototypeOf(document.createElement('dialog'))
      Object.defineProperty(prototype, 'showModal', { value: undefined })
      Object.defineProperty(prototype, 'close', { value: undefined })
    })
    await legacy.goto(base)
    await legacy.locator('#ccm [data-open-browser]').first().tap()
    assert.ok(await legacy.locator('dialog.fallback').isVisible())
    await legacy.keyboard.press('Escape')
    assert.equal(await legacy.locator('dialog').isVisible(), false)
    await legacy.close()
    assert.deepEqual(errors, [])
    console.log('  WeChat / QQ UA, download hand-off, invalid fragments, script-free links ✓')
  } finally {
    await b.close()
  }
}

await serve(async (url) => {
  for (const engine of ['chromium', 'webkit']) await exercise(engine, url)
})
