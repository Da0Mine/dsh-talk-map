import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b844 · ').join('b845 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.45'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.44`').join('最新 `0.8.45`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.45`：① 撤掉 0.8.44 在最近任务行新加的「待查看」图标（用户反馈重复、多余），并删除两侧的 `isDone` 输入，避免内侧 renderCard 重复画灯。② 保证可见性：手动标记的会话现在**直接注入队列行**（`for (const sessionId of manualUnread)`，跳过 `lampOf` 的 isMain 规则与「已打开」过滤）——之前即使存储写成功，外侧那一行走不到渲染。③ 无头 Edge 复测：无灯卡 → 标为未读 → `chip=done` 且存储含该 id；再点一次 → `chip=null`、存储清空。probe 151/151。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
