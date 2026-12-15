import { fits, isWinningBoard, type Mission, type Solution, type Axis, type Board } from './rules.ts'
import type { Progress } from './progress.ts'
import { axisLabel } from './content.ts'
import { positions } from './board.ts'

export function lastSpace(board: Board) {
  const i = board.indexOf(null)
  return i >= 0 && i === board.lastIndexOf(null) ? i : null
}

// Search the whole solution set. A saved arrangement need not match the author's example.
const cache = new WeakMap<Mission, Solution[]>()
export function solutions(m: Mission) {
  const known = cache.get(m)
  if (known) return known
  const rows: Solution[] = []
  for (const c of m.tiles) {
    if (m.lockedCenter !== null && c !== m.lockedCenter) continue
    const rest = m.tiles.filter((v) => v !== c)
    for (const l of rest)
      for (const r of rest) {
        if (l === r || !fits(m.horizontal, [l, c, r])) continue
        for (const u of rest)
          for (const d of rest) {
            const row = [l, c, r, u, d]
            if (isWinningBoard(m, row)) rows.push(row)
          }
      }
  }
  cache.set(m, rows)
  return rows
}

export type Fork = { slot: number; choices: number[]; valid: number[] }
export function twoChoices(m: Mission, p: Progress, tray: number[]): Fork | undefined {
  const possible = solutions(m).filter(
    (row) => row.every((v) => tray.includes(v)) && (p.phase !== 'retry' || row[1] !== p.first?.[1]),
  )
  const scores = possible.map((row) => row.filter((v, i) => v === p.board[i]).length)
  const best = Math.max(...scores)
  if (best === 5 || best < 0) return
  const nearest = possible.filter((_, i) => scores[i] === best)
  const plan = nearest[0]
  const targets = [1, 0, 2, 3, 4].filter((i) => plan[i] !== p.board[i])
  const slot = targets.find((i) => p.board[i] === null && !p.board.includes(plan[i])) ?? targets[0]
  const valid = [...new Set(nearest.map((row) => row[slot]))]
  const other = tray.filter(
    (v) =>
      v !== plan[slot] &&
      v !== m.lockedCenter &&
      v !== p.board[slot] &&
      (slot !== 1 || p.phase !== 'retry' || v !== p.first?.[1]),
  )
  const alt =
    other.find((v) => !valid.includes(v) && !p.board.includes(v)) ??
    other.find((v) => !valid.includes(v)) ??
    other[0]
  if (alt === undefined) return
  return { slot, choices: [plan[slot], alt].sort((a, b) => a - b), valid }
}
export function guidedClue(m: Mission, p: Progress, axis: Axis) {
  const ids = axis === 'horizontal' ? [0, 1, 2] : [3, 1, 4]
  const [a, b, c] = ids.map((i) => p.board[i])
  const rule = m[axis],
    name = axisLabel(axis)
  if (a !== null && b !== null && (rule[0] === 'D' || rule[0] === 'R')) {
    const delta = (rule[0] === 'D' ? 1 : -1) * Number(rule.slice(1))
    if (b - a === delta)
      return `${a}에서 ${b}로 ${Math.abs(delta)}만큼 ${delta > 0 ? '커졌어' : '작아졌어'}. 다음 수도 그렇게 변할까?`
    return `${name}의 처음 두 수 ${a}, ${b}부터 봐. ${Math.abs(delta)}만큼 ${delta > 0 ? '커졌을까' : '작아졌을까'}?`
  }
  const known = [a, b, c].filter((v) => v !== null)
  if (rule[0] === 'S' && known.length === 2)
    return `${known.join(' + ')} + ? = ${rule.slice(1)}이 되려면 어떤 수가 필요할까?`
  if (known.length === 2)
    return `${name} ${positions[ids[[a, b, c].indexOf(null)]]} 칸을 봐. 두 수 ${known.join(', ')}와 어울릴 수는 뭘까?`
  return ''
}
