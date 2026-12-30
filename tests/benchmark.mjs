import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { baseline, mobile, serve, current, launch } from './shared.mjs'

const previous = await baseline()
const samples = 15
const median = (values) => +values.sort((a, b) => a - b)[Math.floor(values.length / 2)].toFixed(3)
const summarize = (rows) =>
  Object.fromEntries(Object.keys(rows[0]).map((key) => [key, median(rows.map((row) => row[key]))]))

async function counters(cdp) {
  const { metrics } = await cdp.send('Performance.getMetrics')
  return Object.fromEntries(metrics.map((e) => [e.name, e.value]))
}

// Include both visible states. Without the reads, a browser could skip rendering
// rows inserted after showModal() and removed again in the same task.
function linkCycles(count) {
  const more = document.querySelector('#ccm .more')
  const sheet = document.querySelector('#sheet')
  const close = sheet.querySelector('.close')
  more.focus({ preventScroll: true })
  void document.body.offsetHeight
  const start = performance.now()
  for (let i = 0; i < count; i++) {
    more.click()
    if (!sheet.offsetHeight || sheet.querySelectorAll('.row').length !== 8)
      throw new Error('Incomplete link panel')
    close.click()
    if (sheet.offsetHeight || document.activeElement !== more) throw new Error('Failed to restore focus')
    void document.body.offsetHeight
  }
  return (performance.now() - start) / count
}

async function measurePanel(p, cdp, reducedMotion) {
  await p.emulateMedia({ reducedMotion })
  const count = 12
  await p.evaluate(linkCycles, 2)
  await cdp.send('HeapProfiler.collectGarbage')
  const start = await counters(cdp)
  const ms = await p.evaluate(linkCycles, count)
  const end = await counters(cdp)
  return {
    ms,
    layouts: (end.LayoutCount - start.LayoutCount) / count,
    styles: (end.RecalcStyleCount - start.RecalcStyleCount) / count,
  }
}

async function measure(browser, url) {
  // A fresh context isolates listener counts and cumulative performance counters.
  const p = await browser.newPage(mobile)
  try {
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Performance.enable')
    await p.goto(url)
    await p.evaluate(() => document.fonts.ready)
    const layout = await p.evaluate(() => ({
      elements: document.querySelectorAll('*').length,
      pageHeight: document.body.scrollHeight,
      firstScreenTools: [...document.querySelectorAll('article[data-tool]')].filter((card) => {
        const box = card.querySelector('.actions').getBoundingClientRect()
        return box.bottom <= innerHeight
      }).length,
      blurLayers: [...document.querySelectorAll('*')].filter(
        (e) => getComputedStyle(e).backdropFilter !== 'none' && e.offsetWidth,
      ).length,
      subrequests: performance.getEntriesByType('resource').filter((e) => e.name.startsWith('http'))
        .length,
    }))
    assert.equal(layout.subrequests, 0)
    const m = await counters(cdp)
    const normal = await measurePanel(p, cdp, 'no-preference')
    const reduced = await measurePanel(p, cdp, 'reduce')
    return {
      ...layout,
      listeners: m.JSEventListeners,
      styleLayoutMs: 1000 * (m.LayoutDuration + m.RecalcStyleDuration),
      scriptMs: 1000 * m.ScriptDuration,
      linkPanelLayouts: normal.layouts,
      linkPanelStyleRecalculations: normal.styles,
      linkPanelMs: normal.ms,
      linkPanelReducedMotionMs: reduced.ms,
    }
  } finally {
    await p.close()
  }
}
await serve(async (base) => {
  const b = await launch('chromium')
  try {
    const data = { before: [], after: [] }
    for (let round = -2; round < samples; round++) {
      const order = round % 2 ? ['before', 'after'] : ['after', 'before']
      for (const key of order) {
        const row = await measure(b, base + '/' + key)
        if (round >= 0) data[key].push(row)
      }
    }
    console.log(
      'Chromium',
      b.version(),
      mobile.viewport,
      'median of',
      samples,
      'fresh visits after 2 warmup pairs',
    )
    for (const [key, bytes] of Object.entries({ before: previous, after: current })) {
      console.log(key, {
        bytes: bytes.length,
        gzip: gzipSync(bytes, { level: 9 }).length,
        ...summarize(data[key]),
      })
    }
  } finally {
    await b.close()
  }
}, previous)
