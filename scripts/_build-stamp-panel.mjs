import fs from 'node:fs'

// 面板显示构建戳：一眼判断用户加载的是不是最新包
{
  const f = 'src/client/DebugPanel.tsx'
  let t = fs.readFileSync(f, 'utf8')
  if (!t.includes("t('global.searchPlaceholder')")) {
    t = t.replace(
      `import { sessionActivity } from './session-activity.ts'`,
      `import { t } from './i18n.ts'\nimport { sessionActivity } from './session-activity.ts'`,
    )
    t = t.replace(
      `    \`viewing: \${props.viewing ?? 'none'}\`,`,
      `    // Build stamp first: the very first question when "it still does nothing" is whether the`,
      `    // running page is actually on this bundle.`,
      `    \`build: \${t('global.searchPlaceholder')}\`,`,
      `    \`viewing: \${props.viewing ?? 'none'}\`,`,
    )
    fs.writeFileSync(f, t, 'utf8')
    console.log('面板加构建戳')
  }
}
