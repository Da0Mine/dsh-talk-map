import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = Number(process.env.CDP_PORT ?? 10450)
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const profile = path.join(os.tmpdir(), 'dnd-' + process.pid)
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

const result = await page.evaluate(async () => {
  const tick = (ms = 60) => new Promise(resolve => setTimeout(resolve, ms))
  const cards = [...document.querySelectorAll('[data-talkmap-queue-root] [data-talkmap-queue]')]
  if (cards.length < 2) return { error: 'need two cards', count: cards.length }
  const order = () => [...document.querySelectorAll('[data-talkmap-queue-root] [data-talkmap-queue]')]
    .map(el => el.getAttribute('data-talkmap-queue'))
  const before = order()
  const from = cards[0]
  const to = cards[1]
  const fromId = from.getAttribute('data-talkmap-queue')
  const dt = new DataTransfer()
  from.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }))
  await tick()
  const payload = { custom: dt.getData('application/x-dsh-session'), plain: dt.getData('text/plain'), effect: dt.effectAllowed }
  const rect = to.getBoundingClientRect()
  const y = rect.top + rect.height * 0.75
  to.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }))
  await tick()
  to.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }))
  await tick()
  const afterDrop = order()
  from.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }))
  await tick(200)
  const stored = localStorage.getItem('dsh.talk-map.order.v1')
  return { before, afterDrop, after: order(), fromId, payload, stored }
})

await page.waitForTimeout(400)
const settled = await page.evaluate(() => [...document.querySelectorAll('[data-talkmap-queue-root] [data-talkmap-queue]')]
  .map(el => el.getAttribute('data-talkmap-queue')))
console.log(JSON.stringify({ result, settled, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
