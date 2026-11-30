import fs from 'node:fs'
const f = 'src/client/DebugPanel.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const start = lines.findIndex(line => line.includes('const text = ['))
const finishedAt = lines.findIndex(line => line.includes('`finished(${finished.size})'))
if (start < 0 || finishedAt < 0) throw new Error('panel head not found')
const head = [
  '  const text = [',
  "    `build: ${t('global.searchPlaceholder')}`,",
  "    `viewing: ${props.viewing ?? 'none'}`,",
]
lines.splice(start, finishedAt - start, ...head)
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('面板头部已重建')
