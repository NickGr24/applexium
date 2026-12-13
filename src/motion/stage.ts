/**
 * "A move the visitor is watching is playing right now."
 *
 * Some work stalls the main thread for a few frames however it is scheduled:
 * creating a WebGL context is the one on this site (measured 2026-12-13 in
 * real Chrome: a 79ms task, most of it synchronous round trips to the GPU
 * process). `requestIdleCallback` does not protect a tween from it — there is
 * an idle slice between every two frames — so on a fast connection the hero's
 * sky used to start in the middle of the corridor's arrival and the camera
 * visibly caught.
 *
 * A move that must not be interrupted takes a hold for its duration
 * (`holdStage()` returns its release); deferrable work asks `whenStageFree`.
 * Today: `Corridor`'s arrival holds, `SceneSlot` waits.
 */
let holds = 0
const waiting = new Set<() => void>()

/** Hold the stage; call the returned function when the move is over. Safe to
 * call the release more than once. */
export function holdStage(): () => void {
  holds++
  let released = false
  return () => {
    if (released) return
    released = true
    holds--
    if (holds > 0) return
    const run = [...waiting]
    waiting.clear()
    for (const fn of run) fn()
  }
}

/** Run `fn` now if nothing holds the stage, otherwise as soon as it is free.
 * Returns a cancel. */
export function whenStageFree(fn: () => void): () => void {
  if (holds === 0) {
    fn()
    return () => {}
  }
  waiting.add(fn)
  return () => {
    waiting.delete(fn)
  }
}
