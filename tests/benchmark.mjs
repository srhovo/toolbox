import { execFileSync } from 'node:child_process'
import { gzipSync } from 'node:zlib'
import { mobile, serve, current, launch } from './shared.mjs'

const previous = execFileSync('git', ['show', 'da6dcae04425516b80f061c1facbcfd261268b06:index.html'])
const samples = 15
const median = (values) => +values.sort((a, b) => a - b)[Math.floor(values.length / 2)].toFixed(3)
const summarize = (rows) =>
  Object.fromEntries(Object.keys(rows[0]).map((key) => [key, median(rows.map((row) => row[key]))]))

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
    const { metrics } = await cdp.send('Performance.getMetrics')
    const m = Object.fromEntries(metrics.map((e) => [e.name, e.value]))
    return {
      ...layout,
      listeners: m.JSEventListeners,
      styleLayoutMs: 1000 * (m.LayoutDuration + m.RecalcStyleDuration),
      scriptMs: 1000 * m.ScriptDuration,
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
