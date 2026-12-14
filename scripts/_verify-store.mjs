import fs from 'node:fs'
const f = 'scripts/_verify-native-dnd.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`return { before, afterDrop, after: order(), fromId, payload }`, `const stored = localStorage.getItem('dsh.talk-map.order.v1')
  return { before, afterDrop, after: order(), fromId, payload, stored }`)
fs.writeFileSync(f, t, 'utf8')
console.log('加本地存储读数')
