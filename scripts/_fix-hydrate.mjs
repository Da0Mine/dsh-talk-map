import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')
tk = t.replace('function try {', 'function hydrate(): void {')
// 保证末尾有一个受保护的调用
tk = tk.replace(
  /\ntry \{\n  hydrate\(\)\n\} catch \(error\) \{[\s\S]*?\n\}\n/,
  '\n',
)
tk = tk.replace(
  /\nhydrate\(\)\n/,
  '\ntry {\n  hydrate()\n} catch (error) {\n  // Never let a broken stored state stop the plugin from activating.\n  debugLog(\'hydrate failed: \' + String(error).slice(0, 120))\n}\n',
)
fs.writeFileSync(f, tk, 'utf8')
console.log('hydrate 声明与调用已修')
