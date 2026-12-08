import fs from 'node:fs'
const f = 'src/client/MapCanvas.tsx'
let t = fs.readFileSync(f, 'utf8')

// 折叠进堆叠格子的卡片：不再进 React Flow 的节点模型。
// 它们本来就是 hidden（不渲染），现在连模型都不建 —— 大板子上成千次的 data 构造/依赖比较都省掉。
t = t.replace(
  `      .map(([cardId, card]) => {
        const summary = sessions.byId[card.sessionId]`,
  `      .filter(([cardId]) => !foldedSet.has(cardId))
      .map(([cardId, card]) => {
        const summary = sessions.byId[card.sessionId]`,
)
t = t.replace(
  `          // Cards folded into the stack cell stay in the model (their edges and
          // selection survive) but must not paint over the grid.
          hidden: foldedSet.has(cardId),
`,
  `          // Cards folded into the stack cell are not in the model at all any more: they are
          // rebuilt the moment the folder grows or its stack drawer is opened.
`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('折叠卡片不再进入节点模型')
