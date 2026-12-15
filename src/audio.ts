import { rate, samples, type Cue } from './sounds.ts'
import musicUrl from './otter-walk.mp3?url'

type Preferences = { sound: boolean; musicVolume: number; effectsVolume: number }
let effectsLevel = 0.8
let effectsGain: GainNode | undefined
let context: AudioContext | undefined
let player: HTMLAudioElement | undefined
let gain: GainNode | undefined
let duck: GainNode | undefined
let source: AudioBufferSourceNode | undefined
let track: AudioBuffer | undefined
let loading = false
let retryAfter = 0
let level = 0
let solving = false
let offset = 0
let started = 0
let enabled = false
let speaking: HTMLAudioElement | undefined
const recordings = import.meta.glob<string>('./voice/*.mp3', {
  eager: true,
  import: 'default',
  query: '?url',
})
export function readingRule() {
  return speaking !== undefined
}
export function stopVoice() {
  const old = speaking
  if (!old) return
  speaking = undefined
  old.pause()
  if (player) player.volume = volume()
  if (gain && context) gain.gain.setTargetAtTime(volume(), context.currentTime, 0.12)
}
export function speakRule(axis: string, rule: string, done: (ok: boolean) => void) {
  stopVoice()
  if (!enabled || document.hidden) return
  const src = recordings['./voice/' + axis[0] + '-' + rule + '.mp3']
  if (!src) {
    done(false)
    return
  }
  const voice = (speaking = new Audio(src))
  if (player) player.volume = volume()
  if (gain && context) gain.gain.setTargetAtTime(volume(), context.currentTime, 0.035)
  const end = (ok: boolean) => {
    if (speaking === voice) {
      stopVoice()
      done(ok)
    }
  }
  voice.onended = () => end(true)
  voice.onerror = () => end(false)
  void voice.play().catch(() => end(false))
}
const tones = new Set<AudioBufferSourceNode>()
const buffers = new Map<Cue, AudioBuffer>()
const mediaTaps = new Map<Cue, HTMLAudioElement>()

function volume() {
  // The game mix leaves room for the tile and success sounds.
  return ((speaking ? 0.24 : 1) * ((solving ? 0.24 : 0.33) * level)) / 100
}
export function puzzleMix(active: boolean) {
  if (solving === active) return
  solving = active
  if (player) player.volume = volume()
  if (gain && context) gain.gain.setTargetAtTime(volume(), context.currentTime, 0.18)
}

function startLoop(ctx: AudioContext, buffer: AudioBuffer) {
  if (source || !enabled || !level) return
  gain ??= ctx.createGain()
  if (!duck) {
    duck = ctx.createGain()
    gain.connect(duck).connect(ctx.destination)
  }
  const node = ctx.createBufferSource()
  node.buffer = buffer
  node.loop = true
  // Some decoders keep the MP3 encoder delay instead of using the gapless metadata.
  const start = buffer.duration > 80.02 ? 1105 / 44100 : 0
  node.loopStart = start
  node.loopEnd = Math.min(buffer.duration, start + 80)
  node.connect(gain)
  started = ctx.currentTime
  gain.gain.cancelScheduledValues(started)
  gain.gain.setValueAtTime(0, started)
  gain.gain.setTargetAtTime(volume(), started, 0.18)
  node.start(started, start + offset)
  source = node
}

async function loadMusic(ctx: AudioContext) {
  loading = true
  try {
    const response = await fetch(musicUrl, { signal: AbortSignal.timeout(15000) })
    if (!response.ok) throw Error('music')
    track = await ctx.decodeAudioData(await response.arrayBuffer())
    startLoop(ctx, track)
  } catch {
    // A missing track must not block the effects or stall the board.
    retryAfter = Date.now() + 15000
  } finally {
    loading = false
  }
}

// Called from a user action or a visibility change, never from a board redraw.
export function syncAudio(prefs: Preferences, gesture = false, away = document.hidden) {
  enabled = prefs.sound && !away
  const changed = level !== prefs.musicVolume
  level = prefs.musicVolume
  effectsLevel = prefs.effectsVolume / 100
  try {
    if (effectsGain) effectsGain.gain.value = effectsLevel
    for (const sound of mediaTaps.values()) {
      sound.volume = effectsLevel
      if (!effectsLevel) sound.pause()
    }
    if (!enabled) {
      stopVoice()
      for (const node of tones) node.stop()
      for (const sound of mediaTaps.values()) sound.pause()
      tones.clear()
      player?.pause()
      if (context) void context.suspend().catch(() => {})
      return
    }
    if (!context && !player && !gesture) return
    // Desktop WebKit and some embedded browsers offer media playback without Web Audio.
    if (!context && !player && typeof AudioContext !== 'undefined') {
      try {
        context = new AudioContext()
      } catch {
        /* Use the media player below. */
      }
    }
    const ctx = context
    if (!ctx) {
      if (!level) {
        player?.pause()
        return
      }
      if (!player) {
        player = new Audio(musicUrl)
        player.loop = true
        // Windows WebKit can pause the media element during a native loop seek.
        const media = player
        media.addEventListener('seeked', () => {
          if (media.paused && media.currentTime < 0.1 && enabled && level && !document.hidden)
            void media.play().catch(() => {})
        })
      }
      player.volume = volume()
      if (player.paused && !player.error) void player.play().catch(() => {})
      return
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    if (!level && source) {
      offset = (offset + ctx.currentTime - started) % 80
      source.stop()
      source.disconnect()
      source = undefined
    }
    if (!level) return
    if (source) {
      if (changed) gain?.gain.setTargetAtTime(volume(), ctx.currentTime, 0.045)
    } else if (track) startLoop(ctx, track)
    else if (!loading && Date.now() >= retryAfter) void loadMusic(ctx)
  } catch {
    /* Audio is optional on classroom devices. */
  }
}

export function effect(name: Cue) {
  const audio = context
  if (!enabled || !effectsLevel || document.hidden) return
  try {
    if (!audio) {
      for (const clip of mediaTaps.values()) if (!clip.paused) clip.pause()
      let sound = mediaTaps.get(name)
      if (!sound) {
        sound = new Audio('./sounds/' + name + '.wav')
        sound.dataset.cue = name
        mediaTaps.set(name, sound)
      }
      sound.volume = effectsLevel
      sound.currentTime = 0
      void sound.play().catch(() => {})
      return
    }
    if ((name === 'win' || name === 'gold') && duck) {
      const now = audio.currentTime
      duck.gain.cancelScheduledValues(now)
      duck.gain.setTargetAtTime(0.32, now, 0.025)
      duck.gain.setTargetAtTime(1, now + 0.55, 0.19)
    }
    let buffer = buffers.get(name)
    if (!buffer) {
      const data = samples(name)
      buffer = audio.createBuffer(1, data.length, rate)
      buffer.getChannelData(0).set(data)
      buffers.set(name, buffer)
    }
    // Do not build up a chorus of clicks during quick edits.
    for (const prior of tones) prior.stop()
    tones.clear()
    const voice = audio.createBufferSource()
    voice.buffer = buffer
    if (!effectsGain) {
      effectsGain = audio.createGain()
      effectsGain.gain.value = effectsLevel
      effectsGain.connect(audio.destination)
    }
    voice.connect(effectsGain)
    voice.onended = () => {
      voice.disconnect()
      tones.delete(voice)
    }
    tones.add(voice)
    voice.start()
  } catch {
    /* The visual feedback is independent of sound. */
  }
}
