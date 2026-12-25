import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10441
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'dblclick2-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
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
const info = await page.evaluate(() => {
  const head = document.querySelector('[class*="statusRailRecentHead"]')
  if (!head) return { recent: 0 }
  const cards = [...document.querySelectorAll('[class*="statusRailCard"]')].filter(c => c.getBoundingClientRect().top > head.getBoundingClientRect().top)
  const r = cards[0]?.getBoundingClientRect()
  return { recent: cards.length, first: r ? { cx: Math.round(r.left + r.width/2), cy: Math.round(r.top + r.height/2), title: cards[0].textContent?.slice(0, 24) } : null }
})
console.log('recent', JSON.stringify(info))
const vpBefore = await page.evaluate(() => document.querySelector('.react-flow__viewport')?.getAttribute('style') ?? null)
if (info.first) {
  await page.mouse.dblclick(info.first.cx, info.first.cy)
  await page.waitForTimeout(600)
}
const vpAfter = await page.evaluate(() => document.querySelector('.react-flow__viewport')?.getAttribute('style') ?? null)
console.log('viewport changed:', vpBefore !== vpAfter, String(vpBefore).slice(0, 60), '->', String(vpAfter).slice(0, 60))
const opened = await page.evaluate(() => ({ mapOpen: !!document.querySelector('[class*="statusRailPanel"]'), selected: window.__harness?.state?.()?.selected ?? null }))
console.log('after dblclick', JSON.stringify(opened).slice(0, 200))
await page.close(); await browser.close(); child.kill()
