// A tap still uses the normal button click. Crossing the threshold starts a single drag.
export function enableDrag(
  main: HTMLElement,
  drop: (value: number, to: number | null) => void,
  invalid: (locked: boolean) => void,
  preview: (value?: number, slot?: number) => void,
) {
  type Gesture = { id: number; x: number; y: number; source: HTMLElement; value: number; ghost?: HTMLElement }
  let gesture: Gesture | undefined
  let suppressUntil = 0
  function targetAt(e: PointerEvent) {
    const el = document.elementFromPoint(e.clientX, e.clientY)
    const slot = el?.closest<HTMLElement>('.cell:not([data-locked])')
    if (slot) return slot
    return gesture?.source.classList.contains('cell') ? el?.closest<HTMLElement>('.rack,.return') : null
  }
  function cancel() {
    if (!gesture) return
    if (gesture.ghost) {
      suppressUntil = performance.now() + 500
      preview()
    }
    gesture.ghost?.remove()
    gesture.source.classList.remove('lifting')
    main
      .querySelectorAll('.drop-target,.droppable')
      .forEach((el) => el.classList.remove('drop-target', 'droppable'))
    gesture = undefined
  }
  main.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || gesture) return
    suppressUntil = 0
    const source = (e.target as Element).closest<HTMLElement>('[data-value]')
    if (!source || source.hasAttribute('data-locked') || source.closest('[inert]')) return
    gesture = { source, id: e.pointerId, x: e.clientX, y: e.clientY, value: Number(source.dataset.value) }
    source.setPointerCapture(e.pointerId)
  })
  main.addEventListener('pointermove', (e) => {
    const g = gesture
    if (!g || g.id !== e.pointerId) return
    if (!g.ghost) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 8) return
      const ghost = document.createElement('div')
      ghost.className = 'drag-ghost'
      ghost.textContent = String(g.value)
      ghost.setAttribute('aria-hidden', 'true')
      document.body.append(ghost)
      g.ghost = ghost
      g.source.classList.add('lifting')
      main.querySelectorAll('.cell:not([data-locked])').forEach((el) => {
        if (el !== g.source) el.classList.add('droppable')
      })
      if (g.source.classList.contains('cell')) main.querySelector('.rack')?.classList.add('droppable')
    }
    g.ghost.style.left = e.clientX + 'px'
    g.ghost.style.top = e.clientY + 'px'
    main.querySelector('.drop-target')?.classList.remove('drop-target')
    const target = targetAt(e)
    if (target && target !== g.source) target.classList.add('drop-target')
    if (target && target !== g.source && target.classList.contains('cell'))
      preview(g.value, Number(target.dataset.act!.slice(5)))
    else preview()
  })
  main.addEventListener('pointerup', (e) => {
    const g = gesture
    if (!g || g.id !== e.pointerId) return
    const target = targetAt(e)
    cancel()
    if (!g.ghost) return
    e.preventDefault()
    if (target && target !== g.source)
      drop(g.value, target.classList.contains('cell') ? Number(target.dataset.act!.slice(5)) : null)
    else if (!target) invalid(!!document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-locked]'))
  })
  main.addEventListener(
    'click',
    (e) => {
      if (performance.now() < suppressUntil && e.detail > 0) {
        e.preventDefault()
        e.stopPropagation()
      }
    },
    true,
  )
  const interrupt = (e: PointerEvent) => {
    if (gesture?.id === e.pointerId) cancel()
  }
  main.addEventListener('pointercancel', interrupt)
  main.addEventListener('lostpointercapture', interrupt)
  window.addEventListener('blur', cancel)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cancel()
  })
  return cancel
}
