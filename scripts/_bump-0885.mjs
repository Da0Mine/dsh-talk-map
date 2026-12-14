import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b884 · ').join('b885 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.85'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.85`：把 `map-state.ts` 里两处 `services.sessions.list().getSnapshot()`（函数式写法）改成 `sessionListStore()`：0.3 的 `list` 是**对象**、旧版是**函数**，两种都兼容；取不到就返回 undefined 走回退。这两处原本在 try/catch 里，不会崩，但标题回退一直失效，所以一并修掉。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.84`').join('最新 `0.8.85`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
