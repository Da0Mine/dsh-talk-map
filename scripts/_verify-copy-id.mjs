import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = Number(process.env.CDP_PORT ?? 10420)
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(), 'copy-' + Date.now())}`, '--no-first-run', '--headless=new', '--window-size=1500,950', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 200)))
await page.addInitScript(() => {
  window.__copied = null
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: (v) => { window.__copied = String(v); return Promise.resolve() } },
  })
})
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?queue=1&run=${Date.now()}`)
await page.waitForTimeout(1800)

const result = {}

// ① 地图画布卡片右键
await page.evaluate(() => window.__harness?.open?.())
await page.waitForTimeout(1200)
const card = await page.evaluate(() => {
  const el = document.querySelector('.react-flow__node [data-talkmap-session]')
  if (el === null) return null
  const r = el.getBoundingClientRect()
  return { session: el.getAttribute('data-talkmap-session'), x: r.x + r.width / 2, y: r.y + 20 }
})
if (card !== null) {
  await page.mouse.click(card.x, card.y, { button: 'right' })
  await page.waitForTimeout(350)
  const menuText = await page.evaluate(() => document.body.innerText.includes('复制会话 ID'))
  const clicked = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('[role="menuitem"]')]
    const hit = rows.find(n => (n.textContent ?? '').includes('复制会话 ID'))
    if (hit === undefined) return false
    hit.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    return true
  })
  await page.waitForTimeout(350)
  result.map = {
    cardSession: card.session,
    menuHasItem: menuText,
    clicked,
    copied: await page.evaluate(() => window.__copied),
  }
} else {
  result.map = { error: 'no card node found' }
}

// ② 关掉地图，回到侧栏（?queue=1 强制 wide，外侧栏队列可见）
await page.evaluate(() => window.__harness?.close?.())
await page.waitForTimeout(600)
await page.evaluate(() => { window.__copied = null })
const row = await page.evaluate(() => {
  const el = document.querySelector('[data-talkmap-queue-root] .tm_card')
  if (el === null) return null
  const r = el.getBoundingClientRect()
  return { x: r.x + r.width / 2, y: r.y + 18 }
})
if (row !== null) {
  await page.mouse.click(row.x, row.y, { button: 'right' })
  await page.waitForTimeout(350)
  const menuText = await page.evaluate(() => document.body.innerText.includes('复制会话 ID'))
  const clicked = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('[role="menuitem"]')]
    const hit = rows.find(n => (n.textContent ?? '').includes('复制会话 ID'))
    if (hit === undefined) return false
    hit.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    return true
  })
  await page.waitForTimeout(350)
  result.sidebar = {
    menuHasItem: menuText,
    clicked,
    copied: await page.evaluate(() => window.__copied),
    flash: await page.evaluate(() => document.body.innerText.includes('已复制会话 ID')),
  }
} else {
  result.sidebar = { error: 'no sidebar card found' }
}

console.log(JSON.stringify({ result, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
