import type { Mission } from './rules.ts'
import type { Progress } from './progress.ts'
import { solutions } from './coaching.ts'
import { trayFor, type Difficulty } from './journey.ts'

// Each extension is checked against both lines together, including all earlier additions.
// This is deterministic across devices so an offline save can be resumed on a different screen.
const decks = new WeakMap<Mission, [number[], number[]]>()
function plan(m: Mission): [number[], number[]] {
  if (m.previous || m.challenge === 'restore' || m.challenge === 'spare') return [m.tiles, m.tiles]
  const all = solutions(m)
  const candidates = new Set<number>()
  const top = Math.max(...m.tiles)
  const limit = Math.min(99, Math.max(12, top + 10))
  for (const [l, c, r, u, d] of all) {
    for (const [rule, a, b, z] of [
      [m.horizontal, l, c, r],
      [m.vertical, u, c, d],
    ] as const) {
      const k = rule[0]
      if (k === 'M')
        candidates
          .add(a + b)
          .add(z - b)
          .add(z + b)
      if (k === 'Q')
        candidates
          .add(a - b)
          .add(z - 1)
          .add(z + 1)
      if (k === 'D' || k === 'R')
        candidates
          .add(2 * b)
          .add(b + 1)
          .add(b - 1)
      if (k === 'G') candidates.add(2 * b - a).add(b + 2)
      if (k === 'A' || k === 'X') candidates.add(Math.abs(b - a)).add(a + b)
      for (const x of [z, a, b]) candidates.add(x - 1).add(x + 1)
    }
  }
  // Neighbouring values and common near misses (e.g. adding one step too many).
  for (const v of m.tiles)
    for (const delta of [2, 3, 4, 5, 6, 7, 8, 9, 10]) candidates.add(v + delta).add(v - delta)
  const tiles = [...m.tiles]
  for (const n of candidates) {
    if (tiles.length >= 9) break
    if (n <= 0 || n > limit || tiles.includes(n)) continue
    if (solutions({ ...m, tiles: [...tiles, n] }).length === all.length) tiles.push(n)
  }
  const normal = tiles.slice(0, 8)
  return [normal, tiles]
}
export function decksFor(m: Mission) {
  const saved = decks.get(m)
  if (saved) return saved
  const pair = plan(m)
  decks.set(m, pair)
  return pair
}
export function cardsFor(m: Mission, p: Progress, difficulty: Difficulty) {
  const [normal, hard] = decksFor(m)
  const desired =
    difficulty === 0
      ? trayFor(m, p, true)
      : difficulty === 2
        ? hard
        : p.intro && p.phase === 'play'
          ? m.tiles
          : normal
  // Keep the card rack stable even if a child lowers the difficulty with a new card on the board.
  const fits = (pool: number[]) =>
    [p.board, ...p.undo].every((b) => b.every((v) => v === null || pool.includes(v)))
  return fits(desired) ? desired : fits(m.tiles) ? m.tiles : fits(normal) ? normal : hard
}
