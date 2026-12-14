import fs from 'node:fs'
const f = 'scripts/_real-dnd.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`.map(el => ({ id: el.getAttribute('data-talkmap-queue'), t: el.style.transform, z: el.style.zIndex, shadow: el.style.boxShadow.slice(0, 24) })))`,
`.map(el => ({ id: el.getAttribute('data-talkmap-queue'), t: el.style.transform, z: el.style.zIndex, pe: el.style.pointerEvents })))`)
fs.writeFileSync(f, t, 'utf8')
