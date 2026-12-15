export type Board = (number | null)[]
export type Solution = number[]
export type Challenge = 'build' | 'restore' | 'fill' | 'spare' | 'switch' | 'final'
export interface Mission {
  hintAxes?: [Axis, Axis]
  challenge?: Challenge
  start?: Board
  previous?: string
  response?: string
  id: string
  title: string
  tiles: number[]
  horizontal: string
  vertical: string
  lockedCenter: number | null
  question: string
  allowNewCenter: boolean
}
export const rulePattern = /^(?:[AMXQG]|[SDBRF][1-9][0-9]*)$/
export const axes = ['horizontal', 'vertical'] as const
export type Axis = (typeof axes)[number]

export function validBoard(m: Mission, board: unknown): board is Board {
  if (!Array.isArray(board) || board.length !== 5 || (m.lockedCenter !== null && board[1] !== m.lockedCenter))
    return false
  const taken = new Set<number>()
  for (const v of board) {
    if (v === null) continue
    if (!m.tiles.includes(v) || taken.has(v)) return false
    taken.add(v)
  }
  return true
}

export function line([l, c, r, u, d]: Solution, axis: Axis) {
  return axis === 'horizontal' ? [l, c, r] : [u, c, d]
}

export function fits(rule: string, [a, b, c]: number[]): boolean {
  if (!rulePattern.test(rule)) return false
  const n = Number(rule.slice(1))
  switch (rule[0]) {
    case 'S':
      return a + b + c === n
    case 'D':
      return b - a === n && c - b === n
    case 'R':
      return a - b === n && b - c === n
    case 'G':
      return b === a * 2 && c === b * 2
    case 'X':
      return a - b === c
    case 'Q':
      return b * c === a
    case 'F':
      return [a, b, c].every((v) => n % v === 0)
    case 'A':
      return a + b === c
    case 'M':
      return a * b === c
    case 'B':
      return [a, b, c].every((v) => v % n === 0)
    default:
      return false
  }
}

export function isWinningBoard(m: Mission, board: unknown): board is Solution {
  return (
    validBoard(m, board) &&
    !board.includes(null) &&
    axes.every((axis) => fits(m[axis], line(board as Solution, axis)))
  )
}

// Search both lines with only the proposed center fixed. Other tiles may move.
export function solveCenter(m: Mission, center: number): Solution | undefined {
  if (!m.tiles.includes(center) || (m.lockedCenter !== null && center !== m.lockedCenter)) return
  const pool = m.tiles.filter((v) => v !== center)
  for (const l of pool)
    for (const r of pool) {
      if (l === r || !fits(m.horizontal, [l, center, r])) continue
      const rest = pool.filter((v) => v !== l && v !== r)
      for (const u of rest)
        for (const d of rest) {
          const candidate = [l, center, r, u, d]
          if (isWinningBoard(m, candidate)) return candidate
        }
    }
}
// Prefer examples that preserve the given tiles or demonstrate the intended single swap.
export function exampleBoard(m: Mission): Solution {
  if (m.id === '04' && isWinningBoard(m, [3, 4, 5, 2, 6])) return [3, 4, 5, 2, 6]
  if (m.start && m.challenge === 'restore') {
    for (let i = 0; i < 4; i++)
      for (let j = i + 1; j < 5; j++) {
        const board = m.start.slice()
        const temporary = board[i]
        board[i] = board[j]
        board[j] = temporary
        if (isWinningBoard(m, board)) return board
      }
  }
  const results = m.tiles.map((c) => solveCenter(m, c)).filter((b): b is Solution => !!b)
  if (m.start && m.challenge === 'fill') {
    const matching = results.find((b) => m.start!.every((v, i) => v === null || v === b[i]))
    if (matching) return matching
  }
  return results[0]
}
