import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = Number(process.env.CDP_PORT ?? 10370)
const COUNT = Number(process.env.CARD_COUNT ?? 106)
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(), 'perf-' + Date.now())}`, '--no-first-run', '--headless=new', '--window-size=1600,1000', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 160)))
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)

// 用 mock API 灌入大量卡片（真实用户板子上就有 100+）
const seeded = await page.evaluate(async (count) => {
  const cards = {}
  const cols = 10
  for (let i = 0; i < count; i += 1) {
    cards['perf-' + i] = {
      boardId: 'inbox',
      sessionId: 'perf-session-' + i,
      x: (i % cols) * 300,
      y: Math.floor(i / cols) * 180,
      createdAt: Date.now(),
    }
  }
  const res = await fetch('/talk-map/cards/upsert', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cards }),
  })
  return { ok: res.ok, ids: Object.keys(cards).length }
}, COUNT)
await page.waitForTimeout(600)

// 记长任务 + 打点
const measured = await page.evaluate(async () => {
  const long = []
  const observer = new PerformanceObserver(list => {
    for (const entry of list.getEntries()) long.push(Math.round(entry.duration))
  })
  observer.observe({ entryTypes: ['longtask'] })
  const t = performance.now()
  const button = [...document.querySelectorAll('button')].find(n => (n.getAttribute('aria-label') ?? '') === '对话地图' || (n.textContent ?? '').trim() === '对话地图')
  if (button === undefined) return { error: 'no button', labels: [...document.querySelectorAll('button')].map(n => (n.getAttribute('aria-label') ?? n.textContent ?? '').trim()).slice(0, 8) }
  button.click()
  // 等到所有节点出现
  const deadline = performance.now() + 12000
  let firstNode = null
  let allNodes = null
  const target = Number(new URLSearchParams(location.search).get('n') ?? 0)
  while (performance.now() < deadline) {
    const nodes = document.querySelectorAll('.react-flow__node').length
    if (firstNode === null && nodes > 0) firstNode = Math.round(performance.now() - t)
    if (firstNode !== null && document.querySelectorAll('.react-flow__node').length >= 100) { allNodes = Math.round(performance.now() - t); break }
    await new Promise(r => requestAnimationFrame(r))
  }
  await new Promise(r => setTimeout(r, 2500))
  observer.disconnect()
  return {
    firstNode,
    hundredNodes: allNodes,
    nodes: document.querySelectorAll('.react-flow__node').length,
    longTasks: long.length,
    longTotal: long.reduce((a, b) => a + b, 0),
    worst: long.slice().sort((a, b) => b - a).slice(0, 6),
    target,
  }
})
const dbg = await page.evaluate(() => ({
  cardsInState: Object.keys(window.__harness.state().cards ?? {}).length,
  nodes: document.querySelectorAll('.react-flow__node').length,
  open: document.querySelector('[class*="tm_mapPanel"]') !== null || document.querySelector('.react-flow') !== null,
}))
console.log(JSON.stringify({ seeded, measured, dbg, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
