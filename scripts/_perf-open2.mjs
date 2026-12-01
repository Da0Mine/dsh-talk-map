import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = Number(process.env.CDP_PORT ?? 10380)
const COUNT = Number(process.env.CARD_COUNT ?? 106)
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(), 'perf2-' + Date.now())}`, '--no-first-run', '--headless=new', '--window-size=1600,1000', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 200)))
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)

const seeded = await page.evaluate(async (count) => {
  const cards = {}
  for (let i = 0; i < count; i += 1) {
    cards['perf-' + i] = { boardId: 'inbox', sessionId: 'perf-session-' + i, x: (i % 10) * 300, y: Math.floor(i / 10) * 180, createdAt: Date.now() }
  }
  const res = await fetch('/talk-map/cards/upsert', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cards }) })
  return { ok: res.ok, ids: Object.keys(cards).length }
}, COUNT)
await page.waitForTimeout(800)

// 安装长任务观察器（页面侧），再点开地图，然后从 Node 侧等待
await page.evaluate(() => {
  window.__long = []
  window.__obs = new PerformanceObserver(list => { for (const e of list.getEntries()) window.__long.push(Math.round(e.duration)) })
  window.__obs.observe({ entryTypes: ['longtask'] })
  window.__openAt = performance.now()
  // The harness exposes the same toggle the plugin uses; the visible button needs the footer slot
  // which is not mounted in this page variant.
  window.__harness?.open?.()
})
await page.waitForTimeout(400)
const early = await page.evaluate(() => ({ nodes: document.querySelectorAll('.react-flow__node').length, ms: Math.round(performance.now() - window.__openAt) }))
await page.waitForTimeout(2600)
const settled = await page.evaluate(() => {
  window.__obs?.disconnect()
  const long = window.__long ?? []
  return {
    nodes: document.querySelectorAll('.react-flow__node').length,
    longTasks: long.length,
    longTotal: long.reduce((a, b) => a + b, 0),
    worst: long.slice().sort((a, b) => b - a).slice(0, 8),
  }
})
console.log(JSON.stringify({ seeded, early, settled, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
