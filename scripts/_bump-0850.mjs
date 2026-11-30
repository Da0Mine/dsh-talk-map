import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b849 · ').join('b850 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.50'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.49`').join('最新 `0.8.50`')
const entry = [
  '## 已完成',
  '',
  '- 2026-11-30 `0.8.50`：面板 `build: b849` 证明用户确实在新包上，但点标为未读后 `manual(0)`、`finished(524)` 都没动——这说明**状态改了但订阅方收到的是旧快照**。真因：`markFinished` 里是 `persist(); publish()`，而 `persist()` 会 `localStorage.setItem`；用户的 `finished` 已积到 524 条（含大量 `mnemon-run` 子代理 id），写入超配额直接 throw，publish 永不执行 → 内存里有标记、界面和面板全是旧快照。改法：① `persist()` 永不抛出（内部 try/catch，记 `lastPersistError`）；② `markFinished` / `acknowledge` 改为 **publish 在前、落盘在后**；③ 落盘失败时自救（history 裁到 60 条、finished 裁到 120 条再试一次）；④ 面板新增 `storageError:` 一行。probe 151/151、`unread-lazy` 通过、离线 `?queue=1` 标记链路仍正常。',
].join('\n')
p = p.replace('## 已完成', entry)
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
