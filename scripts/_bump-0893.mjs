import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b892 · ').join('b893 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.93'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-15 `0.8.93`：**回退 0.8.91 的虚拟化移除**——用户反馈去掉后更严重：整窗都闪、整块变黑。100+ 卡时每帧全量重渲染所有节点（含辉光阴影）把渲染压垮；恢复 `onlyRenderVisibleElements={cards > 30}`。0.8.92 的「拖拽期间冻结折叠集合」保留（这是针对原来的轻闪）。另把 `<MapCanvas>` 包进 `ErrorBoundary`：渲染抛错时显示红字而不是整个地图（乃至窗口）黑掉。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.92`').join('最新 `0.8.93`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
