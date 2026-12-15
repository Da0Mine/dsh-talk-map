import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const write = (f, t) => { fs.writeFileSync(f, t, 'utf8'); console.log('patched', f) }

{
  const f = 'src/client/MapCanvas.tsx'
  let t = read(f)
  t = t.replace(`import { callRpc, fetchSearchContext, fetchSessionHits, searchSessions, type ContentHit } from './rpc.ts'`,
    `import { fetchSearchContext, fetchSessionHits, searchSessions, type ContentHit } from './rpc.ts'`)
  write(f, t)
}
{
  const f = 'src/client/RenameDialog.tsx'
  let t = read(f)
  t = t.replace(`      console.error('[dsh-talk-map] rename failed:', cause)
      setError(t('rename.failed'))`, `      console.error('[dsh-talk-map] rename failed:', cause)
      const message = cause instanceof Error ? cause.message : ''
      setError(message === '' ? t('rename.failed') : message)`)
  write(f, t)
}
