import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10431
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'dblclick-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2500)
const vpBefore = await page.evaluate(() => document.querySelector('.react-flow__viewport')?.getAttribute('style') ?? null)
const cards = await page.evaluate(() => [...document.querySelectorAll('[class*="statusRailCard"]')].map(c => { const r = c.getBoundingClientRect(); return { cy: Math.round(r.top + r.height/2), cx: Math.round(r.left + r.width/2), title: c.textContent?.slice(0, 30) } }))
console.log('cards', JSON.stringify(cards))
if (cards.length > 0) {
  const c = cards[0]
  await page.mouse.dblclick(c.cx, c.cy)
  await page.waitForTimeout(600)
}
const vpAfter = await page.evaluate(() => document.querySelector('.react-flow__viewport')?.getAttribute('style') ?? null)
const log = await page.evaluate(() => window.__harness?.log ?? null)
console.log('before:', String(vpBefore).slice(0,120))
console.log('after :', String(vpAfter).slice(0,120))
console.log('changed:', vpBefore !== vpAfter)
await page.close(); await browser.close(); child.kill()
