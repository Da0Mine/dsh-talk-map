import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const PORT=8793, CDP=10381
const child=spawn(EDGE,[`--remote-debugging-port=${CDP}`,`--user-data-dir=${path.join(os.tmpdir(),'recentgap-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1500,950','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<25000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page=await browser.contexts()[0].newPage()
await page.addInitScript(() => {
  try {
    const now = Date.now()
    const history = {}
    for (const id of ['s1','s2','s3','s4','s5','s6','s7','s8','s9','s10','s11','s12','s13','s14','s15','s16']) history[id] = now
    localStorage.setItem('dsh.talk-map.lamp-state.v1', JSON.stringify({ version: 1, finished: {}, errors: {}, interrupted: {}, history }))
  } catch {}
})
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?run=${Date.now()}`)
await page.waitForTimeout(1500)
await page.evaluate(() => { const b=document.querySelector('[class*="tm_sidebarEntry"]'); if (b!==null) b.click() })
await page.waitForTimeout(2500)
const info = await page.evaluate(() => {
  const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)]
  const head = q('[class*="statusRailHead"]'), list = q('[class*="statusRailList"]')
  const cards = qa('[class*="statusRailCard"]')
  const recent = q('[class*="statusRailRecentHead"]')
  const R = el => el ? el.getBoundingClientRect() : null
  const beforeCards = recent ? cards.filter(c => R(c).bottom <= R(recent).top + 1) : []
  const lastQueued = beforeCards.length ? beforeCards.sort((a,b) => R(b).bottom - R(a).bottom)[0] : null
  const nextCard = recent ? cards.find(c => R(c).top >= R(recent).bottom - 1) : null
  const kids = [...list.children].map(c => ({ cls: String(c.className).slice(0, 60), top: Math.round(R(c).top), bottom: Math.round(R(c).bottom), marginTop: getComputedStyle(c).marginTop, marginBottom: getComputedStyle(c).marginBottom, transform: getComputedStyle(c).transform }))
  const idx = [...list.children].indexOf(recent)
  return {
    kids: kids.slice(Math.max(0, idx - 2), idx + 2),
    prevSibling: prev ? { cls: prev.className, bottom: Math.round(R(prev).bottom), top: Math.round(R(prev).top) } : null,
    recentTop: recent ? Math.round(R(recent).top) : null,
    recentMarginTop: recent ? getComputedStyle(recent).marginTop : null,
    recentMarginBottom: recent ? getComputedStyle(recent).marginBottom : null,
    listGap: getComputedStyle(list).gap,
    headToFirstCard: head && cards[0] ? Math.round(R(cards[0]).top - R(head).bottom) : null,
    hasRecent: Boolean(recent),
    lastQueuedToRecentHead: recent && lastQueued ? Math.round(R(recent).top - R(lastQueued).bottom) : null,
    recentHeadToNextCard: recent && nextCard ? Math.round(R(nextCard).top - R(recent).bottom) : null,
  }
})
console.log(JSON.stringify(info))
await page.screenshot({ path: 'test/shots/rail-recent-gap.png' })
await page.close(); await browser.close(); child.kill()



