import fs from 'node:fs'
const f = 'src/host/routes.ts'
let t = fs.readFileSync(f, 'utf8')

const before = `          try {
            const body = await readJsonBody(request)
            if (runtime.debugLog !== undefined) runtime.debugLog('client-boot', body)
          } catch { /* an unreadable report is still acknowledged */ }`
if (!t.includes(before)) throw new Error('anchor missing')
t = t.replace(
  before,
  `          try {
            const body = await readJsonBody(request)
            if (runtime.debugLog !== undefined) runtime.debugLog('client-boot', body)
            // Also land it on disk: the renderer console is not reachable from the agent side, and
            // "the sidebar disappeared" cannot be debugged without the client's own stack.
            appendClientReport(body)
          } catch { /* an unreadable report is still acknowledged */ }`,
)

if (!t.includes('function appendClientReport(')) {
  const anchor = `/**
 * Title + last-activity per session.`
  if (!t.includes(anchor)) throw new Error('helper anchor missing')
  t = t.replace(
    anchor,
    `/** Append one client report to a bounded temp log (last ~64 KB kept). */
function appendClientReport(body: unknown): void {
  try {
    const file = joinPath(tmpdir(), 'dsh-talk-map-client.log')
    let kept = ''
    try {
      if (statSize(file) > 65536) kept = readTextTail(file, 32768)
    } catch { /* first write */ }
    const line = JSON.stringify({ at: new Date().toISOString(), ...(body as Record<string, unknown>) })
    writeText(file, kept + line + '\\n')
  } catch { /* diagnostics must never break the route */ }
}

${anchor}`,
  )
  // 需要的 node API（该文件已有 mkdir 的 promise 版与 homedir/resolve/sep）
  const importAnchor = `import { homedir } from 'node:os'`
  if (!t.includes('tmpdir')) t = t.replace(importAnchor, `import { homedir, tmpdir } from 'node:os'`)
  const fsImport = `import { mkdir, readFileSync, statSync, writeFileSync } from 'node:fs/promises'`
  t = t.replace(`import { mkdir } from 'node:fs/promises'`, `import { mkdir, readFileSync, statSync, writeFileSync } from 'node:fs'`)
  const pathAnchor = `import { resolve as resolvePath, sep } from 'node:path'`
  t = t.replace(pathAnchor, `import { resolve as resolvePath, join as joinPath, sep } from 'node:path'`)
  // 用同步 API 的薄包装，避免在路由里 await 诊断
  t = t.replace('function appendClientReport(', `const statSize = (file: string): number => statSync(file).size
const readTextTail = (file: string, bytes: number): string => readFileSync(file, 'utf8').slice(-bytes)
const writeText = (file: string, text: string): void => { writeFileSync(file, text, 'utf8') }

function appendClientReport(`)
}
fs.writeFileSync(f, t, 'utf8')
console.log('routes.ts：client-boot 落盘已加')
