import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793, CDP = 10351
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(),'railmeasure-'+Date.now())}`, '--no-first-run','--headless=new','--window-size=1500,950','about:blank'], { stdio: 'ignore' })
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000 && !ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2500)
const info = await page.evaluate(() => {
  const q = (s) => document.querySelector(s)
  const head = q('[class*="statusRailHead"]')
  const list = q('[class*="statusRailList"]')
  const cards = [...document.querySelectorAll('[class*="statusRailCard"]')]
  const cs = (el, p) => el ? getComputedStyle(el)[p] : null
  const r = el => el ? (b => ({ top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }))(el.getBoundingClientRect()) : null
  const recent = q('[class*="statusRailRecentHead"]')
  return {
    head: r(head), headPadBottom: cs(head, 'paddingBottom'), headPadTop: cs(head, 'paddingTop'),
    list: r(list), listPadTop: cs(list, 'paddingTop'), listGap: cs(list, 'gap'),
    firstCard: r(cards[0]), gapHeadToCard: (head && cards[0]) ? Math.round(cards[0].getBoundingClientRect().top - head.getBoundingClientRect().bottom) : null,
    recentHead: r(recent),
    gapLastQueuedToRecent: recent && cards.length ? Math.round(recent.getBoundingClientRect().top - cards[cards.length - 1].getBoundingClientRect().bottom) : null,
  }
})
console.log(JSON.stringify(info, null, 1))
await page.close(); await browser.close(); child.kill()
