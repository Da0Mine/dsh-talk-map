import fs from 'node:fs'
const f = 'scripts/_real-dnd.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(
  `.map(el => ({ id: el.getAttribute('data-talkmap-queue'), t: el.style.transform })))`,
  `.map(el => ({ id: el.getAttribute('data-talkmap-queue'), t: el.style.transform, z: el.style.zIndex, shadow: el.style.boxShadow.slice(0, 24) })))`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('加了 zIndex/阴影读数')
