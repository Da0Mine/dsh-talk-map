import fs from 'node:fs'

// DebugPanel：改用共享日志模块
{
  const f = 'src/client/DebugPanel.tsx'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    /\/\*\*[\s\S]*?\*\/\n/,
    `/**\n * Temporary diagnostic overlay for the sidebar queue: prints the resolved viewer, the three sets\n * the lamp depends on, every row's lamp and a log of who touched the store.\n * Removed once the unread marking is confirmed in the live app.\n */\n`,
  )
  // 删掉本地 buffer，改从 debug-log 取
  t = t.replace(
    /const lines: string\[\] = \[\]\nconst listeners = new Set<\(\) => void>\(\)\n\nexport function debugLog[\s\S]*?\n}\n\nfunction subscribe[\s\S]*?\n}\n\nconst EMPTY: readonly string\[\] = \[\]\n/,
    '',
  )
  if (!t.includes("from './debug-log.ts'")) {
    t = t.replace(
      `import { t } from './i18n.ts'`,
      `import { debugLines, debugSubscribe, debugTick } from './debug-log.ts'\nimport { t } from './i18n.ts'`,
    )
  }
  t = t.replace(
    `  const snapshot = useSyncExternalStore(subscribe, () => lines.length)`,
    `  useSyncExternalStore(debugSubscribe, debugTick)`,
  )
  t = t.replace(/^  \.\.\.lines\.slice\(-24\),$/m, '    ...debugLines().slice(-24),')
  t = t.replace(/^    \.\.\.lines\.slice\(-24\),$/m, '    ...debugLines().slice(-24),')
  t = t.replace(/\n  useEffect\(\(\) => \{ setCopied\(false\) \}, \[snapshot\]\)\n/, '\n')
  t = t.replace(/export \{ EMPTY \}\n/, '')
  fs.writeFileSync(f, t, 'utf8')
  console.log('DebugPanel: 用共享日志')
}

// 其它文件从 debug-log 取 debugLog
for (const f of ['src/client/rail-menu.tsx', 'src/client/SidebarQueue.tsx']) {
  let t = fs.readFileSync(f, 'utf8')
  const before = t
  t = t.replace(
    `import { DebugPanel, debugLog } from './DebugPanel.tsx'`,
    `import { DebugPanel } from './DebugPanel.tsx'\nimport { debugLog } from './debug-log.ts'`,
  )
  t = t.replace(
    `import { debugLog } from './DebugPanel.tsx'`,
    `import { debugLog } from './debug-log.ts'`,
  )
  if (t !== before) {
    fs.writeFileSync(f, t, 'utf8')
    console.log(f, ': import 改到 debug-log')
  }
}
