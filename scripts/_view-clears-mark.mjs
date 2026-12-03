import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = Number(process.env.CDP_PORT ?? 10410)
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(), 'vc-' + Date.now())}`, '--no-first-run', '--headless=new', '--window-size=1600,1000', 'about:blank'], { stdio: 'ignore' })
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
    localStorage.setItem('dsh.talk-map.lamp-state.v1', JSON.stringify({ version: 1, finished: {}, errors: {}, interrupted: {}, history: { s6: now - 60000, s5: now - 50000 } }))
    localStorage.setItem('dsh.talk-map.read-finished.v1', JSON.stringify({ s6: now - 30000, s5: now - 20000 }))
  } catch { /* ignore */ }
})
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?queue=1&run=${Date.now()}`)
await page.waitForTimeout(2500)

const marked = () => page.evaluate(() => {
  const raw = localStorage.getItem('dsh.talk-map.lamp-state.v1')
  try {
    const parsed = JSON.parse(raw ?? '{}')
    return Object.keys(parsed.finished ?? {})
  } catch { return [] }
})
const cardPoint = () => page.evaluate(() => {
  const card = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')]
    .find(n => !['Waiting', 'Running', 'Error', 'Done'].some(k => n.className.includes('tm_cardLamp' + k)))
  if (card === undefined) return null
  card.scrollIntoView({ block: 'center' })
  const r = card.getBoundingClientRect()
  return { x: r.x + r.width / 2, y: r.y + 16, text: (card.textContent ?? '').slice(0, 18) }
})

// 1) 右键 → 标为未读
const point = await cardPoint()
if (point === null) { console.log(JSON.stringify({ error: 'no lamp-less card' })); process.exit(0) }
await page.mouse.click(point.x, point.y, { button: 'right' })
await page.waitForTimeout(400)
await page.evaluate(() => {
  const item = [...document.querySelectorAll('[role="menuitem"]')].find(n => (n.textContent ?? '').includes('标为未读'))
  item?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
})
await page.waitForTimeout(700)
const afterMark = await marked()

// 2) 真正去查看它：在侧栏里单击那张卡
// 用元素 click 触发 React 处理函数（坐标点击可能落到子元素或被重排挪走）
const clicked = await page.evaluate(() => {
  // 精确点"那张被标记的会话"，不要点第一张（之前点错人，误判）
  const card = document.querySelector('[data-talkmap-queue="s5"], [data-talkmap-queue-recent="s5"]')
  if (card === null) return false
  card.click()
  return true
})
const harnessKeys = await page.evaluate(() => Object.keys(window.__harness ?? {}))
const immediate = await marked()
await page.waitForTimeout(1500)
const activity = await page.evaluate(() => {
  const a = window.__activity
  if (a === undefined) return null
  const dump = (set) => [...set]
  return {
    finished: dump(a.finished),
    manual: dump(a.manualUnread),
    forced: dump(a.readOverride),
    unread: Object.fromEntries(a.lastUnread),
  }
})
const panel = await page.evaluate(() => window.__harness?.panelState?.() ?? null)
const afterClick = { clicked, panel, activity, immediate, later: await marked(), store: await page.evaluate(() => localStorage.getItem('dsh.talk-map.lamp-state.v1')?.slice(0, 200) ?? null) }

console.log(JSON.stringify({ point, afterMark, afterClick, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
