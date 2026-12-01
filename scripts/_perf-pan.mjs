import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = Number(process.env.CDP_PORT ?? 10390)
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(), 'pan-' + Date.now())}`, '--no-first-run', '--headless=new', '--window-size=1600,1000', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 160)))
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => {
  window.__long = []
  const obs = new PerformanceObserver(list => { for (const e of list.getEntries()) window.__long.push(Math.round(e.duration)) })
  obs.observe({ entryTypes: ['longtask'] })
  window.__obs = obs
  window.__frames = 0
  const tick = () => { window.__frames += 1; window.__raf = requestAnimationFrame(tick) }
  window.__raf = requestAnimationFrame(tick)
  window.__harness?.open?.()
})
await page.waitForTimeout(800)

// 在画布上做一次连续拖拽平移（30 步）
const box = await page.evaluate(() => {
  const pane = document.querySelector('.react-flow__pane')
  if (pane === null) return null
  const r = pane.getBoundingClientRect()
  return { x: r.x + r.width * 0.6, y: r.y + r.height * 0.5 }
})
let pan = null
if (box !== null) {
  await page.evaluate(() => { window.__long.length = 0; window.__frames = 0 })
  await page.mouse.move(box.x, box.y)
  await page.mouse.down()
  for (let i = 1; i <= 30; i += 1) {
    await page.mouse.move(box.x - i * 6, box.y - i * 3)
    await page.waitForTimeout(16)
  }
  await page.mouse.up()
  pan = await page.evaluate(() => {
    cancelAnimationFrame(window.__raf)
    window.__obs?.disconnect()
    const long = window.__long ?? []
    return { longTasks: long.length, longTotal: long.reduce((a, b) => a + b, 0), worst: long.slice().sort((a, b) => b - a).slice(0, 5), frames: window.__frames, nodes: document.querySelectorAll('.react-flow__node').length }
  })
}
console.log(JSON.stringify({ pan, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
