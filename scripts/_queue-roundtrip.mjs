import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const PORT = 8793
const CDP = 10305
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p))
const child = spawn(EDGE, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(os.tmpdir(), 'q2-' + Date.now())}`, '--no-first-run', '--headless=new', '--window-size=1600,1000', 'about:blank'], { stdio: 'ignore' })
let ready = false
const t0 = Date.now()
while (Date.now() - t0 < 25000 && !ready) { try { ready = (await fetch(`http://127.0.0.1:${CDP}/json/version`)).ok } catch { /* retry */ }; if (!ready) await new Promise(r => setTimeout(r, 200)) }
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`)
const page = await browser.contexts()[0].newPage()
const errs = []
page.on('pageerror', e => errs.push(String(e).slice(0, 200)))
await page.goto(`http://127.0.0.1:${PORT}/test/index.html?queue=1&run=${Date.now()}`)
await page.waitForTimeout(2500)

const state = () => page.evaluate(() => {
  const cards = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')]
  return {
    done: cards.filter(n => n.className.includes('tm_cardLampDone')).length,
    lamps: cards.map(n => (['Waiting', 'Running', 'Error', 'Done'].find(k => n.className.includes('tm_cardLamp' + k)) ?? 'none') + '|' + (n.textContent ?? '').slice(0, 14)),
  }
})
const storeKeys = () => page.evaluate(() => {
  const raw = localStorage.getItem('dsh.talk-map.lamp-state.v1')
  try { return raw === null ? [] : Object.keys(JSON.parse(raw).finished ?? {}) } catch { return [] }
})
const rightClickCard = async (index) => {
  const box = await page.evaluate((i) => {
    const cards = [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')]
    const n = cards[i]
    if (n === undefined) return null
    const r = n.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + 16 }
  }, index)
  if (box === null) return false
  await page.mouse.click(box.x, box.y, { button: 'right' })
  await page.waitForTimeout(350)
  return true
}
const pickUnread = async () => page.evaluate(() => {
  const item = [...document.querySelectorAll('[role="menuitem"]')].find(n => (n.textContent ?? '').includes('标为未读'))
  if (item === undefined) return false
  item.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  return true
})

const before = await state()

// 1) 对「待查看」那一行点标为未读 → 应清除
const doneIndex = await page.evaluate(() => [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')]
  .findIndex(n => n.className.includes('tm_cardLampDone')))
let cleared = null
if (doneIndex >= 0) {
  await rightClickCard(doneIndex)
  await pickUnread()
  await page.waitForTimeout(800)
  cleared = { state: await state(), store: await storeKeys() }
}

// 2) 对同一行（现在无灯）再点标为未读 → 应变成待查看
const again = await page.evaluate(() => [...document.querySelectorAll('[data-talkmap-queue-root] .tm_card')]
  .findIndex(n => !['Waiting', 'Running', 'Error', 'Done'].some(k => n.className.includes('tm_cardLamp' + k))))
let marked = null
if (again >= 0) {
  await rightClickCard(again)
  await pickUnread()
  await page.waitForTimeout(900)
  marked = { state: await state(), store: await storeKeys() }
}

console.log(JSON.stringify({ before, cleared, marked, errs }, null, 1))
await page.close()
await browser.close()
child.kill()
