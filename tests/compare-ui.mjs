import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { baseline, launch, mobile, serve } from './shared.mjs'

// WebKit's parallel tile painting on Linux can round a gradient differently even on two
// copies of the same page. Keep the screenshot comparison exact, with no color threshold.
if (process.platform === 'linux') {
  process.env.WEBKIT_SKIA_ENABLE_CPU_RENDERING = '1'
  process.env.WEBKIT_SKIA_CPU_PAINTING_THREADS = '0'
}

// Compare the same engine, fonts and viewport in one run. No saved desktop-specific goldens.
const cases = [
  [320, 568], [360, 720], [375, 812], [390, 844], [430, 932],
  [768, 1024], [844, 390], [1366, 900], [320, 568, 145], [320, 568, 200],
]

async function capture(browser, base, version, [width, height, size = 100]) {
  const p = await browser.newPage({
    ...mobile, viewport: { width, height }, reducedMotion: 'reduce',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/*', (r) => {
    if (r.request().url() === base + '/' + version) return r.continue()
    errors.push(r.request().url())
    return r.abort()
  })
  try {
    await p.goto(base + '/' + version)
    if (size !== 100) await p.evaluate((s) => { document.documentElement.style.fontSize = s + '%' }, size)
    const frames = {}
    for (const state of ['online', 'android', 'wechat', 'links', 'reopen', 'guide']) {
      const geometry = await p.evaluate(async (state) => {
        const click = (selector) => document.querySelector(selector).click()
        if (state === 'android' || state === 'wechat') {
          for (const el of document.querySelectorAll('label[for$="' + state + '"]')) el.click()
          if (state === 'wechat') click('summary')
        }
        if (state === 'links') click('#ccm .more')
        if (state === 'reopen' || state === 'guide') {
          document.querySelector('dialog').scrollTop = 9999
          click('.close')
          click(state === 'guide' ? '#openGuide' : '#fridge .more')
        }
        await document.fonts.ready
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const elements = document.querySelectorAll('main,article,h1,h2,p,a,button,label,summary,.lens,dialog,.row,.url')
        return {
          scroll: [scrollX, scrollY, document.querySelector('dialog').scrollTop],
          selected: [...document.querySelectorAll(':checked')].map((el) => el.id),
          boxes: [...elements].map((el) => {
            const { x, y, width, height } = el.getBoundingClientRect()
            return [el.tagName, el.id, el.className, el.getAttribute('aria-label'),
              el.getAttribute('href'), el === document.activeElement, x, y, width, height]
          }),
        }
      }, state)
      const image = await p.screenshot({ fullPage: !['links', 'reopen', 'guide'].includes(state) })
      frames[state] = { ...geometry, pixels: createHash('sha256').update(image).digest('hex') }
    }
    assert.deepEqual(errors, [])
    return frames
  } finally {
    await p.close()
  }
}

await serve(async (base) => {
  for (const engine of (process.env.TEST_ENGINE ? [process.env.TEST_ENGINE] : ['chromium', 'webkit'])) {
    const browser = await launch(engine)
    try {
      let count = 0
      for (const viewport of cases) {
        const before = await capture(browser, base, 'before', viewport)
        const after = await capture(browser, base, 'after', viewport)
        for (const state of Object.keys(before)) {
          const id = [engine, ...viewport, state].join(' ')
          assert.equal(after[state].pixels, before[state].pixels, id + ' screenshot')
          assert.deepEqual(after[state], before[state], id + ' controls and geometry')
          count++
        }
      }
      console.log(engine, browser.version(), count, 'matching screenshots and layouts')
    } finally {
      await browser.close()
    }
  }
// The only intentional visual change is the new usage note.
}, (await baseline()).toString().replace(/  <\/main>/, '    <p id="gesture" style="text-align:center;font-size:.85rem">网页和安卓入口轻点复制并打开，长按只复制</p>\n  </main>'))
