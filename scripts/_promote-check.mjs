import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793, CDP = 10270
const EDGE=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(c=>fs.existsSync(c))
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'promote-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0,120)))
await page.addInitScript(() => {
  const now = Date.now()
  try {
    localStorage.setItem('dsh.talk-map.lamp-state.v1', JSON.stringify({ version: 1, finished: {}, errors: {}, interrupted: {}, history: { s3: now - 90000, s4: now - 80000, s5: now - 70000, s7: now - 60000 } }))
    localStorage.setItem('dsh.talk-map.read-finished.v1', JSON.stringify({ s3: now - 50000, s4: now - 40000, s5: now - 30000, s7: now - 20000 }))
    localStorage.setItem('dsh.talk-map.status-rail.open.v1', '1')
  } catch {}
})
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1200)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2200)
const recent = () => page.evaluate(() => {
  const head = document.querySelector('[class*="statusRailRecentHead"]')
  if (head === null) return []
  const p = head.parentElement
  return [...p.children].slice([...p.children].indexOf(head)+1).map(n => (n.textContent ?? '').slice(0,6))
})
const railHead = () => page.evaluate(() => (document.querySelector('[class*="statusRailTitle"]')?.textContent ?? '').trim())
const before = { list: await recent(), head: await railHead() }
// 选中一个不在最近区里的会话（点它的卡片 → 成为当前会话）
const clicked = await page.evaluate(() => {
  const slots = [...document.querySelectorAll('[class*="statusRailList"] > [class*="statusRailSlot"]')]
  const target = slots.find(s => (s.textContent ?? '').includes('桌面自动化'))
  if (target === undefined) return false
  const card = target.querySelector('[class*="statusRailCard"]')
  card?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: 5, clientY: 5 }))
  window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
  return true
})
await page.waitForTimeout(900)
const afterPromote = { list: await recent(), head: await railHead() }
// 滚到底 → 栏头应变成「最近的任务」
const scrollInfo = await page.evaluate(() => {
  const panel = document.querySelector('[class*="statusRailPanel"]')
  if (panel === null) return null
  // The harness rarely overflows: force a short panel so the sticky header can be exercised.
  panel.style.height = '320px'
  panel.style.maxHeight = '320px'
  panel.scrollTop = panel.scrollHeight
  const head = document.querySelector('[class*="statusRailRecentHead"]')
  return {
    scrollTop: panel.scrollTop,
    scrollHeight: panel.scrollHeight,
    clientHeight: panel.clientHeight,
    recentHeadTop: head === null ? null : Math.round(head.getBoundingClientRect().top),
    panelTop: Math.round(panel.getBoundingClientRect().top),
  }
})
await page.waitForTimeout(400)
const headAtBottom = await railHead()
console.log(JSON.stringify({ before, clicked, afterPromote, scrollInfo, headAtBottom, errs }, null, 1))
await page.close(); await browser.close(); child.kill()
