import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = 10288
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(), 'unread-' + Date.now())}`, '--no-first-run', '--headless=new', '--window-size=1500,950', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 160)))
await page.addInitScript(() => { try { localStorage.setItem('dsh.talk-map.status-rail.open.v1', '1') } catch { /* ignore */ } })
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b = document.querySelector('[class*="tm_sidebarEntry"]'); if (b !== null) b.click() })
await page.waitForTimeout(2500)

const store = () => page.evaluate(() => {
  const raw = localStorage.getItem('dsh.talk-map.lamp-state.v1')
  try { return raw === null ? null : JSON.parse(raw) } catch { return raw }
})
const chip = (sessionId) => page.evaluate((id) => {
  const node = document.querySelector('[data-talkmap-session="' + id + '"] [data-talkmap-chip]')
  return node === null ? null : node.getAttribute('data-talkmap-chip')
}, sessionId)

const target = await page.evaluate(() => {
  const state = window.__harness.state()
  const entry = [...document.querySelectorAll('.react-flow__node')]
    .map(el => ({ id: el.getAttribute('data-id'), r: el.getBoundingClientRect(), chip: el.querySelector('[data-talkmap-chip]')?.getAttribute('data-talkmap-chip') ?? null }))
    .filter(item => state.cards[item.id] !== undefined && item.r.width > 10 && item.chip === null)
    .sort((a, b) => (a.r.y - b.r.y) || (a.r.x - b.r.x))[0]
  return entry === undefined ? null : { sessionId: state.cards[entry.id].sessionId, x: entry.r.x + 40, y: entry.r.y + 12 }
})
if (target === null) { console.log('no target'); process.exit(0) }

const clickItem = async (label) => {
  await page.evaluate((text) => {
    const item = [...document.querySelectorAll('[role="menuitem"]')].find(node => (node.textContent ?? '').includes(text))
    item?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  }, label)
}

await page.mouse.click(target.x, target.y, { button: 'right' })
await page.waitForTimeout(400)
await clickItem('标为未读')
await page.waitForTimeout(700)
const afterMark = { chip: await chip(target.sessionId), store: await store() }

await page.mouse.click(target.x, target.y, { button: 'right' })
await page.waitForTimeout(400)
await clickItem('标为未读')
await page.waitForTimeout(700)
const afterSecond = { chip: await chip(target.sessionId), store: await store() }

console.log(JSON.stringify({ sessionId: target.sessionId, afterMark, afterSecond, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
