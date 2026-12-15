import fs from 'node:fs'
const i18n = 'src/client/i18n.ts'
let t = fs.readFileSync(i18n, 'utf8')
t = t.split('b895 · ').join('b896 · ')
fs.writeFileSync(i18n, t, 'utf8')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
pkg.version = '0.8.96'
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
const entry = [
  '- 2026-12-15 `0.8.96`：**重命名无效的根因**：地图卡右键（`RenameDialog`）与侧栏卡右键（`rail-menu`）都还在用 0.2 的 `connection.rpc.call(\'/api\', \'session/rename\' | \'workspace/rename\')`；0.3 客户端不再向插件提供 `connection` 服务（`connectionService()` 恒为 undefined），通道失效。0.3 官方做法（读了 `dsh-client-ui-workspace/src/client/index.ts` 与客户端 API catalog）：会话 `sessions.using(id, {source:\'workspaceOperation\'}, ref => ref.binding.session.rename(title))`，工作区 `workspaces.rename(workspaceId, title)`。新增 `src/client/renames.ts`（renameSessionTitle / renameWorkspaceTitle / promptSession / createSessionViaService / createWorkspaceViaService / deleteWorkspaceViaService，均先走注入的 `sessions`/`workspaces` 服务，旧 RPC 只留兜底），`RenameDialog` 与 `rail-menu` 改用它，`RenameTarget` 类型从 `{sessionId}` 修正为 `{kind,id}`（此前运行期字段与类型不符）。同时排查同一条死通道上的其它按钮：置顶/归档 → `workspaces.pinSession/unpinSession/archiveSession`；新建工作区 → `workspaces.create`；新建会话/首条消息 → `sessions.create` + `binding.session.prompt`；删除工作区 → `workspaces.delete`；`session/delete` 在 0.3 无公开接口 → 删除工作区时的回退改为归档。`probe 151/151`。',
].join('\n')
let p = fs.readFileSync('PROGRESS.md', 'utf8')
p = p.split('最新 `0.8.95`').join('最新 `0.8.96`')
p = p.replace('## 已完成\n\n', '## 已完成\n\n' + entry + '\n')
fs.writeFileSync('PROGRESS.md', p, 'utf8')
console.log('bumped', pkg.version)
