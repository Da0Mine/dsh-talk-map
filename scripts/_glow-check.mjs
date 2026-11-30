import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793, CDP = 10352
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(),'g-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'], { stdio: 'ignore' })
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000 && !ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1200)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
const early = await page.evaluate(() => { const p=document.querySelector('[class*="statusRailPanel"]'); return p===null?null:getComputedStyle(p).boxShadow })
await page.waitForTimeout(1400)
const settled = await page.evaluate(() => { const p=document.querySelector('[class*="statusRailPanel"]'); return p===null?null:getComputedStyle(p).boxShadow })
const h = await page.evaluate(() => { const c=document.querySelector('[class*="statusRailCard"]'); return c===null?null:{ w:Math.round(c.getBoundingClientRect().width), h:Math.round(c.getBoundingClientRect().height) } })
const box = await page.evaluate(() => { const p=document.querySelector('[class*="statusRailPanel"]'); if(p===null) return null; const r=p.getBoundingClientRect(); return { x:Math.max(0,r.x-24), y:Math.max(0,r.y-6), width:Math.min(360, r.width+48), height:Math.min(700, r.height+12) } })
if (box) await page.screenshot({ path: 'test/shots/rail-glow.png', clip: box })
console.log(JSON.stringify({ early, settled, card: h }))
await page.close(); await browser.close(); child.kill()
