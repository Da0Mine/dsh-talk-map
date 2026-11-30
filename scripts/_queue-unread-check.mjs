import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = 10303
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(), 'qd-' + Date.now())}`, '--no-first-run', '--headless=new', '--window-size=1600,1000', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 200)))
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?queue=1&run=${Date.now()}`)
await page.waitForTimeout(2500)

const snapshot = () => page.evaluate(() => {
  const root = document.querySelector('[data-talkmap-queue-root]')
  if (root === null) return null
  const cards = [...root.querySelectorAll('.tm_card')]
  return {
    total: cards.length,
    done: cards.filter(n => n.className.includes('tm_cardLampDone')).length,
    list: cards.map(n => ({
      lamp: ['Waiting', 'Running', 'Error', 'Done'].find(k => n.className.includes('tm_cardLamp' + k)) ?? 'none',
      text: (n.textContent ?? '').slice(0, 20),
    })),
  }
})

const all = await page.evaluate(() => {
  const root = document.querySelector('[data-talkmap-queue-root]')
  if (root === null) return null
  return [...root.querySelectorAll('.tm_card')].map(n => ({
    lamp: ['Waiting', 'Running', 'Error', 'Done'].find(k => n.className.includes('tm_cardLamp' + k)) ?? 'none',
    text: (n.textContent ?? '').slice(0, 24),
    inRecent: n.closest('[class*="Recent"]') !== null,
  }))
})
console.log('ALL', JSON.stringify(all, null, 1))
const before = await snapshot()
// 选一张没有灯的卡（标为未读后应变成待查看）
const point = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')]
  const target = cards.find(n => !['Waiting', 'Running', 'Error', 'Done'].some(k => n.className.includes('tm_cardLamp' + k)))
  if (target === undefined) return null
  const r = target.getBoundingClientRect()
  return { x: r.x + r.width / 2, y: r.y + 16, text: (target.textContent ?? '').slice(0, 20) }
})
if (point === null) { console.log('没有无灯卡', JSON.stringify(before)); process.exit(0) }
await page.mouse.click(point.x, point.y, { button: 'right' })
await page.waitForTimeout(400)
const menu = await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"]')].map(n => n.textContent.trim()))
const clicked = await page.evaluate(() => {
  const item = [...document.querySelectorAll('[role="menuitem"]')].find(n => (n.textContent ?? '').includes('标为未读'))
  if (item === undefined) return false
  item.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  return true
})
await page.waitForTimeout(900)
const after = await snapshot()
const store = await page.evaluate(() => {
  const raw = localStorage.getItem('dsh.talk-map.lamp-state.v1')
  try { return raw === null ? null : Object.keys(JSON.parse(raw).finished ?? {}) } catch { return raw }
})
console.log(JSON.stringify({ before, point, menu, clicked, after, store, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
