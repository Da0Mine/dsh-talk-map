import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10451
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'recentclick-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.addInitScript(() => {
  const now = Date.now(); const history = {}
  for (const id of ['s1','s2','s3','s4','s5','s6','s7','s8','s9','s10','s11','s12','s13','s14','s15','s16']) history[id] = now
  localStorage.setItem('dsh.talk-map.lamp-state.v1', JSON.stringify({ version: 1, finished: {}, errors: {}, interrupted: {}, history }))
})
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2500)
await page.evaluate(() => { window.__clicks = 0; document.addEventListener('click', () => { window.__clicks++ }, true) })
const target = await page.evaluate(() => {
  const head = document.querySelector('[class*="statusRailRecentHead"]')
  const cards = [...document.querySelectorAll('[class*="statusRailCard"]')].filter(c => c.getBoundingClientRect().top > head.getBoundingClientRect().top)
  const r = cards[0].getBoundingClientRect()
  return { cx: Math.round(r.left + r.width/2), cy: Math.round(r.top + r.height/2) }
})
await page.mouse.click(target.cx, target.cy)
await page.waitForTimeout(600)
const out = await page.evaluate(() => ({ clicks: window.__clicks, open: window.__harness.log.filter(e => e.kind === 'ui.openSession').at(-1) ?? null, panel: window.__harness.panelState?.() ?? null }))
console.log(JSON.stringify(out).slice(0, 300))
await page.close(); await browser.close(); child.kill()
