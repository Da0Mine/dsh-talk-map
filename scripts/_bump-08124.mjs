import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b923 · ').join('b924 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.124'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-26 `0.8.124`：**内栏错误卡出现后「空一片」再犯**（用户：队列中的任务里 异常终止 card，报错「本轮运行失败 API 密钥无效」）。0.8.120 的 rAF 清除在 harness 里验过（raiseError ×3 轮 36 次采样全正常）但线上仍偶现 → **彻底移除状态驱动的 FLIP shift**（`StatusRail.tsx`：删 `shift` state、`shiftClear`、`prevTops`、`useLayoutEffect` 及其两处 `prevTops.clear()`，slot style 只保留拖拽的 transform）。排序变化现在直接跳变（拖拽的让位动画仍在）。重跑 harness：`raiseError` 三轮采样 36 次 bad 0 / gaps 0。`probe 152/152`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.123`').join('最新 `0.8.124`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
