import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const at = lines.findIndex(line => line.startsWith('let viewSeq = 0'))
if (at < 0) throw new Error('viewSeq missing')
if (!lines.slice(at, at + 3).join('\n').includes('lastViewer')) {
  lines.splice(at + 1, 0, 'let lastViewer: string | undefined')
  fs.writeFileSync(f, lines.join('\n'), 'utf8')
  console.log('lastViewer 已声明（行', at + 2, '）')
}
