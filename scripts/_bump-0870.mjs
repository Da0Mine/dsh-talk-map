import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b869 · ').join('b870 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.70'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.69`').join('最新 `0.8.70`')
const entry = [
  '## 已完成',
  '',
  '- 2026-12-08 `0.8.70`：按用户思路做「折叠卡片默认不进模型」。此前折叠到堆叠格子里的卡片仍以 `hidden: true` 留在 `liveNodes`（React Flow 不渲染 DOM，但仍要为它们构造 data、参与依赖比较与边过滤）。现在在 `cardNodes` 的 `.map` 之前先 `.filter(([cardId]) => !foldedSet.has(cardId))`，这些卡片**完全不出现在节点模型里**；当文件夹变大（`foldedSet` 缩小）或打开堆叠抽屉时会自然重新构建。配合虚拟化阈值 30，板子上真正进入 React Flow 的只剩「视口内 + 未折叠」的卡片。`probe 151/151`（「装不下时出现堆叠格子」用例仍通过）。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
