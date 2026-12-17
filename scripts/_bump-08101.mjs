import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b900 · ').join('b901 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.101'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-17 `0.8.101`：用户怀疑是新装的美化插件 `@smalltailqwq/dsh-client-ui-skin-maid-atelier`（12-17 12:43 装，profile 有 `package.json.bak-maidatelier-2026-12-17T04-43-35`）。静态审了它的 bundle（417KB）：不碰 `draggable` / `-webkit-user-drag` / `pointer-events`（仅 34 条 pointer-events:none，全是 ::before/::after 与 `data-skin-chrome` 装饰层）；全局 pointerdown/mousedown 捕获监听只在窄屏抽屉 dismiss 的 400ms 窗口内 preventDefault；CSS 无 `[draggable]`、无 `sidebarQueue`/`talk-map` 选择器；它只给侧栏 footer 加 padding + ::before 花边（pointer-events:none）。**没有找到能阻断我们 HTML5 拖拽的机制**。但 0.8.88 确认可用以来我们自己对拖拽的唯一剩余改动是 0.8.89 加的「被拖卡跟随指针」（`overHtml` 里 `setOffsetY(clientY - startY)`），现已移除 → 拖拽路径与 0.8.88 完全一致。`probe 151/151`。若仍不行，下一步请用户在「设置→皮肤管理」关掉女仆皮肤对照。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.100`').join('最新 `0.8.101`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
