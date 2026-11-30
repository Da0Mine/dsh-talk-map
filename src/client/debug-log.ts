/**
 * Tiny shared log buffer for the debug panel.
 *
 * Lives in its own module so both the view (DebugPanel) and the model (session-activity) can write
 * to it without an import cycle.
 */
const lines: string[] = []
const listeners = new Set<() => void>()

export function debugLog(text: string): void {
  const stamp = new Date().toISOString().slice(11, 19)
  lines.push(`${stamp} ${text}`)
  if (lines.length > 80) lines.splice(0, lines.length - 80)
  for (const listener of listeners) listener()
}

export function debugTick(): number {
  return lines.length
}

export function debugSubscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function debugLines(): readonly string[] {
  return lines
}
