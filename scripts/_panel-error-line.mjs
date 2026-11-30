import fs from 'node:fs'

// 面板显示存储错误
{
  const f = 'src/client/DebugPanel.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes('lastError')) {
    t = t.replace(
      "    `forcedRead(${forced.size}): ${[...forced].map(id => id.slice(0, 10)).join(' ') || '-'}`,",
      "    `forcedRead(${forced.size}): ${[...forced].map(id => id.slice(0, 10)).join(' ') || '-'}`,\n    `storageError: ${sessionActivity.lastError() ?? '-'}`,",
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('面板加 storageError')
  }
}
