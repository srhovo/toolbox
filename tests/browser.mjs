import assert from 'node:assert/strict'
import { launch, mobile, serve } from './shared.mjs'
import { checkStreaming } from './streaming.mjs'

const online = [
  'https://www.axureshow.com/project/pwVGoyaE/',
  'https://madan.pages.dev/',
  'https://srhovo.github.io/madan/',
]
const android = [
  'https://www.pgyer.com/madanqi-android',
  'https://gh-proxy.com/https://github.com/srhovo/madan/releases/download/v8.4.58/madan-8.4.58.apk',
]
const mini = '#小程序://AxureShow/Lo2mfjqURgyDpWF'
const routes = { online, android, wechat: [online[0]] }
const groups = [
  ['#ccm', 'https://xiaxueccm.pages.dev/', 'https://srhovo.github.io/ccm/', 'https://www.axureshow.com/project/87tqoLph/',
    'https://www.pgyer.com/xueccm', 'https://xiaxueccm.pages.dev/ccm-2.0.1.apk'],
  ['#ccm details', 'https://xiaxueorca.pages.dev/', 'https://www.pgyer.com/xueorca'],
  ['#fridge', 'https://srhovo.github.io/FridgeChef/', 'https://xiaxuefridge.pages.dev/', 'https://www.axureshow.com/project/W2dy17fD/',
    'https://www.pgyer.com/bingxiangguanjia', 'https://xiaxuefridge.pages.dev/fridge-1.0.1.apk'],
]
const minis = {
  '#madan': mini,
  '#ccm': '#小程序://AxureShow/tAUAuDGoVk7yflH',
  '#fridge': '#小程序://AxureShow/lv7UwBYhuF7kuNq',
}
const guarded = [...groups[0].slice(-2), ...groups[2].slice(-2)]
const downloads = [...android, ...guarded, groups[1][2]]
const hash = (url) => '#dl=' + encodeURIComponent(url)
const sizes = [
  [320, 568],
  [360, 720],
  [375, 812],
  [390, 844],
  [430, 932],
  [768, 1024],
  [844, 390],
  [1366, 900],
]

async function checkRoute(p, name) {
  assert.equal(await p.locator('#' + name).isChecked(), true)
  assert.deepEqual(
    await p.locator('#madan a:visible').evaluateAll((links) => links.map((a) => a.href)),
    routes[name],
  )
  assert.equal(await p.locator('#madan [data-mini]').isVisible(), name === 'wechat')
  assert.equal(await p.locator('#madan .routes p span:visible').count(), 1)
}

async function checkLayout(p) {
  const issues = await p.evaluate(() => {
    const problems = []
    if (document.documentElement.scrollWidth > innerWidth) problems.push('horizontal scroll')
    for (const el of document.querySelectorAll('a,button,summary,label')) {
      const box = el.getBoundingClientRect()
      if (!box.width) continue
      if (box.height < 44 || box.width < 44 || box.right > innerWidth + 1 || box.left < 0 ||
          el.scrollWidth > el.clientWidth + 1)
        problems.push([el.textContent.trim(), box.width, box.height, el.scrollWidth])
    }
    return problems
  })
  assert.deepEqual(issues, [], 'touch and overflow at ' + p.viewportSize().width)
}

// Verify the labels themselves. A long title can wrap without overflowing the page.
async function checkHeaders(p) {
  const issues = await p.evaluate(async () => {
    await document.fonts.ready
    const failures = []
    if (![...document.fonts].some((f) => f.family.includes('Snow Toolbox') && f.status === 'loaded'))
      failures.push('missing title font')
    for (const el of document.querySelectorAll('main h1, main h2')) {
      if (el.offsetHeight > parseFloat(getComputedStyle(el).lineHeight) + 1)
        failures.push(el.textContent)
    }
    const center = (el) => {
      const box = el.getBoundingClientRect()
      return box.top + box.height / 2
    }
    if (Math.abs(center(document.querySelector('h1')) - center(document.querySelector('#openGuide'))) > 2)
      failures.push('guide wrapped')
    for (const el of document.querySelectorAll('.head')) {
      if (Math.abs(center(el.querySelector('.share')) - center(el.querySelector('.more'))) > 1)
        failures.push('copy and more misaligned')
    }
    return failures
  })
  assert.deepEqual(issues, [], 'headers at ' + p.viewportSize().width)
}

