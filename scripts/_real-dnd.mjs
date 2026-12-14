import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = Number(process.env.CDP_PORT ?? 10470)
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const profile = path.join(os.tmpdir(), 'realdnd-' + process.pid)
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${profile}`, '--no-first-run', '--headless=new', '--window-size=1500,950', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 200)))
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?queue=1&run=${Date.now()}`)
await page.waitForTimeout(2500)

const cards = await page.evaluate(() => [...document.querySelectorAll('[data-talkmap-queue-root] [data-talkmap-queue]')].map(el => {
  const r = el.getBoundingClientRect()
  return { id: el.getAttribute('data-talkmap-queue'), x: r.x + r.width / 2, y: r.y + r.height / 2 }
}))
await page.evaluate(() => {
  window.__drag = []
  for (const type of ['dragstart', 'dragover', 'drop', 'dragend', 'mousedown', 'mousemove']) {
    document.addEventListener(type, (event) => {
      const target = event.target
      const id = target instanceof Element ? (target.closest('[data-talkmap-queue]')?.getAttribute('data-talkmap-queue') ?? target.tagName) : 'doc'
      window.__drag.push(type + ':' + id)
    }, true)
  }
})
const out = { before: cards.map(c => c.id) }
if (cards.length >= 2) {
  await page.mouse.move(cards[0].x, cards[0].y)
  await page.mouse.down()
  await page.mouse.move(cards[0].x, cards[0].y + 6, { steps: 3 })
  await page.mouse.move(cards[1].x, cards[1].y + 10, { steps: 12 })
  await page.waitForTimeout(150)
  out.midTransforms = await page.evaluate(() => [...document.querySelectorAll('[data-talkmap-queue-root] [data-talkmap-queue]')]
    .map(el => ({ id: el.getAttribute('data-talkmap-queue'), t: el.style.transform, z: el.style.zIndex, shadow: el.style.boxShadow.slice(0, 24) })))
  await page.mouse.move(cards[1].x, cards[1].y + 16, { steps: 4 })
  await page.mouse.up()
  await page.waitForTimeout(500)
  out.after = await page.evaluate(() => [...document.querySelectorAll('[data-talkmap-queue-root] [data-talkmap-queue]')].map(el => el.getAttribute('data-talkmap-queue')))
  out.stored = await page.evaluate(() => localStorage.getItem('dsh.talk-map.order.v1'))
  out.events = await page.evaluate(() => window.__drag.slice(0, 40))
  out.startAt = await page.evaluate(() => globalThis.__dnd2 ?? null)
}
console.log(JSON.stringify({ out, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
