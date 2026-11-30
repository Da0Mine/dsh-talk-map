import fs from 'node:fs'
const f = 'scripts/_queue-unread-check.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `const before = await rows()`,
  `const dom = await page.evaluate(() => {
  const root = document.querySelector('[data-talkmap-queue-root]')
  if (root === null) return null
  return [...root.querySelectorAll('*')].slice(0, 40).map(n => ({
    tag: n.tagName.toLowerCase(),
    cls: (n.className ?? '').toString().slice(0, 50),
    attrs: [...n.attributes].map(a => a.name).join(','),
    text: (n.textContent ?? '').slice(0, 16),
  }))
})
console.log('DOM', JSON.stringify(dom, null, 1))
const before = await rows()`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('加 DOM dump')
