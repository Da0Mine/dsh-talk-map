import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10491
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'railscrollerr-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2500)
const res = await page.evaluate(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms))
  const panel = document.querySelector('[class*="statusRailPanel"]')
  panel.scrollTop = 120
  await wait(200)
  const out = []
  const snap = () => {
    const slots = [...document.querySelectorAll('[class*="statusRailSlot"]')]
    const bad = []
    for (const s of slots) {
      const c = s.querySelector('[class*="statusRailCard"]')
      if (!c) { bad.push('nocard'); continue }
      const r = c.getBoundingClientRect()
      const tf = getComputedStyle(s).transform
      if (tf !== 'none' && tf !== 'matrix(1, 0, 0, 1, 0, 0)') bad.push('tf:' + tf)
      if (getComputedStyle(c).visibility !== 'visible') bad.push('hidden:' + c.textContent.slice(0, 10))
      if (r.height < 20) bad.push('0h')
    }
    return { st: Math.round(panel.scrollTop), bad }
  }
  out.push({ phase: 'pre', ...snap() })
  window.__harness.raiseError('s1')
  for (let i = 0; i < 30; i++) { await wait(100); out.push({ phase: 'e' + i, ...snap() }) }
  return out
})
const bads = res.filter(r => r.bad.length > 0)
console.log('samples', res.length, 'bad', bads.length)
console.log(JSON.stringify(bads.slice(0, 4)))
console.log('last', JSON.stringify(res[res.length - 1]))
await page.close(); await browser.close(); child.kill()
