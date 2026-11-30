import fs from 'node:fs'
const f = 'src/client/session-activity.ts'
let t = fs.readFileSync(f, 'utf8')

// 落盘失败时自救：裁掉最旧的历史再试一次（500+ 条 mnemon-run 已把配额挤爆）
if (!t.includes('lastPersistError = String(error)')) {
  console.log('persist 结构不符合预期，跳过')
} else {
  t = t.replace(
    `  } catch (error) {
    lastPersistError = String(error).slice(0, 160)
  }
}`,
    `  } catch (error) {
    lastPersistError = String(error).slice(0, 160)
    // Quota relief: keep only the newest slice of the history and try once more. Without this a
    // full store silently froze every future write (and, before the reorder, every publish too).
    try {
      const newest = [...history.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60)
      history.clear()
      for (const [id, at] of newest) history.set(id, at)
      if (finished.size > 120) {
        const kept = [...finished].slice(-120)
        finished.clear()
        for (const id of kept) finished.add(id)
      }
      persistUnsafe()
      lastPersistError = undefined
    } catch {
      /* still full: stay in memory only */
    }
  }
}`,
  )
  fs.writeFileSync(f, t, 'utf8')
  console.log('加配额自救')
}
