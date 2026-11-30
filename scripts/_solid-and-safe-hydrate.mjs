import fs from 'node:fs'

// 1) 模块求值阶段不要碰存储：hydrate 里那次 persist 一旦在宿主启动早期抛错，
//    整个插件条目会激活失败 —— 表现就是队列和跳转按钮一起消失。
{
  const f = 'src/client/session-activity.ts'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  publish()
  if (cleaned) persist()
}`,
    `  publish()
  // Deliberately no persist() here: writing storage during module evaluation can throw in the
  // host's early boot and take the whole plugin entry down with it. The next real mutation saves,
  // and persistUnsafe() prunes the same ids anyway.
  if (cleaned) debugLog('cleaned subagent leftovers (unsaved)')
}`,
  )
  t = t.replace(
    `hydrate()`,
    `try {
  hydrate()
} catch (error) {
  // Never let a broken stored state stop the plugin from activating.
  debugLog('hydrate failed: ' + String(error).slice(0, 120))
}`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('hydrate 不再写盘且异常不外抛')
}

// 2) 地图内层侧栏去掉液态玻璃，改纯色
{
  const f = 'src/client/talk-map.module.css'
  let t = fs.readFileSync(f, 'utf8')
  t = t.replace(
    `  background: var(--dsw-alias-bg-elevated, rgba(18, 20, 26, 0.94));
  border-right: 1px solid var(--dsw-alias-border-secondary);
  box-shadow: 6px 0 26px rgba(0, 0, 0, 0.32);
  backdrop-filter: blur(10px);`,
    `  /* Solid fill on request: the frosted panel cost a full-screen blur every frame. */
  background: var(--dsw-alias-bg-elevated, #14161c);
  border-right: 1px solid var(--dsw-alias-border-secondary);
  box-shadow: 6px 0 26px rgba(0, 0, 0, 0.32);`,
  )
  // 收起时的拉手也一并纯色
  t = t.replace(
    `  /* Frosted glass: the canvas behind is dark, so a solid chip disappeared into it. */
  background: color-mix(in oklab, var(--dsw-alias-bg-elevated, #14161c) 52%, transparent);
  backdrop-filter: blur(16px) saturate(1.5);
  -webkit-backdrop-filter: blur(16px) saturate(1.5);`,
    `  background: var(--dsw-alias-bg-elevated, #14161c);`,
  )
  // 粘性栏头的半透明 + 模糊
  t = t.replace(
    `  background: color-mix(in srgb, var(--dsw-alias-bg-base, #17181c) 82%, transparent);
  backdrop-filter: blur(6px);`,
    `  background: var(--dsw-alias-bg-base, #17181c);`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('侧栏/拉手/栏头改为纯色')
}
