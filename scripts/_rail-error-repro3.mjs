import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10471
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'railerr2-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2500)
const report = await page.evaluate(async () => {
  const wait = (ms) => new Promise(r => setTimeout(r, ms))
  const sample = () => {
    const list = document.querySelector('[class*="statusRailList"]')
    const slots = [...document.querySelectorAll('[class*="statusRailSlot"]')]
    const listRect = list.getBoundingClientRect()
    const gaps = []
    let prevBottom = listRect.top + 40
    let bad = []
    for (const s of slots) {
      const card = s.querySelector('[class*="statusRailCard"]')
      const r = card?.getBoundingClientRect()
      if (!card) { bad.push('no-card'); continue }
      const vis = getComputedStyle(card).visibility
      const tf = getComputedStyle(s).transform
      if (vis !== 'visible') bad.push('invisible:' + card.textContent.slice(0, 12))
      if (r.height < 20) bad.push('0height')
      if (tf !== 'none' && tf !== 'matrix(1, 0, 0, 1, 0, 0)') bad.push('tf:' + tf)
      const gap = Math.round(r.top - prevBottom)
      if (gap > 40) gaps.push({ gap, txt: card.textContent.slice(0, 14) })
      prevBottom = Math.max(prevBottom, r.bottom)
    }
    return { n: slots.length, bad, gaps }
  }
  const out = []
  // raise an error on each of the three queue sessions in turn and sample right after
  for (const sid of ['s1', 's2', 's3']) {
    window.__harness.raiseError(sid)
    for (let i = 0; i < 25; i++) { await wait(120); const s = sample(); out.push({ sid, t: i * 120, ...s }) }
  }
  return out
})
const badSamples = report.filter(s => s.bad.length > 0)
const gapSamples = report.filter(s => s.gaps.length > 0)
console.log('samples', report.length, 'bad', badSamples.length, 'gaps', gapSamples.length)
console.log(JSON.stringify(badSamples.slice(0, 3)))
console.log(JSON.stringify(gapSamples.slice(0, 3)))
await page.screenshot({ path: 'test/shots/rail-error-card2.png' })
await page.close(); await browser.close(); child.kill()

