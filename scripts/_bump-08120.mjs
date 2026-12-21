import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b919 · ').join('b920 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.120'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-22 `0.8.120`：**内栏卡片「突然消失、过一会儿又出现」复发**（空槽还在）。根因是 `StatusRail` FLIP 的清理 rAF 挂在 `useLayoutEffect` 的 cleanup 里：shift 设好后，如果 `order`/`drag` 在 2 帧内又变（状态 tick 很常见），cleanup `cancelAnimationFrame` 掉清除定时器，下一次 effect 算出的 deltas 为空就直接 return → 旧的 `translateY(shift)` 永远留着，卡片被移出列表只剩空槽；后面再有一次排序变化把 shift 重设/清掉才「过一会儿又出现」。改：清除 rAF 交给 `shiftClear` ref 自己管（新一次 run 先 cancel 再排），无 delta 分支也 `settle()` 把旧 shift 清掉；drag 开始同样清。harness 连打 4 轮 `setRunning` 翻转后检查 `.statusRailSlot` 的 computed transform：7 个槽 0 个残留非 identity（`scripts/_rail-shift-burst-check.mjs`）。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.119`').join('最新 `0.8.120`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
