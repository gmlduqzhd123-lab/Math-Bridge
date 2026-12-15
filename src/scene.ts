let context: AudioContext | undefined
export function tone(success = false) {
  try {
    context ??= new AudioContext()
    const audio = context
    void audio.resume().catch(() => {})
    const notes = success ? [523, 659, 784, 1046] : [659]
    notes.forEach((f, i) => {
      const start = audio.currentTime + i * 0.107
      const oscillator = audio.createOscillator()
      const volume = audio.createGain()
      oscillator.frequency.value = f
      oscillator.connect(volume).connect(audio.destination)
      volume.gain.setValueAtTime(0.001, start)
      volume.gain.exponentialRampToValueAtTime(0.07, start + 0.012)
      volume.gain.exponentialRampToValueAtTime(0.001, start + (success ? 0.28 : 0.12))
      oscillator.start(start)
      oscillator.stop(start + 0.3)
    })
  } catch {
    /* Audio is optional. */
  }
}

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
