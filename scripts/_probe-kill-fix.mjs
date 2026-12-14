import fs from 'node:fs'
const f = 'test/probe.mjs'
let t = fs.readFileSync(f, 'utf8')
const bad = t.indexOf("const out = execFileSync('powershell.exe'")
const end = t.indexOf('void out', bad)
if (bad < 0 || end < 0) throw new Error('kill block not found')
const replacement = `const script = "Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*talkmap-edge-profile*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
        execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { stdio: 'ignore', timeout: 20000 })`
t = t.slice(0, bad) + replacement + t.slice(end + 'void out'.length)
fs.writeFileSync(f, t, 'utf8')
console.log('kill 命令已改写为无需转义的版本')
