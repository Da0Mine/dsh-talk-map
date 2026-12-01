/**
 * "The user is moving something right now."
 *
 * Background work (auto-sync creating cards, preview warm-up reads) causes a React commit; doing
 * that in the middle of a pan or drag is what makes the first seconds after opening the map feel
 * sticky. Those jobs ask this and defer instead of competing with the gesture.
 */
let lastInteractionAt = 0

export function noteInteraction(): void {
  lastInteractionAt = Date.now()
}

/** True while a gesture is in flight, or shortly after one ended. */
export function isInteracting(windowMs = 500): boolean {
  return Date.now() - lastInteractionAt < windowMs
}

// Listening globally means every pan, card drag and scroll counts without each component having to
// remember to report it. Passive listeners, no allocation per event.
if (typeof window !== 'undefined') {
  const note = (): void => { lastInteractionAt = Date.now() }
  window.addEventListener('pointerdown', note, { passive: true, capture: true })
  window.addEventListener('pointermove', note, { passive: true, capture: true })
  window.addEventListener('wheel', note, { passive: true, capture: true })
  window.addEventListener('keydown', note, { passive: true, capture: true })
}