async function checkMotion(p) {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await p.emulateMedia({ reducedMotion })
    const result = await p.evaluate(async () => {
      const lens = document.querySelector('.lens')
      const labels = [...document.querySelectorAll('.routes label')]
      const positions = () => labels.map((el) => el.getBoundingClientRect().x)
      const before = positions()
      for (const index of [0, 2, 0, 1]) labels[index].click()
      const running = lens.getAnimations({ subtree: true })
      const quiet = getComputedStyle(lens).transitionDuration === '0s' && running.length === 0
      await Promise.allSettled(running.map((animation) => animation.finished))
      const slider = lens.getBoundingClientRect()
      const selected = document.querySelector('.choice:checked + label').getBoundingClientRect()
      return {
        quiet, before, after: positions(),
        offset: Math.abs(slider.x + slider.width / 2 - selected.x - selected.width / 2),
      }
    })
    assert.deepEqual(result.after, result.before)
    assert.equal(result.quiet, reducedMotion === 'reduce')
    assert.ok(result.offset < 1, 'lens aligned after rapid changes, offset ' + result.offset)
    await checkRoute(p, 'android')
    if (reducedMotion === 'reduce') {
      const durations = await p.evaluate(() => {
        const time = (selector, pseudo) => getComputedStyle(document.querySelector(selector), pseudo).transitionDuration
        return [time('summary', '::after'), time('.lens span', '::before'), time('.lens span', '::after'), time('.share')]
      })
      assert.deepEqual(durations, ['0s', '0s', '0s', '0s'])
    }
  }
  await p.emulateMedia({ reducedMotion: 'no-preference' })
}

// Recycled link rows must follow the current card, including its accessible names.
async function checkReopen(p) {
  const markup = '<b>备用</b> & 链接'
  const url = 'https://example.invalid/?a=1&b=2'
  const result = await p.evaluate(async ({ markup, url }) => {
    const more = document.querySelector('#ccm .more')
    const link = document.querySelector('#ccm a')
    const mini = document.querySelector('#ccm .manual .url')
    const original = [link.href, link.dataset.label, mini.textContent]
    const panel = document.querySelector('#sheet')
    const close = panel.querySelector('.close')
    try {
      more.focus({ preventScroll: true })
      more.click()
      panel.scrollTop = panel.scrollHeight
      close.click()
      link.href = url
      link.dataset.label = markup
      mini.textContent += '-new'
      more.click()
      const rows = panel.querySelectorAll('.row')
      const title = rows[0].querySelector('b')
      const button = rows[0].querySelector('.copy')
      button.click()
      await Promise.resolve()
      const view = [title.textContent, title.childElementCount, button.getAttribute('aria-label'),
        window.copied.at(-1), rows[7].querySelector('.url').textContent, panel.scrollTop]
      close.click()
      return [...view, document.activeElement === more, document.querySelector('#content').childElementCount]
    } finally {
      [link.href, link.dataset.label, mini.textContent] = original
    }
  }, { markup, url })
  assert.deepEqual(result, [markup, 0, '复制' + markup + '链接', url, minis['#ccm'] + '-new', 0, true, 0])
}

