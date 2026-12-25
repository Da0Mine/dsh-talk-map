import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10461
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'railerr-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2500)
const before = await page.evaluate(() => [...document.querySelectorAll('[class*="statusRailSlot"]')].map(s => { const c = s.querySelector('[class*="statusRailCard"]'); const r = c?.getBoundingClientRect(); return { cls: String(c?.className).slice(0,40), top: r ? Math.round(r.top) : null, txt: c?.textContent?.slice(0, 18) } }))
console.log('before', JSON.stringify(before))
const after = await page.evaluate(async () => {
  window.__harness.raiseError('s3')
  await new Promise(r => setTimeout(r, 800))
  const slots = [...document.querySelectorAll('[class*="statusRailSlot"]')]
  return slots.map(s => {
    const c = s.querySelector('[class*="statusRailCard"]')
    const cs = getComputedStyle(s)
    return { tf: cs.transform, vis: c ? getComputedStyle(c).visibility : null, top: c ? Math.round(c.getBoundingClientRect().top) : null, txt: c?.textContent?.slice(0, 18) }
  })
})
console.log('after', JSON.stringify(after))
await page.screenshot({ path: 'test/shots/rail-error-card.png' })
await page.close(); await browser.close(); child.kill()
