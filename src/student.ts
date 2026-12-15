// Capture positions before rebuilding the board. Animate only the numerals so taps
// and focus always follow the final positions, even during a quick second move.
export function rememberTiles(root: HTMLElement) {
  const old = new Map<string, DOMRect>()
  for (const el of root.querySelectorAll<HTMLElement>('.cell[data-value],.tile[data-value]')) {
    old.set(el.dataset.value!, el.getBoundingClientRect())
  }
  return () => {
    for (const el of root.querySelectorAll<HTMLElement>('.cell[data-value],.tile[data-value]')) {
      const before = old.get(el.dataset.value!)
      if (!before) continue
      const now = el.getBoundingClientRect()
      const dx = before.left + before.width / 2 - now.left - now.width / 2
      const dy = before.top + before.height / 2 - now.top - now.height / 2
      if (Math.hypot(dx, dy) < 16) continue
      const face = el.querySelector('span') || el
      if (face === el) continue
      face.animate?.(
        [
          { translate: `${dx}px ${dy}px`, opacity: 0.48 },
          { translate: '0 0', opacity: 1 },
        ],
        { duration: 205, easing: 'ease-out' },
      )
    }
  }
}

export function followSelection(root: HTMLElement) {
  const target = root.querySelector('.selected,.aimed')
  const head = root.querySelector<SVGElement>('.otter .look')
  if (!head || !target) return
  const p = target.getBoundingClientRect(),
    q = head.getBoundingClientRect()
  const angle = Math.atan2(p.y + p.height / 2 - q.y - q.height / 2, p.x + p.width / 2 - q.x - q.width / 2)
  head.style.rotate = Math.max(-9, Math.min(13, angle * 10)) + 'deg'
}
