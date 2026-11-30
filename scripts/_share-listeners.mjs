import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

// 订阅者与 revision 也要共享，否则 A 实例改状态、B 实例的监听器不会被通知
if (!t.includes('listeners: Set<() => void>')) {
  t = t.replace(
    `  viewedAt: Map<string, number>
}`,
    `  viewedAt: Map<string, number>
  listeners: Set<() => void>
  revision: number
}`,
  )
  t = t.replace(
    `  viewedAt: new Map<string, number>(),
}`,
    `  viewedAt: new Map<string, number>(),
  listeners: new Set<() => void>(),
  revision: 0,
}`,
  )
  t = t.replace('const listenerSet = new Set<() => void>()', 'const listenerSet = shared.listeners')
  t = t.replace('let revision = 0\n', '')
  t = t.replace('  revision += 1\n', '  shared.revision += 1\n')
  t = t.replace('  revision(): number {\n    return revision\n  },', '  revision(): number {\n    return shared.revision\n  },')
  fs.writeFileSync(f, t, 'utf8')
  console.log('监听器与 revision 已共享')
}
