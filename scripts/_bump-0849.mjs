import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b848 · ').join('b849 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.49'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.48`').join('最新 `0.8.49`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.49`：调试面板第一行加**构建戳**（复用 i18n 的 `global.searchPlaceholder` 前缀，如 `build: b849 · …`）——先确认"用户到底加载的是哪个包"，再谈行为。起因：0.8.48 已把 `shownAgain` 那条规则删掉（bundle 里 grep `shownAgain` = 0 命中），但用户反馈依旧；最可能是页面仍跑着 0.8.47 的模块图（client 模块在启动时注册进聚合地址，热加载不一定替换已注册 factory）。离线复测（`?queue=1`，b848）：面板打印 `build: b848`；对 recent 无灯卡 `s6` 点标为未读 → `finished(1): s6`、`manual(1): s6`、`rows(4)` 出现 `s6 → done`。probe 151/151。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
