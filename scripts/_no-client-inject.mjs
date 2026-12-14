import fs from 'node:fs'
// 1) 去掉客户端模块依赖：0.3 的 loader 里 inject 指的是「客户端模块 id」，
//    留空最安全（服务顺序由 export const inject 负责）。
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.dsh.client.inject = []
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
console.log('dsh.client.inject → []')

// 2) 去掉注入全局 CSS 的「隐藏远程入口」副作用（0.3 里这段是唯一会动宿主 DOM 的地方）
const f = 'src/client/index.ts'
let t = fs.readFileSync(f, 'utf8')
if (t.includes('    installRemoteEntryHiding()')) {
  t = t.replace('    installRemoteEntryHiding()', '    // installRemoteEntryHiding() 关闭：0.3 里不再改动宿主 DOM')
  t = t.replace(`import { RemoteControlPanel, installRemoteEntryHiding } from './RemoteEntry.tsx'`, `import { RemoteControlPanel } from './RemoteEntry.tsx'`)
  fs.writeFileSync(f, t, 'utf8')
  console.log('已停用 installRemoteEntryHiding')
}
