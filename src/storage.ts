import { decksFor } from './cards.ts'
import { playingMission, prepareStart, variations, type Difficulty } from './journey.ts'
import { fresh, started, editing, type Progress, type Mode } from './progress.ts'
import { validBoard, isWinningBoard, type Mission } from './rules.ts'
export const key = 'sudari:forest:v1'
export const modes = ['pair', 'solo'] as const
type PerMode<T> = Record<Mode, T>
export interface Save {
  generation?: string
  revision?: number
  schemaVersion: 1
  contentVersion: 1
  activeMode: Mode
  gifts: PerMode<number | null>
  stamp?: number
  companions: PerMode<number | null>
  settings: {
    simpleWords: boolean
    difficulty: Difficulty
    sound: boolean
    musicVolume: number
    effectsVolume: number
    reduced: boolean
    aid: number
    secret: boolean
    byLine: boolean
    alternate: boolean
  }
  lastMissionByMode: PerMode<string | null>
  recordsByMode: PerMode<Record<string, Progress>>
}
const blank = (reduced = false): Save => ({
  schemaVersion: 1,
  contentVersion: 1,
  activeMode: 'pair',
  gifts: { pair: null, solo: null },
  companions: { pair: null, solo: null },
  settings: {
    simpleWords: true,
    difficulty: 1,
    sound: false,
    musicVolume: 45,
    effectsVolume: 80,
    reduced,
    aid: 0,
    secret: false,
    byLine: false,
    alternate: false,
  },
  lastMissionByMode: { pair: null, solo: null },
  recordsByMode: { pair: {}, solo: {} },
})
function object(x: unknown) {
  return !!x && typeof x === 'object' && !Array.isArray(x)
}
function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b)
}
export function validRecord(m: Mission, p: Progress) {
  if (
    !object(p) ||
    (p.intro !== undefined && (![1, 2, 3].includes(p.intro) || p.intro !== Number(m.id))) ||
    (p.variant !== undefined &&
      (!Number.isInteger(p.variant) || p.variant < 0 || p.variant >= variations(m).length))
  )
    return false
  if (
    [p.twoChoices, p.placedTogether].some((v) => v !== undefined && (!Number.isSafeInteger(v) || v < 0)) ||
    (p.exitCheck !== undefined && !['solo', 'help', 'retry'].includes(p.exitCheck)) ||
    [p.independent, p.guidedStart].some((v) => v !== undefined && typeof v !== 'boolean')
  )
    return false
  const original = playingMission(m, p)
  if (!Array.isArray(p.undo) || p.undo.length > 50) return false
  const active =
    validBoard(original, p.board) && p.undo.every((b) => validBoard(original, b))
      ? original
      : { ...original, tiles: decksFor(original)[1] }
  if (
    (p.mistakes !== undefined && (!Number.isSafeInteger(p.mistakes) || p.mistakes < 0)) ||
    (p.held !== undefined && p.held !== 'horizontal' && p.held !== 'vertical') ||
    p.id !== m.id ||
    (p.turn !== undefined && p.turn !== 1 && p.turn !== 2) ||
    !validBoard(active, p.board) ||
    (p.source !== undefined && (!m.previous || !isWinningBoard({ ...m, vertical: m.previous }, p.source))) ||
    p.undo.some((b) => !validBoard(active, b)) ||
    !Number.isSafeInteger(p.checks) ||
    p.checks < 0 ||
    ![p.hintStep, p.maxHint].every((h) => [0, 1, 2].includes(h)) ||
    typeof p.checked !== 'boolean' ||
    typeof p.explained !== 'boolean'
  )
    return false
  if (p.first !== null && !isWinningBoard(m, p.first)) return false
  if (
    p.second !== null &&
    (!m.allowNewCenter || !p.first || !isWinningBoard(m, p.second) || p.first[1] === p.second[1])
  )
    return false
  if (
    p.checked &&
    (!editing(p) ||
      p.board.includes(null) ||
      (isWinningBoard(active, p.board) && !(p.phase === 'retry' && p.first?.[1] === p.board[1])))
  )
    return false
  if (p.phase === 'play') return !p.first && !p.second && !p.explained
  if (!p.first) return false
  switch (p.phase) {
    case 'retry':
      return !p.second && m.allowNewCenter
    case 'firstResult':
      return !p.second && same(p.board, p.first)
    case 'compare':
      return same(p.board, p.second)
    case 'practice':
      return true
    case 'practiceResult':
      return isWinningBoard(active, p.board)
    default:
      return false
  }
}
export const warning = '지금은 이 탭에서만 진행돼요. 닫기 전에 기록을 내려받으세요.'
export class StudentStore {
  data: Save
  private snapshot: string | null = null
  temporary = false
  stale = false
  blocked = false
  badRoot = false
  deletionFailed = false
  damaged: PerMode<Map<string, unknown>> = { pair: new Map(), solo: new Map() }
  storage?: Pick<Storage, 'getItem' | 'setItem'>
  constructor(missions: Mission[], reduced = false, storage?: Pick<Storage, 'getItem' | 'setItem'>) {
    this.data = blank(reduced)
    let raw
    try {
      this.storage = storage ?? window.localStorage
      raw = this.storage.getItem(key)
      this.snapshot = raw
    } catch {
      this.blocked = true
      return
    }
    if (raw === null) return
    try {
      const d: Save = JSON.parse(raw)
      if (
        d.schemaVersion !== 1 ||
        d.contentVersion !== 1 ||
        !modes.includes(d.activeMode) ||
        typeof d.settings?.sound !== 'boolean' ||
        typeof d.settings?.reduced !== 'boolean' ||
        !object(d.lastMissionByMode) ||
        !object(d.recordsByMode)
      )
        throw Error()
      if (typeof d.generation === 'string' && /^[a-f0-9-]{36}$/.test(d.generation))
        this.data.generation = d.generation
      if (Number.isSafeInteger(d.revision) && d.revision! >= 0) this.data.revision = d.revision
      this.data.activeMode = d.activeMode
      if (typeof d.stamp === 'number' && Number.isSafeInteger(d.stamp)) this.data.stamp = d.stamp
      this.data.settings = {
        simpleWords: d.settings.simpleWords !== false,
        difficulty: [0, 1, 2].includes(d.settings.difficulty) ? d.settings.difficulty : 1,
        sound: d.settings.sound,
        musicVolume:
          Number.isInteger(d.settings.musicVolume) &&
          d.settings.musicVolume >= 0 &&
          d.settings.musicVolume <= 100
            ? d.settings.musicVolume
            : 45,
        effectsVolume:
          Number.isInteger(d.settings.effectsVolume) &&
          d.settings.effectsVolume >= 0 &&
          d.settings.effectsVolume <= 100
            ? d.settings.effectsVolume
            : 80,
        reduced: d.settings.reduced,
        aid: [0, 1, 2].includes(d.settings.aid) ? d.settings.aid : 0,
        secret: d.settings.secret === true && !d.settings.alternate,
        byLine: d.settings.byLine === true,
        alternate: d.settings.alternate === true,
      }
      for (const mode of modes) {
        const gift = d.gifts?.[mode]
        if (typeof gift === 'number' && Number.isInteger(gift) && gift >= 0 && gift < 5)
          this.data.gifts[mode] = gift
        const pal = d.companions?.[mode]
        if (Number.isInteger(pal) && pal !== null && pal >= 0 && pal < 5) this.data.companions[mode] = pal
        const records = d.recordsByMode[mode]
        if (!object(records)) throw Error()
        for (const [id, p] of Object.entries(records)) {
          const m = missions.find((m) => m.id === id)
          if (m && validRecord(m, p)) this.data.recordsByMode[mode][id] = p
          else this.damaged[mode].set(id, p)
        }
        const last = d.lastMissionByMode[mode]
        this.data.lastMissionByMode[mode] =
          last && Object.hasOwn(this.data.recordsByMode[mode], last) ? last : null
      }
    } catch {
      this.badRoot = true
    }
  }
  get problem() {
    return this.blocked || this.badRoot || this.damaged.pair.size + this.damaged.solo.size > 0
  }
  open(m: Mission, mode: Mode) {
    const d = this.data
    d.activeMode = mode
    d.lastMissionByMode[mode] = m.id
    const records = d.recordsByMode[mode]
    const saved = records[m.id]
    // A preview of a mission must not consume a lesson. Never replace a played position.
    const intro =
      m.id === '01'
        ? 1
        : m.id === '02' && records['01']?.first
          ? 2
          : m.id === '03' && records['02']?.first
            ? 3
            : undefined
    if (saved) {
      if (
        intro &&
        !saved.intro &&
        saved.phase === 'play' &&
        !started(saved) &&
        same(saved.board, fresh(m).board)
      ) {
        saved.intro = intro
        prepareStart(m, saved, d.settings.difficulty)
      }
      return saved
    }
    const p = fresh(m)
    if (m.previous) {
      const preceding = records[String(Number(m.id) - 1).padStart(2, '0')]?.first
      if (preceding && isWinningBoard({ ...m, vertical: m.previous }, preceding)) {
        p.source = preceding.slice()
        p.board = preceding.slice()
      }
    }
    if (intro) p.intro = intro
    prepareStart(m, p, d.settings.difficulty)
    return (records[m.id] = p)
  }
  changed() {
    if (this.temporary || this.blocked) return false
    try {
      return this.snapshot !== this.storage!.getItem(key)
    } catch {
      return true
    }
  }
  save() {
    if (this.temporary) return true
    if (this.badRoot || this.blocked) return false
    // Write back damaged entries unmodified until the user chooses to discard them.
    const copy = structuredClone(this.data)
    for (const mode of modes) {
      Object.assign(copy.recordsByMode[mode], Object.fromEntries(this.damaged[mode]))
    }
    try {
      // The storage event may still be queued in a background tab.
      if (this.snapshot !== this.storage!.getItem(key)) {
        this.stale = true
        return false
      }
      copy.revision = (copy.revision ?? 0) + 1
      const next = JSON.stringify(copy)
      this.storage!.setItem(key, next)
      this.snapshot = next
      this.data.revision = copy.revision
      return true
    } catch {
      this.blocked = true
      return false
    }
  }
  repair(mode: Mode, id: string) {
    this.damaged[mode].delete(id)
    return this.save()
  }
  restore(data: Save) {
    if (this.temporary || this.problem) return false
    const prev = this.data
    this.data = { ...structuredClone(data), generation: crypto.randomUUID() }
    if (this.save()) return true
    this.data = prev
    return false
  }
  clear() {
    const prev = this.data
    this.data = { ...blank(), settings: prev.settings, generation: crypto.randomUUID() }
    const damaged = this.damaged,
      badRoot = this.badRoot
    this.badRoot = false
    this.damaged = { pair: new Map(), solo: new Map() }
    this.blocked = !this.storage
    if (!this.save()) {
      this.data = prev
      this.damaged = damaged
      this.badRoot = badRoot
      this.deletionFailed = true
      return false
    }
    this.deletionFailed = false
    return true
  }
  exportActivity() {
    const { schemaVersion, contentVersion, recordsByMode } = this.data
    const activities = modes.flatMap((mode) =>
      Object.values(recordsByMode[mode]).map((p) => ({
        mode,
        id: p.id,
        summary: {
          success: !!p.first,
          flag: !!p.second,
          checks: p.checks,
          maxHint: p.maxHint,
          explained: p.explained,
        },
        first: p.first,
        second: p.second,
      })),
    )
    return { schemaVersion, contentVersion, activities }
  }
}
export function download(store: StudentStore) {
  downloadJson(store.exportActivity(), 'activity')
}
export function downloadJson(data: unknown, kind: string) {
  const d = new Date()
  const date = [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  link.download = `sudari-${kind}-${date}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
