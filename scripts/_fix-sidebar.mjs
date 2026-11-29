import fs from 'node:fs'
const f = 'src/client/SidebarQueue.tsx'
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/)
// 1) 删掉残留的 "])"
const stray = lines.findIndex(line => line.trim() === '])')
if (stray >= 0) { lines.splice(stray, 1); console.log('删除残留 ]) 行', stray + 1) }
// 2) 清理函数补上 scroll 监听移除
for (let i = 0; i < lines.length; i += 1) {
  if (lines[i].includes("return () => { list.removeEventListener('wheel', onWheel) }")) {
    lines[i] = `    return () => {
      list.removeEventListener('wheel', onWheel)
      list.removeEventListener('scroll', onScroll)
    }`
  }
}
fs.writeFileSync(f, lines.join('\n'), 'utf8')
