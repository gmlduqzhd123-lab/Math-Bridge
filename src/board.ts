import type { Board, Mission } from './rules.ts'
export const positions = ['왼쪽', '가운데', '오른쪽', '위', '아래']
export const initial = (m: Mission): Board => m.start?.slice() ?? [null, m.lockedCenter, null, null, null]
export const available = (m: Mission, b: Board) => m.tiles.filter((n) => !b.includes(n)).sort((a, b) => a - b)
export type Editing = { board: Board; undo: Board[]; checked: boolean }

export function move(m: Mission, edit: Editing, value: number, target: number | null) {
  const { board, undo } = edit
  const source = board.indexOf(value)
  if (!m.tiles.includes(value) || value === m.lockedCenter || (target === 1 && m.lockedCenter !== null))
    return false
  if (
    target === null
      ? source === -1
      : source === target || !Number.isInteger(target) || target < 0 || target > 4
  )
    return false
  const next = board.slice()
  if (source >= 0) next[source] = target === null ? null : board[target]
  if (target !== null) next[target] = value
  undo.push(board)
  if (undo.length > 50) undo.shift()
  edit.board = next
  edit.checked = false
  return true
}

export function undoMove(edit: Editing) {
  const previous = edit.undo.pop()
  if (!previous) return false
  edit.board = previous
  edit.checked = false
  return true
}
