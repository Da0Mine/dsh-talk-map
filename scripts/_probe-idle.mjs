import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8')

// 挑一张"当前没有灯"的卡：跑着的会话本来就不该出现待查看（运行态优先）
t = t.replace(
  ".filter(item => state.cards[item.id] !== undefined && item.r.width > 10 && item.chip !== 'done')",
  "// 运行中的卡片会显示「运行中」，标记会被运行态覆盖 —— 用例挑无灯的卡。\n      .filter(item => state.cards[item.id] !== undefined && item.r.width > 10 && item.chip === null)",
)
fs.writeFileSync(f, t, 'utf8')
console.log('probe: 目标改为无灯卡')
