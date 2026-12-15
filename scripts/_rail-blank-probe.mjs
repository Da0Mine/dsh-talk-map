import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = Number(process.env.CDP_PORT ?? 10490)
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const profile = path.join(os.tmpdir(), 'rail-' + process.pid)
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${profile}`, '--no-first-run', '--headless=new', '--window-size=1500,950', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 200)))
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1200)

await page.evaluate(() => {
  window.__railSamples = []
  window.__railTimer = setInterval(() => {
    const cards = [...document.querySelectorAll('[class*="statusRailCard"]')]
    const texts = cards.map(el => (el.textContent ?? '').trim().length)
    window.__railSamples.push({ n: cards.length, minText: texts.length === 0 ? -1 : Math.min(...texts), h: cards[0] === undefined ? 0 : Math.round(cards[0].getBoundingClientRect().height) })
  }, 80)
  window.__harness?.open?.()
})
await page.waitForTimeout(3500)

// pan the canvas
const pane = await page.evaluate(() => { const el = document.querySelector('.react-flow__pane'); if (el === null) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width * 0.6, y: r.y + r.height * 0.5 } })
if (pane !== null) {
  await page.mouse.move(pane.x, pane.y)
  await page.mouse.down()
  for (let i = 1; i <= 15; i += 1) { await page.mouse.move(pane.x - i * 8, pane.y - i * 4); await page.waitForTimeout(16) }
  await page.mouse.up()
}
await page.waitForTimeout(600)

const samples = await page.evaluate(() => { clearInterval(window.__railTimer); return window.__railSamples })
const summary = {
  n: samples.length,
  cardCounts: [...new Set(samples.map(s => s.n))],
  blankFrames: samples.filter(s => s.n > 0 && s.minText < 3).length,
  zeroTextFrames: samples.filter(s => s.minText === 0).length,
  heights: [...new Set(samples.map(s => s.h))].slice(0, 6),
  firstTen: samples.slice(0, 12),
  duringPan: samples.slice(44, 70),
}
console.log(JSON.stringify({ summary, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
