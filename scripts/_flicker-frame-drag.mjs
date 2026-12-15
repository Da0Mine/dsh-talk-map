import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = Number(process.env.CDP_PORT ?? 10480)
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const profile = path.join(os.tmpdir(), 'flick-' + process.pid)
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${profile}`, '--no-first-run', '--headless=new', '--window-size=1500,950', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 200)))
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => window.__harness?.open?.())
await page.waitForTimeout(1500)

// 找一个工作区框的标题（拖动把手）
const handle = await page.evaluate(() => {
  const frame = document.querySelector('.react-flow__node[data-id^="frame-"]')
  if (frame === null) return null
  const label = frame.querySelector('[class*="wsFrameLabel"], [class*="frameLabel"], [class*="wsFrameHead"]')
  const target = label ?? frame
  const r = target.getBoundingClientRect()
  return { id: frame.getAttribute('data-id'), x: r.x + Math.min(40, r.width / 2), y: r.y + Math.min(14, r.height / 2), w: r.width }
})
const out = { handle }
if (handle !== null) {
  await page.evaluate(() => {
    window.__counts = []
    window.__timer = setInterval(() => {
      window.__counts.push(document.querySelectorAll('.react-flow__node').length)
    }, 16)
  })
  await page.mouse.move(handle.x, handle.y)
  await page.mouse.down()
  for (let i = 1; i <= 20; i += 1) {
    await page.mouse.move(handle.x + i * 8, handle.y + i * 3)
    await page.waitForTimeout(16)
  }
  await page.mouse.up()
  await page.waitForTimeout(400)
  out.counts = await page.evaluate(() => {
    clearInterval(window.__timer)
    const c = window.__counts
    return { n: c.length, min: Math.min(...c), max: Math.max(...c), zeroFrames: c.filter(x => x === 0).length, first: c.slice(0, 24) }
  })
}
console.log(JSON.stringify({ out, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
