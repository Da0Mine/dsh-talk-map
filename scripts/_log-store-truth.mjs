import fs from 'node:fs'
const f = 'src/client/rail-menu.tsx'
let t = fs.readFileSync(f, 'utf8')

// 在点击处理里把"写之后的存储真值"打进日志：区分"存储拒了"与"面板快照旧"
const old = [
  "        const alreadyDone = props.target.unread === true || sessionActivity.isFinished(target)",
  "        debugLog(`menu unread target=${target.slice(0, 10)} unread=${props.target.unread === true} done=${alreadyDone}`)",
].join('\n')
const fresh = [
  "        const alreadyDone = props.target.unread === true || sessionActivity.isFinished(target)",
  "        debugLog(`menu unread target=${target.slice(0, 10)} unread=${props.target.unread === true} done=${alreadyDone}`)",
  '        // After the mutation, log the store truth itself: if these are true while the panel still',
  '        // shows manual(0), the panel subscription is the broken half, not the store.',
  '        const reportStore = (phase: string): void => {',
  '          debugLog(`  ${phase} finished=${sessionActivity.isFinished(target)} manual=${sessionActivity.manualSnapshot().has(target)} total=${sessionActivity.getSnapshot().size}`)',
  '        }',
].join('\n')
if (!t.includes(old)) throw new Error('log anchor missing')
t = t.replace(old, fresh)

t = t.replace(
  `        if (alreadyDone) {
          sessionActivity.acknowledge(target)
          flash(t('menu.markAllReadDone'))
        } else {
          sessionActivity.markFinished(target)
          flash(sessionActivity.isFinished(target) ? t('menu.markedUnread') : t('menu.markFailed'))
        }`,
  `        if (alreadyDone) {
          sessionActivity.acknowledge(target)
          reportStore('ack')
          flash(t('menu.markAllReadDone'))
        } else {
          sessionActivity.markFinished(target)
          reportStore('mark')
          flash(sessionActivity.isFinished(target) ? t('menu.markedUnread') : t('menu.markFailed'))
        }`,
)
fs.writeFileSync(f, t, 'utf8')
console.log('菜单日志已加存储真值')
