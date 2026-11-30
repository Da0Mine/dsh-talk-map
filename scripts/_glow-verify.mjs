import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793, CDP = 10360
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(),'g2-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'], { stdio: 'ignore' })
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000 && !ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
const mapCard = await page.evaluate(() => { const c=[...document.querySelectorAll('.react-flow__node .tm_card')][0]; if(!c) return null; const r=c.getBoundingClientRect(); return { w:Math.round(r.width), h:Math.round(r.height) } })
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(150)
const anim = await page.evaluate(() => { const p=document.querySelector('[class*="statusRailPanel"]'); if(p===null) return null; const s=getComputedStyle(p); return { name: s.animationName, dur: s.animationDuration, easing: s.animationTimingFunction, shadow: s.boxShadow.slice(0,60) } })
console.log(JSON.stringify({ mapCard, anim }))
await page.close(); await browser.close(); child.kill()
