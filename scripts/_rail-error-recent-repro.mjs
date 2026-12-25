import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10481
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'railerr4-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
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
const before = await page.evaluate(() => ({
  queue: [...document.querySelectorAll('[class*="statusRailSlot"] [class*="statusRailCard"]')].slice(0, 20).map(c => c.textContent.slice(0, 14)),
  slots: document.querySelectorAll('[class*="statusRailSlot"]').length,
}))
// which sessions are in the recent list? pick the session behind the first recent card, then raise an error for it
const target = await page.evaluate(() => {
  const head = document.querySelector('[class*="statusRailRecentHead"]')
  const cards = [...document.querySelectorAll('[class*="statusRailCard"]')].filter(c => c.getBoundingClientRect().top > head.getBoundingClientRect().top)
  return cards.slice(0, 3).map(c => c.textContent.slice(0, 20))
})
console.log('before', JSON.stringify(before).slice(0, 400))
console.log('recent cards', JSON.stringify(target))
const sample = async () => page.evaluate(() => {
  const list = document.querySelector('[class*="statusRailList"]')
  const slots = [...document.querySelectorAll('[class*="statusRailSlot"]')]
  const listRect = list.getBoundingClientRect()
  let prevBottom = listRect.top + 40
  let bad = []
  for (const s of slots) {
    const card = s.querySelector('[class*="statusRailCard"]')
    const r = card?.getBoundingClientRect()
    if (!card) { bad.push('no-card'); continue }
    if (getComputedStyle(card).visibility !== 'visible') bad.push('invisible')
    if (r.height < 20) bad.push('0height')
    const tf = getComputedStyle(s).transform
    if (tf !== 'none' && tf !== 'matrix(1, 0, 0, 1, 0, 0)') bad.push('tf:' + tf)
    if (r.top - prevBottom > 40) bad.push('gap:' + Math.round(r.top - prevBottom))
    prevBottom = Math.max(prevBottom, r.bottom)
  }
  return bad
})
// simulate an error for a recent session id (s10 is likely recent, not queued)
await page.evaluate(() => { window.__harness.raiseError('s10') })
await page.waitForTimeout(1200)
console.log('after err s10:', JSON.stringify(await sample()))
await page.screenshot({ path: 'test/shots/rail-error-recent.png' })
const after = await page.evaluate(() => ({
  queue: [...document.querySelectorAll('[class*="statusRailSlot"]')].map(c => c.textContent.slice(0, 16)),
}))
console.log('after list', JSON.stringify(after).slice(0, 500))
await page.close(); await browser.close(); child.kill()
