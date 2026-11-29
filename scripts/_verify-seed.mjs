import fs from 'node:fs'
const f = 'scripts/_recent-drag-verify.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`localStorage.setItem('dsh.talk-map.read-finished.v1', JSON.stringify({ s3: now, s5: now, s7: now }))`,
  `localStorage.setItem('dsh.talk-map.lamp-state.v1', JSON.stringify({ version: 1, finished: {}, errors: {}, interrupted: {}, history: { s3: now - 3000, s5: now - 2000, s7: now - 1000 } }))`)
fs.writeFileSync(f, t, 'utf8')
console.log('拖拽验证脚本改用 history 播种')
