import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

// 把状态挂到 globalThis：即便模块被求值两次（不同模块注册表/两次 load），所有副本看到的也是同一份集合。
if (!t.includes('__talkMapActivitySets')) {
  const anchor = 'const finished = new Set<string>()'
  if (!t.includes(anchor)) throw new Error('finished declaration missing')
  const head = [
    '/**',
    ' * All mutable state lives on globalThis. If the bundle is ever evaluated twice (two module',
    ' * registries, a stale copy still mounted), a module-local Set would give each copy its own',
    ' * store: the menu would mutate one while the panel and the list read the other.',
    ' */',
    'interface ActivitySets {',
    '  finished: Set<string>',
    '  interrupted: Set<string>',
    '  history: Map<string, number>',
    '  manualUnread: Set<string>',
    '  readOverride: Set<string>',
    '  markedEpoch: Map<string, number>',
    '  markedView: Map<string, number>',
    '  viewedAt: Map<string, number>',
    '}',
    "const sharedKey = '__talkMapActivitySets'",
    'const globalStore = globalThis as unknown as Record<string, ActivitySets | undefined>',
    'const shared: ActivitySets = globalStore[sharedKey] ?? {',
    '  finished: new Set<string>(),',
    '  interrupted: new Set<string>(),',
    '  history: new Map<string, number>(),',
    '  manualUnread: new Set<string>(),',
    '  readOverride: new Set<string>(),',
    '  markedEpoch: new Map<string, number>(),',
    '  markedView: new Map<string, number>(),',
    '  viewedAt: new Map<string, number>(),',
    '}',
    'globalStore[sharedKey] = shared',
    '/** Instance tag: printed in the log so two copies would be visible at a glance. */',
    "export const ACTIVITY_INSTANCE = Math.random().toString(36).slice(2, 6)",
    'const finished = shared.finished',
  ].join('\n')
  t = t.replace(anchor, head)

  // 其余集合改为共享实例（原声明行整行替换）
  t = t.replace('const history = new Map<string, number>()', 'const history = shared.history')
  t = t.replace('const interrupted = new Set<string>()', 'const interrupted = shared.interrupted')
  t = t.replace('const markedEpoch = new Map<string, number>()', 'const markedEpoch = shared.markedEpoch')
  t = t.replace('const manualUnread = new Set<string>()', 'const manualUnread = shared.manualUnread')
  t = t.replace('const readOverride = new Set<string>()', 'const readOverride = shared.readOverride')
  t = t.replace('const viewedAt = new Map<string, number>()', 'const viewedAt = shared.viewedAt')
  t = t.replace('const markedView = new Map<string, number>()', 'const markedView = shared.markedView')
  fs.writeFileSync(f, t, 'utf8')
  console.log('状态已挂到 globalThis')
}
