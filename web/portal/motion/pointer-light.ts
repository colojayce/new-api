const LIT_SURFACES = '.portal-tile, .portal-node'

/** Tells the surface under the pointer where to draw its light (see CSS). */
export function trackPointerLight(): () => void {
  const update = (event: PointerEvent) => {
    if (!(event.target instanceof Element)) return
    const surface = event.target.closest<HTMLElement>(LIT_SURFACES)
    if (!surface) return
    const box = surface.getBoundingClientRect()
    surface.style.setProperty('--light-x', `${event.clientX - box.left}px`)
    surface.style.setProperty('--light-y', `${event.clientY - box.top}px`)
  }
  window.addEventListener('pointermove', update, { passive: true })
  return () => window.removeEventListener('pointermove', update)
}
