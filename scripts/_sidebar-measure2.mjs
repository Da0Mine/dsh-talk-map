import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { chromium } from 'playwright-core'
import fsx from 'node:fs'; const EDGE=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(c=>fsx.existsSync(c))
const port=10371
const child=spawn(EDGE,[`--remote-debugging-port=${port}`,`--user-data-dir=${path.join(os.tmpdir(),'sbmeasure2-'+Date.now())}`,'--no-first-run','--headless=new','--window-size=1400,900','about:blank'],{stdio:'ignore'})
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
  const els = [...document.querySelectorAll('[class*="sidebarQueue"]')].map(el => ({ cls: el.className, padTop: getComputedStyle(el).paddingTop, rectTop: Math.round(el.getBoundingClientRect().top) }))
  return els.slice(0, 8)
})
console.log(JSON.stringify(info, null, 1))
await page.close(); await browser.close(); child.kill()

