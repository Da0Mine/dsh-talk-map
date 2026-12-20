import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10391
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'recentgap2-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.addInitScript(() => {
  try {
    const now = Date.now(); const history = {}
    for (const id of ['s1','s2','s3','s4','s5','s6','s7','s8','s9','s10','s11','s12','s13','s14','s15','s16']) history[id] = now
    localStorage.setItem('dsh.talk-map.lamp-state.v1', JSON.stringify({ version: 1, finished: {}, errors: {}, interrupted: {}, history }))
  } catch {}
})
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(3000)
const info = await page.evaluate(() => {
  const q = s => document.querySelector(s)
  const R = el => el.getBoundingClientRect()
  const list = q('[class*="statusRailList"]')
  const recent = q('[class*="statusRailRecentHead"]')
  const idx = [...list.children].indexOf(recent)
  return [...list.children].slice(Math.max(0, idx - 2), idx + 2).map(c => ({
    cls: String(c.className).slice(0, 50), top: Math.round(R(c).top), bottom: Math.round(R(c).bottom),
    mt: getComputedStyle(c).marginTop, mb: getComputedStyle(c).marginBottom, tf: getComputedStyle(c).transform,
  }))
})
console.log(JSON.stringify(info, null, 1))
await page.close(); await browser.close(); child.kill()
