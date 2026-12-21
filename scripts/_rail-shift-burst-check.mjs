import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10401
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'shiftburst-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2500)
// burst of status flips (each one can reorder the rail) — in quick succession
const res = await page.evaluate(async () => {
  const h = window.__harness
  const wait = (ms) => new Promise(r => setTimeout(r, ms))
  const ids = ['s1','s2','s3','s4','s5','s6','s7','s8']
  for (let round = 0; round < 4; round++) {
    for (const id of ids) { h.setRunning(id, true); await wait(10); h.setRunning(id, false); await wait(10) }
  }
  await wait(400)
  const slots = [...document.querySelectorAll('[class*="statusRailSlot"]')]
  const bad = slots.map(s => getComputedStyle(s).transform).filter(t => t !== 'none' && t !== 'matrix(1, 0, 0, 1, 0, 0)')
  return { slots: slots.length, nonIdentityTransforms: bad.slice(0, 5), badCount: bad.length }
})
console.log(JSON.stringify(res))
await page.close(); await browser.close(); child.kill()
