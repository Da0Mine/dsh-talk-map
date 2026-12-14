import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = Number(process.env.CDP_PORT ?? 10460)
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const profile = path.join(os.tmpdir(), 'dnd2-' + process.pid)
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

const trace = await page.evaluate(async () => {
  const tick = (ms = 80) => new Promise(r => setTimeout(r, ms))
  const cards = () => [...document.querySelectorAll('[data-talkmap-queue-root] [data-talkmap-queue]')]
  const list = cards()
  if (list.length < 2) return { error: 'need 2 cards', n: list.length }
  const id = el => el.getAttribute('data-talkmap-queue')
  const transforms = () => cards().map(el => ({ id: id(el), t: el.style.transform }))
  const from = list[0]
  const to = list[1]
  const dt = new DataTransfer()
  from.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }))
  await tick()
  const afterStart = { transforms: transforms(), dragAttr: from.getAttribute('draggable'), dtTypes: [...dt.types] }
  const r = to.getBoundingClientRect()
  const y = r.top + r.height * 0.9
  const overEvent = new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y })
  to.dispatchEvent(overEvent)
  await tick()
  const afterOver = { transforms: transforms(), defaultPrevented: overEvent.defaultPrevented, dropEffect: dt.dropEffect }
  to.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }))
  await tick(200)
  return { fromId: id(from), toId: id(to), afterStart, afterOver, stored: localStorage.getItem('dsh.talk-map.order.v1'), order: cards().map(id) }
})

console.log(JSON.stringify({ trace, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
