import fs from 'node:fs'

const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b871 · ').join('b872 · ')
fs.writeFileSync(i18n, t, 'utf8')

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.72'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

const entry = [
  '- 2026-12-14 `0.8.72`：**适配 DSH 0.3.0-rc.2**。宿主从 0.2.x 升到 0.3.0-rc.2 后插件整块失效，`cordis_inspect` 的 Slots 树显示 `dsh-talk-map` 在 `sidebar.footer.action` 的 occupant 是 `active: false`（三个注册点全灭）。两处根因：① `package.json` 的 `dsh.client.inject` 指向 `@deepseek-ai/dsh-client-runtime`，该包在 0.3 已被移除 → 客户端模块永远不满足加载条件；改为 `@deepseek-ai/dsh-client-ui-slots`。② `src/client/index.ts` 的 `export const inject` 里有 `connection`，0.3 客户端已无此服务（`cordis_inspect` 查 `connection` 报 no catalogued Service）→ 注入永不满足；改为 `[slots, sessions, workspaces]`，并给 `callRpc` 加同源 HTTP 兜底（`POST /api/<endpoint>`，`{ args: { request } }`），没有连接句柄时也能调宿主端点。`probe 151/151`。**需要重启 DSH 才生效**（client bundle 在启动时注册）。',
].join('\n')

let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.71`').join('最新 `0.8.72`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
