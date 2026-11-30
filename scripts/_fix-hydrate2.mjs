import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

// 1) 声明被误改回 try
t = t.replace('function try {', 'function hydrate(): void {')

// 2) 去掉残留的半截守卫块（重复的 hydrate 调用）
t = t.replace(
  /\ntry \{\n  hydrate\(\)\n\} catch \(error\) \{[\s\S]*?\n  debugLog\('hydrate failed: ' \+ String\(error\)\.slice\(0, 120\)\)\n\}\n/g,
  '\n',
)
// 3) 末尾唯一的 hydrate() 调用包上 try/catch
const lines = t.split(/\r?\n/)
let lastCall = -1
for (let i = lines.length - 1; i >= 0; i -= 1) {
  if (lines[i].trim() === 'hydrate()') { lastCall = i; break }
}
if (lastCall < 0) throw new Error('hydrate call not found')
lines[lastCall] = [
  'try {',
  '  hydrate()',
  '} catch (error) {',
  '  // Never let a broken stored state stop the plugin from activating.',
  "  debugLog('hydrate failed: ' + String(error).slice(0, 120))",
  '}',
].join('\n')
fs.writeFileSync(f, lines.join('\n'), 'utf8')
console.log('hydrate 已修，调用行', lastCall + 1)
