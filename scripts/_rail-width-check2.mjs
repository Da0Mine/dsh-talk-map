import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10421
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'widthcheck2-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2500)
const info = await page.evaluate(() => {
  const rail = document.querySelector('[class*="statusRail"]')
  const card = document.querySelector('[class*="statusRailCard"]')
  const panel = document.querySelector('[class*="statusRailPanel"]')
  const cs = rail ? getComputedStyle(rail) : null
  return {
    varCardW: cs?.getPropertyValue('--rail-card-w'),
    cardRectW: card ? card.getBoundingClientRect().width : null,
    cardComputedW: card ? getComputedStyle(card).width : null,
    panelW: panel ? panel.getBoundingClientRect().width : null,
    cssVarW: cs?.getPropertyValue('--rail-w'),
    sidebar: document.querySelector('[data-harness-sidebar]')?.getAttribute('data-harness-sidebar'),
  }
})
console.log(JSON.stringify(info))
await page.close(); await browser.close(); child.kill()
