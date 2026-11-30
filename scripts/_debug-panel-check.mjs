import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = 10310
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(), 'dbg-' + Date.now())}`, '--no-first-run', '--headless=new', '--window-size=1600,1000', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 200)))
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?queue=1&run=${Date.now()}`)
await page.waitForTimeout(2500)

const clicked = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find(n => (n.textContent ?? '').trim() === '调试')
  if (btn === undefined) return false
  btn.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  return true
})
await page.waitForTimeout(500)
const panel = await page.evaluate(() => document.querySelector('[data-talkmap-debug]')?.textContent ?? null)

// 对「待查看」那行点标为未读，再看面板
const box = await page.evaluate(() => {
  const card = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')].find(n => n.className.includes('tm_cardLampDone'))
  if (card === undefined) return null
  const r = card.getBoundingClientRect()
  return { x: r.x + r.width / 2, y: r.y + 16 }
})
if (box !== null) {
  await page.mouse.click(box.x, box.y, { button: 'right' })
  await page.waitForTimeout(350)
  await page.evaluate(() => {
    const item = [...document.querySelectorAll('[role="menuitem"]')].find(n => (n.textContent ?? '').includes('标为未读'))
    item?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
  await page.waitForTimeout(900)
}
const panelAfter = await page.evaluate(() => document.querySelector('[data-talkmap-debug]')?.textContent ?? null)
console.log(JSON.stringify({ clicked, panel, panelAfter, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
