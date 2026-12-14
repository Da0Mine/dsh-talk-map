import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = Number(process.env.CDP_PORT ?? 10440)
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const profile = path.join(os.tmpdir(), 'dragcheck-' + process.pid)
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

const result = await page.evaluate(() => {
  const card = document.querySelector('[data-talkmap-queue-root] [data-talkmap-queue]')
  if (card === null) return { error: 'no queue card' }
  const sessionId = card.getAttribute('data-talkmap-queue')
  const title = card.querySelector('[data-drag-out]')
  if (title === null) return { error: 'title is not a drag source', sessionId }
  const dt = new DataTransfer()
  title.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }))
  return {
    sessionId,
    draggable: title.getAttribute('draggable'),
    custom: dt.getData('application/x-dsh-session'),
    plain: dt.getData('text/plain'),
    effect: dt.effectAllowed,
    tooltip: title.getAttribute('title'),
  }
})

console.log(JSON.stringify({ result, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
