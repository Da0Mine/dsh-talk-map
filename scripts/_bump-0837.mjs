import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.replace(/b836 · /g, 'b837 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.37'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.replace('最新 `0.8.36`', '最新 `0.8.37`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-29 `0.8.37`：靠诊断行 `view:session- rows:-1 recent:1` 定位到两处硬伤：① **外侧栏的 `computeRecentTasks` 调用丢了 `promoted` / `sessionIds` / `isHidden`**（早前删合成块时一并删掉），所以"查看中"标签有、位置不动——标签用的是 `activeSession`，排序用的是参数，两者断链；② **`manualOrder` 在"按最后看完排序"之前执行**，排序把它整个覆盖 → 拖动完全无效（这是"拖不动"的真因，和绑定无关）。改法：参数补回、`manualOrder` 移到排序之后。harness 复测内侧最近区拖动：`before=[标注工具离, 云盘同步目]` → `after=[云盘同步目, 标注工具离]`，`changed:true`；`after` 同步经 `sharedOrder`，外侧跟随。probe 150/150。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
