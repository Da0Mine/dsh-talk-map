import fs from 'node:fs'
const f = 'src/client/recent-tasks.ts'
let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const before = `  const kept = prefix.length === 0
    ? rows
    : [...prefix, ...rows.filter(row => !floated.has(row.sessionId))]
  return kept.slice(0, input.limit)`
if (!t.includes(before)) throw new Error('slice line not found')
t = t.replace(before, `  const kept = prefix.length === 0
    ? rows
    : [...prefix, ...rows.filter(row => !floated.has(row.sessionId))]
  // The viewed prefix does not eat into the recent-history budget.
  return kept.slice(0, input.limit + prefix.length)`)
fs.writeFileSync(f, t, 'utf8')
console.log('limit adjusted')
