import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = 10299
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(), 'queue-' + Date.now())}`, '--no-first-run', '--headless=new', '--window-size=1600,1000', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 200)))
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?queue=1&run=${Date.now()}`)
await page.waitForTimeout(2000)

const info = await page.evaluate(() => ({
  queue: document.querySelectorAll('[class*="sidebarQueue"]').length,
  head: document.querySelector('[class*="sidebarQueueHead"]')?.textContent ?? null,
  cards: [...document.querySelectorAll('[class*="sidebarQueueCard"]')].slice(0, 6).map(n => (n.textContent ?? '').slice(0, 24)),
  footer: document.querySelectorAll('[class*="tm_sidebarEntry"],[data-harness-footer] *').length,
  footerHtml: (document.querySelector('[data-harness-footer]')?.innerHTML ?? '').slice(0, 400),
  wrap: document.querySelectorAll('[class*="toggleWrap"]').length,
  toggleButtons: [...document.querySelectorAll('[data-harness-footer] button')].map(n => (n.textContent ?? '').trim().slice(0, 12)),
  footerRect: (() => { const el = document.querySelector('[data-harness-footer]'); if (el === null) return null; const r = el.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width) } })(),
}))
console.log(JSON.stringify({ info, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
