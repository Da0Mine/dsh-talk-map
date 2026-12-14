import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b879 · ').join('b880 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.80'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.80`：修我自己在 0.8.78 引入的**硬伤**——把 `mkdir` 从 `node:fs/promises` 挪到了 `node:fs`（回调版），而路由里是 `await mkdir(target,{recursive:true})`，一旦走到就抛 TypeError（上传/导出类路由全挂）。已恢复 `import { mkdir } from \"node:fs/promises\"`，同步的 `readFileSync/statSync/writeFileSync` 留在 `node:fs`。`lib/index.js` 可加载。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.79`').join('最新 `0.8.80`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
