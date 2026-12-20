import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
const EDGE=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(c=>fs.existsSync(c))
const port=10361
const child=spawn(EDGE,[`--remote-debugging-port=${port}`,`--user-data-dir=${path.join(os.tmpdir(),'sbmeasure-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1400,900','about:blank'],{stdio:'ignore'})
let ready=false; const t0=Date.now()
while(Date.now()-t0<20000&&!ready){ try{ ready=(await fetch(`http://127.0.0.1:${port}/json/version`)).ok }catch{}; if(!ready) await new Promise(r=>setTimeout(r,200)) }
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${port}`)
const page=browser.contexts()[0].pages()[0] ?? await browser.contexts()[0].newPage()
await page.setViewportSize({width:1400,height:900})
await page.goto('file:///'+path.resolve('demo/index.html').replace(/\\/g,'/')+'?demo=1')
await page.waitForTimeout(2600)
await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F', code: 'KeyF', altKey: true })))
await page.waitForTimeout(1200)
const info = await page.evaluate(() => {
  const q = s => document.querySelector(s)
  const qa = s => [...document.querySelectorAll(s)]
  const head = q('[class*="sidebarQueueHead"]')
  const list = q('[class*="sidebarQueueList"]')
  const cards = qa('[data-talkmap-queue]')
  const recentHead = q('[class*="sidebarQueueRecentHead"]')
  const recentCards = qa('[class*="sidebarQueueList"] > div:not([data-talkmap-queue]):not([class*="RecentHead"])')
  const cs = (el, p) => el ? getComputedStyle(el)[p] : null
  const R = el => el ? el.getBoundingClientRect() : null
  const out = {
    headPadBottom: cs(head, 'paddingBottom'), listPadTop: cs(list, 'paddingTop'), listGap: cs(list, 'gap'),
    gapHeadToFirstCard: head && cards[0] ? Math.round(R(cards[0]).top - R(head).bottom) : null,
    cardCount: cards.length,
  }
  if (recentHead) {
    const prev = cards[cards.length - 1]
    out.recentHeadMarginTop = cs(recentHead, 'marginTop')
    out.recentHeadPadTop = cs(recentHead, 'paddingTop')
    out.gapLastQueuedToRecentHead = prev ? Math.round(R(recentHead).top - R(prev).bottom) : null
    const nextCard = recentCards.filter(el => R(el).top >= R(recentHead).top)[0]
    out.gapRecentHeadToNextCard = nextCard ? Math.round(R(nextCard).top - R(recentHead).bottom) : null
  }
  return out
})
console.log(JSON.stringify(info, null, 1))
await page.close(); await browser.close(); child.kill()
