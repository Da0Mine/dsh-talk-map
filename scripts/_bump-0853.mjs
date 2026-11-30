import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b852 · ').join('b853 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.53'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.52`').join('最新 `0.8.53`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.53`：b852 的日志给出关键矛盾——菜单侧 `mark finished=true manual=true total=532`，可面板仍显示 `finished(531)`、`manual(0)`。写入成功、读取侧看不到，说明**写入与读取不在同一份状态上**。三处改动收口：① 所有可变状态（finished/interrupted/history/manualUnread/readOverride/markedEpoch/markedView/viewedAt）、监听器集合、revision 全部挂到 `globalThis.__talkMapActivitySets`，模块被求值两次也共享同一份；② 每个实例一个 `ACTIVITY_INSTANCE` 标签，面板显示 `instance: …`、菜单日志带 `inst=…`，一眼可判别是否两个实例；③ 释放路径全部打点：`release run/blocked`、`release readElsewhere|cameBackToIt`、`release acknowledge`、`release forget`，谁清掉的会自己说出名字。调试日志模块抽成 `debug-log.ts` 避免 DebugPanel ↔ session-activity 的循环引用。离线 `?queue=1` 复测：`instance: dleb` 两侧一致，`mark finished=true manual=true total=1`，面板 `manual(1): s6`、`rows` 出现 `s6 → done`；两个 unread 单测与 probe 151/151 同绿。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
