export type Board = (number | null)[]
export type Solution = number[]
export interface Mission {
  id: string
  title: string
  tiles: number[]
  horizontal: string
  vertical: string
  lockedCenter: number | null
  question: string
  allowNewCenter: boolean
}
export const rulePattern = /^(?:[AM]|[SDB][1-9][0-9]*)$/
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
