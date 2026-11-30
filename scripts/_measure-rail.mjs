import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793, CDP = 10341
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(),'m-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'], { stdio: 'ignore' })
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000 && !ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2500)
const m = await page.evaluate(() => {
  const panel = document.querySelector('[class*="statusRailPanel"]')
  const list = document.querySelector('[class*="statusRailList"]')
  const slot = document.querySelector('[class*="statusRailSlot"]')
  const card = document.querySelector('[class*="statusRailCard"]')
  const r = (el) => { if (el === null) return null; const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return { x: Math.round(b.x), w: Math.round(b.width), minW: s.minWidth, padL: s.paddingLeft, padR: s.paddingRight, overflowX: s.overflowX } }
  return { panel: r(panel), list: r(list), slot: r(slot), card: r(card), scrollW: panel?.scrollWidth }
})
console.log(JSON.stringify(m, null, 1))
await page.close(); await browser.close(); child.kill()
