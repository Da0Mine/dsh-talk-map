import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')

// 撤掉 0.8.68 的分页挂载：用户反馈没改善，而且卡片一张张出现
const start = t.indexOf('  /**\n   * Boot budget:')
const end = t.indexOf('  const nodes = isSelecting && frozenRef.current !== null ? frozenRef.current.nodes : bootNodes')
if (start < 0 || end < 0) throw new Error('paging block not found')
t = t.slice(0, start) + '  const nodes = isSelecting && frozenRef.current !== null ? frozenRef.current.nodes : liveNodes' + t.slice(end + '  const nodes = isSelecting && frozenRef.current !== null ? frozenRef.current.nodes : bootNodes'.length)
fs.writeFileSync(f, t, 'utf8')
console.log('分页挂载已撤除')
