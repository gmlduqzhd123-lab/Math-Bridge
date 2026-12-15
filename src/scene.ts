export function crossing(arrive: () => void, finish: () => void, quick = false, reunion = false) {
  const pace = quick ? 0.53 : 1
  const a = setTimeout(arrive, 1650 * pace)
  const b = setTimeout(finish, (reunion ? 3250 : 2150) * pace)
  return () => {
    clearTimeout(a)
    clearTimeout(b)
  }
}
export function handleImageFailure(e: Event) {
  const img = e.target
  if (!(img instanceof HTMLImageElement)) return
  img.hidden = true
  if (img.classList.contains('forest')) img.parentElement?.classList.add('no-forest')
  if (img.closest('.otter')) (img.nextElementSibling as HTMLElement).hidden = false
}
