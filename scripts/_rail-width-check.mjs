import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10411
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'widthcheck-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
const before = await page.evaluate(() => {
  const q = s => document.querySelector(s)
  const w = el => el ? Math.round(el.getBoundingClientRect().width) : null
  return { sidebarQueueCard: w(q('[data-talkmap-queue]')), sidebarSide: q('[data-harness-sidebar]')?.dataset.harnessSidebar ?? null }
})
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2500)
const after = await page.evaluate(() => {
  const q = s => document.querySelector(s)
  const w = el => el ? Math.round(el.getBoundingClientRect().width) : null
  const rail = q('[class*="statusRailPanel"]')
  return { railCard: w(q('[class*="statusRailCard"]')), railPanel: w(rail), sidebarStill: Boolean(q('[data-talkmap-queue]')) }
})
console.log(JSON.stringify({ before, after }))
await page.screenshot({ path: 'test/shots/rail-width-match.png' })
await page.close(); await browser.close(); child.kill()
