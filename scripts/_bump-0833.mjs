import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b832 · /g, 'b833 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.33'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.32`', '最新 `0.8.33`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.33`：修「内侧置顶生效、外侧不生效并导致两侧顺序不同」。外侧的 `activeSession` 是 `useMemo([sessions])`，而**切换会话不一定改变 sessions 对象**（它只在会话内容变化时更新），于是外侧的"当前会话"一直是旧值；内侧在地图里会被 `mapUi`/状态频繁重渲染，所以能跟上。改法：外侧改为 `useState` + **500ms 轮询重算**（`sessionsRef` 供定时器读最新列表），判定表达式与内侧完全一致：`currentSessionId() ?? 主视图保留 ?? lastOpenedSession()`；同时**去掉 `sessions.current`**（它与瞄准镜不同源，是 0.8.32 之前置顶错人的原因）。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
