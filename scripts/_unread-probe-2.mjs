import fs from 'node:fs'
const f = 'scripts/_unread-probe.mjs'
let t = fs.readFileSync(f, 'utf8')
t = t.replace(`.filter(item => state.cards[item.id] !== undefined && item.r.width > 10 && item.chip !== 'done')`, `.filter(item => state.cards[item.id] !== undefined && item.r.width > 10 && item.chip === null)`)
fs.writeFileSync(f, t, 'utf8')
console.log('只挑无灯的卡')