async function exercise(engine, base) {
  const b = await launch(engine)
  console.log(engine, b.version())
  const errors = []
  async function page(options = {}) {
    const p = await b.newPage({ ...mobile, ...options })
    p.setDefaultTimeout(20000)
    p.setDefaultNavigationTimeout(25000)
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
    assert.equal(await p.locator('main a').count(), 17)
    assert.equal(await p.locator('details').getAttribute('open'), null)
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height })
      await checkHeaders(p)
      const heights = []
      for (const name of Object.keys(routes)) {
        await tap('label[for=' + name + ']')
        await checkRoute(p, name)
        await checkLayout(p)
        heights.push(await p.locator('#madan').evaluate((el) => el.offsetHeight))
      }
      assert.equal(new Set(heights).size, 1, 'layout shift at ' + width + ': ' + heights)
      await tap('#madan .more')
      assert.ok(await p.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      assert.equal(await p.locator('.row').count(), 6)
      if (width === 320 || height === 390) {
        await tap('.row:last-child .copy')
        assert.equal(await copied(), mini)
      }
      await close()
      if (width === 390)
        assert.ok(
          await p.locator('#fridge').evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
        )
      await tap('#ccm .more')
      assert.equal(await p.locator('.row').count(), 8)
      assert.ok(await p.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      await close()
    }
    await p.setViewportSize(mobile.viewport)
    await checkMotion(p)
    await p.setViewportSize({ width: 320, height: 568 })
    for (const size of ['145%', '200%']) {
      await p.evaluate((font) => { document.documentElement.style.fontSize = font }, size)
      for (const name of Object.keys(routes)) {
        await tap('label[for=' + name + ']')
        await checkLayout(p)
      }
    }
    await p.evaluate(() => { document.documentElement.style.fontSize = '' })
    await p.setViewportSize(mobile.viewport)
    await tap('#madan [data-mini]')
    assert.equal(await copied(), mini)
    assert.match(await p.locator('#toast').textContent(), /微信/)
    await p.locator('#online').focus()
    await p.keyboard.press('ArrowRight')
    await checkRoute(p, 'android')
    assert.match(await p.locator('#madan .android small').last().textContent(), /8[.]4[.]58/)
    for (const name of Object.keys(routes)) {
      await tap('label[for=' + name + ']')
      await tap('#madan .share')
      const text = await copied()
      assert.deepEqual(text.match(/https?:\/\/\S+/g), [...online, ...android])
      assert.equal(text.split('\n').filter((line) => line === mini).length, 1)
      for (const word of ['微信', '离线', '自动检查更新', '添加到主屏幕', '备份', '浏览器'])
        assert.ok(text.includes(word), word)
    }
    await tap('summary')
    for (const [group, ...urls] of groups) {
      const bar = group + (group.endsWith('details') ? ' > .actions' : ' > .routes > .actions')
      assert.deepEqual(await p.locator(bar + ' a').evaluateAll((links) => links.map((a) => a.href)), urls)
      await tap(group + (group.endsWith('details') ? ' > .actions .share' : ' > .head .share'))
      const txt = await copied()
      assert.deepEqual(txt.match(/https?:\/\/\S+/g), urls)
      assert.equal(txt.includes('\\n'), false)
      if (group.endsWith('details')) assert.equal(txt.split('\n').length, 3)
      else {
        assert.ok(txt.includes('自动检查更新') && txt.includes('添加到主屏幕') && txt.includes('无法直接覆盖'))
        assert.deepEqual(txt.split('\n').filter(line=>line.startsWith('#小程序')), [minis[group]])
        for (const route of ['online','android','wechat']) {
          await tap('label[for=' + group.slice(1) + '-' + route + ']')
          const expected = route==='online' ? urls.slice(0,3) : route==='android' ? urls.slice(3) : [urls[2]]
          assert.deepEqual(await p.locator(bar + ' a:visible').evaluateAll(links=>links.map(a=>a.href)), expected)
          await checkRoute(p,'wechat')
          await checkLayout(p)
        }
        await tap(group + ' [data-mini]')
        assert.equal(await copied(), minis[group])
      }
    }
    for (const id of ['#madan', '#ccm', '#fridge']) {
      await tap(id + ' .more')
      assert.equal(await p.locator('dialog').getAttribute('data-palette'), id.slice(1))
      const urls = await p.locator(id + ' a').evaluateAll((links) => links.map((a) => a.href))
      urls.push(minis[id])
      const rows = p.locator('dialog .row')
      assert.equal(await rows.count(), urls.length)
      for (let i = 0; i < urls.length; i++) {
        await rows.nth(i).locator('.copy').tap()
        assert.equal(await copied(), urls[i])
      }
      await close()
    }
    await checkReopen(p)
    await p.evaluate(() => (window.deny = true))
    await tap('#fridge .share')
    assert.deepEqual((await copied()).match(/https?:\/\/\S+/g), groups[2].slice(1))
    await tap('#madan [data-mini]')
    assert.equal(await copied(), mini)
    await p.evaluate(() => (window.block = true))
    for (const id of ['#ccm', '#fridge']) {
      await tap(id + ' [data-mini]')
      assert.equal(await p.locator('pre').textContent(), minis[id])
      await close()
    }
    await tap('#madan [data-mini]')
    assert.equal(await p.locator('pre').textContent(), mini)
    await close()
    await tap('#madan .more')
    await tap('.row:last-child .copy')
    assert.match(await p.locator('.panel output').textContent(), /长按/)
    assert.equal(await p.locator('.row:last-child .url').textContent(), mini)
    await close()
    await tap('#fridge .share')
    assert.equal(await p.locator('dialog').getAttribute('data-palette'), 'fridge')
    assert.deepEqual((await p.locator('pre').textContent()).match(/https?:\/\/\S+/g), groups[2].slice(1))
    await close()
    await tap('#madan .share')
    assert.match(await p.locator('pre').textContent(), /https:\/\/madan.pages.dev\//)
    await close()
    await p.locator('#openGuide').focus()
    await p.keyboard.press('Enter')
    assert.match(await p.locator('#content').textContent(), /Safari.*作为网页 App 打开/)
    assert.equal(await p.locator('dialog').getAttribute('data-palette'), 'madan')
    await p.keyboard.press('Escape')
    await p.locator('dialog[open]').waitFor({ state: 'detached' })
    assert.equal(await p.evaluate(() => document.activeElement.id), 'openGuide')
    await tap('#openGuide')
    await p.mouse.click(5, 5)
    assert.equal(await visible(), false)
    assert.equal(await p.locator('textarea').count(), 0)
    await p.close()
    console.log('  headings, touch, glass, reduced motion, sharing, copy fallback, dialogs and focus ✓')

    for (const [ua, start] of [
      ['Android Mobile Chrome/141', 'android'],
      ['iPhone Mobile Safari', 'online'],
      ['iPhone Mobile MicroMessenger/8.0', 'wechat'],
      ['Android Mobile MQQBrowser/13', 'android'],
      ['Windows MicroMessenger/4', 'wechat'],
    ]) {
      const view = await page({ userAgent: ua })
      await view.goto(base)
      await checkRoute(view, start)
      const links = []
      for (const url of routes[start])
        await view.route(url, (route) => {
          links.push(route.request().url())
          return route.fulfill({ body: 'mock site' })
        })
      for (const url of routes[start]) {
        await view.locator('a[href="' + url + '"]').tap()
        await view.waitForURL(url)
        await view.goto(base)
      }
      assert.deepEqual(links, routes[start])
      await view.close()
    }
    console.log('  platform defaults, keyboard, real link navigation with mocked destinations ✓')
    for (const [ua, name] of [
      ['Android Mobile MicroMessenger/8.0', '微信'],
      ['iPhone Mobile QQ/9.0', 'QQ'],
    ]) {
      const view = await page({ userAgent: ua })
      await view.goto(base + '/?ref=test')
      await checkRoute(view, name === '微信' ? 'wechat' : 'online')
      for (const id of ['ccm','fridge']) {
        assert.ok(await view.locator('#'+id+'-'+(name==='微信'?'wechat':'online')).isChecked())
        await view.locator('label[for='+id+'-android]').tap()
      }
      await view.locator('label[for=android]').tap()
      await view.locator('summary').tap()
      for (const url of downloads) {
        await view.locator('a[href="' + url + '"]').tap()
        await view.locator('dialog[open]').waitFor()
        assert.ok((await view.locator('#content').textContent()).includes(name))
        assert.equal((await view.locator('#content').textContent()).includes('无法直接覆盖'),guarded.includes(url))
        assert.equal(new URL(view.url()).hash, hash(url))
        assert.equal(await view.locator('dialog .url').textContent(), url)
        assert.equal(await view.locator('dialog').getAttribute('data-palette'), android.includes(url) ? 'madan' : groups[2].includes(url) ? 'fridge' : 'ccm')
        await view.locator('.copy').tap()
        assert.equal(await view.evaluate(() => copied.at(-1)), url)
        await view.locator('[data-close]').tap()
        assert.equal(view.url(), base + '/?ref=test')
      }
      await view.goto(base + '/resume' + hash(android[1]))
      await view.locator('dialog[open]').waitFor()
      assert.equal(await view.locator('dialog .url').textContent(), android[1])
      await view.keyboard.press('Escape')
      assert.equal(view.url(), base + '/resume')
      await view.goto(base + '/resume' + hash(downloads[2]))
      await view.locator('dialog[open]').waitFor()
      assert.equal(await view.locator('dialog .url').textContent(), downloads[2])
      await view.close()
    }
    const normal = await page()
    const opened = []
    for (const dest of downloads)
      await normal.route(dest, (route) => {
        opened.push(route.request().url())
        return route.fulfill({ body: 'mock download' })
      })
    await normal.goto(base)
    for (const id of ['ccm','fridge']) await normal.locator('label[for='+id+'-android]').tap()
    for (const url of guarded) {
      await normal.locator('a[href="'+url+'"]').tap()
      assert.match(await normal.locator('#content').textContent(), /无法直接覆盖/)
      await normal.locator('[data-close]').tap()
      assert.deepEqual(opened,[])
    }
    for (const dest of downloads) {
      await normal.goto(base + '/resume' + hash(dest), { waitUntil: 'commit' }).catch((err) => {
        if (!/interrupted|aborted/i.test(err.message)) throw err
      })
      if (guarded.includes(dest)) await normal.locator('[data-proceed]').tap()
      await normal.waitForURL(dest)
    }
    assert.deepEqual(opened, downloads)
    for (const fragment of ['#dl=%', hash('https://example.invalid/'), hash(downloads[1] + '/other'), hash(online[0]), hash(mini)]) {
      await normal.goto(base + '/other' + fragment)
      await normal.waitForFunction(() => location.hash === '')
      assert.equal(normal.url(), base + '/other')
    }
    await normal.close()
    const plain = await page({ javaScriptEnabled: false })
    await plain.goto(base)
    await plain.locator('summary').tap()
    for (const name of Object.keys(routes)) {
      await plain.locator('label[for=' + name + ']').tap()
      assert.deepEqual(
        await plain.locator('#madan a:visible').evaluateAll((links) => links.map((a) => a.href)),
        routes[name],
      )
      assert.equal(await plain.locator('#miniText').isVisible(), name === 'wechat')
    }
    assert.equal(await plain.locator('#miniText').textContent(), mini)
    assert.equal(await plain.locator('article:not(#madan) a:visible').count(), 8)
    for (const id of ['ccm', 'fridge']) {
      await plain.locator('label[for='+id+'-wechat]').tap()
      const fallback = plain.locator('#'+id+' .manual .url')
      assert.ok(await fallback.isVisible())
      assert.equal(await fallback.textContent(), minis['#'+id])
    }
    assert.equal(await plain.locator('button:visible').count(), 0)
    await plain.close()
    const legacy = await page({ userAgent: 'Android Mobile MicroMessenger/8.0' })
    await legacy.addInitScript(() => {
      const prototype = Object.getPrototypeOf(document.createElement('dialog'))
      Object.defineProperty(prototype, 'showModal', { value: undefined })
      Object.defineProperty(prototype, 'close', { value: undefined })
    })
    await legacy.goto(base)
    await legacy.locator('label[for=ccm-android]').tap()
    await legacy.locator('#ccm [data-open-browser]').first().tap()
    assert.ok(await legacy.locator('dialog.fallback').isVisible())
    await legacy.keyboard.press('Escape')
    assert.equal(await legacy.locator('dialog').isVisible(), false)
    await legacy.close()
    assert.deepEqual(errors, [])
    console.log('  WeChat / QQ UA, download hand-off, invalid fragments, script-free links ✓')
    await checkStreaming(b)
  } finally {
    await b.close()
  }
}

await serve(async (url) => {
  for (const engine of (process.env.TEST_ENGINE ? [process.env.TEST_ENGINE] : ['chromium', 'webkit'])) await exercise(engine, url)
})
