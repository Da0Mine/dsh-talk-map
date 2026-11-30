import fs from 'node:fs'
const f = 'scripts/_mark-recent-check.mjs'
let t = fs.readFileSync(f, 'utf8')
if (!t.includes('fillQuota')) {
  t = t.replace(
    `await page.goto(`,
    `// 模拟 localStorage 写满：验证 persist 失败不会再阻断发布
await page.addInitScript(() => {
  window.__fillQuota = () => {
    try {
      const chunk = 'x'.repeat(256 * 1024)
      for (let i = 0; i < 40; i += 1) localStorage.setItem('quota-fill-' + i, chunk)
    } catch { /* 写满即止 */ }
  }
})
await page.goto(`,
  )
  t = t.replace(
    `await openDebug()`,
    `await page.evaluate(() => window.__fillQuota?.())
await openDebug()`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('测试脚本加写满 localStorage')
}
