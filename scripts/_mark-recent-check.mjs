import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = 10315
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(), 'mk-' + Date.now())}`, '--no-first-run', '--headless=new', '--window-size=1600,1000', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 200)))
await page.addInitScript(() => {
  const now = Date.now()
  try {
    localStorage.setItem('dsh.talk-map.lamp-state.v1', JSON.stringify({
      version: 1, finished: {}, errors: {}, interrupted: {},
      history: { s6: now - 60000, s5: now - 50000 },
    }))
    localStorage.setItem('dsh.talk-map.read-finished.v1', JSON.stringify({ s6: now - 30000, s5: now - 20000 }))
  } catch { /* ignore */ }
})
// 模拟 localStorage 写满：验证 persist 失败不会再阻断发布
await page.addInitScript(() => {
  window.__fillQuota = () => {
    try {
      const chunk = 'x'.repeat(256 * 1024)
      for (let i = 0; i < 40; i += 1) localStorage.setItem('quota-fill-' + i, chunk)
    } catch { /* 写满即止 */ }
  }
})
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?queue=1&run=${Date.now()}`)
await page.waitForTimeout(2500)

const openDebug = () => page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find(n => (n.textContent ?? '').trim() === '调试')
  if (btn === undefined) return false
  btn.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  return true
})
const panel = () => page.evaluate(() => document.querySelector('[data-talkmap-debug]')?.textContent ?? null)

await page.evaluate(() => window.__fillQuota?.())
await openDebug()
await page.waitForTimeout(300)
const before = await panel()

// 右键 recent 区的一张无灯卡（recent 行是本插件渲染的 tm_card，取最后一张）
const box = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')]
  const target = [...cards].reverse().find(n => !['Waiting', 'Running', 'Error', 'Done'].some(k => n.className.includes('tm_cardLamp' + k)))
  if (target === undefined) return null
  target.scrollIntoView({ block: 'center' })
  const r = target.getBoundingClientRect()
  return { x: r.x + r.width / 2, y: r.y + 16, text: (target.textContent ?? '').slice(0, 20) }
})
let after = null
let menu = null
if (box !== null) {
  await page.mouse.click(box.x, box.y, { button: 'right' })
  await page.waitForTimeout(350)
  menu = await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"]')].map(n => n.textContent.trim()))
  await page.evaluate(() => {
    const item = [...document.querySelectorAll('[role="menuitem"]')].find(n => (n.textContent ?? '').includes('标为未读'))
    item?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
  // 复现真实时序：菜单在 pointerdown 关闭 → 同一手势的 click 落到卡片上
  await page.evaluate((sessionId) => {
    const card = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')].find(n => (n.textContent ?? '').includes(sessionId))
    card?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  }, 'x')
  const fallThrough = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')]
    cards[0]?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    return true
  })
  await page.waitForTimeout(900)
  after = await panel()
}
const store = await page.evaluate(() => {
  const raw = localStorage.getItem('dsh.talk-map.lamp-state.v1')
  try { const p = JSON.parse(raw); return { finished: Object.keys(p.finished ?? {}), history: Object.keys(p.history ?? {}) } } catch { return null }
})
console.log(JSON.stringify({ box, menu, before, after, store, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
