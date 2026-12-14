import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b875 · ').join('b876 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.76'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-14 `0.8.76`：**找到"重启了还是不行"的真正阻塞点**——`src/client/index.ts` 的 `attachServices({ ... connection: ctx.connection ... })`。0.3 已无 `connection` 服务，而 cordis 访问未注入服务的成员会**抛错**，这个 throw 发生在实参求值里、被 apply 外层 catch 吞掉，于是 `attachServices` 一次也没跑：`getServices()` 恒 undefined → 队列摘要空（标题回落成 session id、状态灯全无）+ `mapUi.toggle()` 没有 layout 句柄（点按钮没反应）。改：新增 `optionalService(ctx, name)`（try/catch 读取，缺失返回 undefined），`connection` 用它取；晚绑定注入从 `[connection, uiWorkspace]` 改为 `[uiWorkspace]`。同时把 `test/probe.mjs` 的 headless profile 改成按 pid 唯一（旧目录被上次残留 Edge 占用导致 EPERM 误红）。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.75`').join('最新 `0.8.76`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
