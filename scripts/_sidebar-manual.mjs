import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
const at = lines.findIndex(line => line.trim().startsWith('limit: MAX_RECENT_TASKS,'))
if (at < 0) throw new Error('limit line missing')
if (!lines.slice(at, at + 2).join('\n').includes('manualOrder')) {
  const indent = (lines[at].match(/^\s*/) ?? [''])[0]
  lines.splice(at + 1, 0, `${indent}manualOrder: [...queueOrder],`)
  fs.writeFileSync(f, lines.join('\n'), 'utf8')
  console.log('SidebarQueue: manualOrder 已补')
}
