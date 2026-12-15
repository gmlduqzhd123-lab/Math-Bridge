// Original, short wooden taps and water drops in the same key as the score.
// Notes are [onset in ms, pitch, length in ms, peak, pitch glide in semitones, material].
type Strike = [number, number, number, number, number, 'wood' | 'drop' | 'chime']
const cues = {
  tap: [[0, 445, 73, 0.074, -2, 'wood']],
  pick: [[0, 662, 102, 0.079, 2.1, 'drop']],
  set: [
    [0, 367, 97, 0.083, -2, 'wood'],
    [21, 523, 95, 0.042, -0.34, 'wood'],
  ],
  back: [
    [0, 587, 98, 0.056, -2, 'drop'],
    [47, 392, 96, 0.046, -1, 'wood'],
  ],
  hint: [
    [0, 659.26, 169, 0.063, 0.14, 'chime'],
    [80, 880, 206, 0.054, 0.09, 'chime'],
  ],
  travel: [
    [0, 392, 109, 0.069, 0.2, 'wood'],
    [59, 523.25, 146, 0.058, 0.7, 'drop'],
  ],
  again: [
    [0, 440, 129, 0.049, -0.18, 'wood'],
    [88, 392, 144, 0.047, -0.4, 'wood'],
  ],
  pal: [
    [0, 523.25, 112, 0.062, 4, 'drop'],
    [96, 659.26, 136, 0.056, 3, 'drop'],
  ],
  win: [
    [0, 523.25, 226, 0.075, 0, 'chime'],
    [93, 659.26, 217, 0.067, 0, 'chime'],
    [186, 784, 233, 0.069, 0, 'chime'],
    [292, 1046.5, 365, 0.059, 0, 'chime'],
  ],
  gold: [
    [0, 659.26, 155, 0.064, 0, 'chime'],
    [71, 784, 171, 0.067, 0, 'chime'],
    [143, 1046.5, 222, 0.062, 0, 'chime'],
    [230, 1318.5, 365, 0.043, 0, 'chime'],
  ],
} satisfies Record<string, Strike[]>
export type Cue = keyof typeof cues
export const cueNames = Object.keys(cues) as Cue[]
export const rate = 24000
const bank = new Map<Cue, Float32Array>()
export function samples(name: Cue) {
  const cached = bank.get(name)
  if (cached) return cached
  const strikes: Strike[] = cues[name]
  const sound = new Float32Array(
    Math.ceil((Math.max(...strikes.map(([at, , len]) => at + len)) * rate) / 1000),
  )
  for (const [at, pitch, len, peak, glide, material] of strikes) {
    let phase = 0
    const wood = material === 'wood'
    const start = Math.round((at * rate) / 1000),
      frames = Math.round((len * rate) / 1000)
    for (let i = 0; i < frames; i++) {
      const t = i / rate
      const x = i / frames
      const attack = 1 - Math.exp(-t / (wood ? 0.00075 : 0.0025))
      const decay = Math.exp(-x * (wood ? 5.4 : 3.8)) * (1 - x * x)
      phase += ((2 * Math.PI * pitch) / rate) * 2 ** ((glide * (1 - Math.exp(-t / 0.021))) / 12)
      const color = wood
        ? 0.34 * Math.sin(2.79 * phase) * Math.exp(-t * 85) +
          0.19 * Math.sin(5.17 * phase) * Math.exp(-t * 155)
        : material === 'drop'
          ? 0.2 * Math.sin(phase * 2) * Math.exp(-t * 28)
          : 0.24 * Math.sin(phase * 2.003) * Math.exp(-t * 10) +
            0.11 * Math.sin(phase * 3.04) * Math.exp(-t * 33)
      sound[start + i] += peak * attack * decay * (Math.sin(phase) + color)
    }
  }
  bank.set(name, sound)
  return sound
}

// Use the same waveform when a device only supports HTML media.
export function wave(name: Cue) {
  const pcm = samples(name)
  const bytes = new ArrayBuffer(44 + pcm.length * 2)
  const v = new DataView(bytes)
  function tag(offset: number, text: string) {
    for (let i = 0; i < text.length; i++) v.setUint8(offset + i, text.charCodeAt(i))
  }
  tag(0, 'RIFF')
  v.setUint32(4, bytes.byteLength - 8, true)
  tag(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  tag(36, 'data')
  v.setUint32(40, pcm.length * 2, true)
  pcm.forEach((a, i) => v.setInt16(44 + 2 * i, Math.round(a * 32767), true))
  return bytes
}

// Tile, check and bonus actions get one sound after the outcome is known.
export function clickCue(action: string): Cue | undefined {
  if (
    /^(quiz-check$|pal-|choose-|read-|slot-|tile-|bonus-\d|check$|return$|undo$|pet$|sound$|audio$)/.test(
      action,
    )
  )
    return
  if (/^(hint|clue$|help$|prompts$)/.test(action)) return 'hint'
  if (/^(world-|open-|resume-|solo$|pair$|teacher$|next$|retry$|practice$)/.test(action)) return 'travel'
  if (/^(close$|exit$|home$|worlds$|map$|dismiss$|original$|bonus-skip$)/.test(action)) return 'back'
  return 'tap'
}
