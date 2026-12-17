import { initial, type Editing } from './board.ts'
import { isWinningBoard, type Mission, type Solution } from './rules.ts'
export type Mode = 'pair' | 'solo'
export type Phase = 'play' | 'firstResult' | 'retry' | 'compare' | 'practice' | 'practiceResult'
export interface Progress extends Editing {
  turn?: 1 | 2
  mistakes?: number
  twoChoices?: number
  placedTogether?: number
  independent?: boolean
  guidedStart?: boolean
  exitCheck?: 'solo' | 'help' | 'retry'
  held?: 'horizontal' | 'vertical'
  intro?: 1 | 2 | 3
  variant?: number
  source?: Solution
  id: string
  phase: Phase
  first: Solution | null
  second: Solution | null
  checks: number
  maxHint: number
  hintStep: number
  explained: boolean
}
export const fresh = (m: Mission): Progress => ({
  id: m.id,
  phase: 'play',
  board: initial(m),
  first: null,
  second: null,
  checks: 0,
  maxHint: 0,
  hintStep: 0,
  explained: false,
  undo: [],
  checked: false,
})
export function started(p: Progress) {
  return Boolean(p.first || p.undo.length || p.checks || p.maxHint || p.hintStep || p.turn || p.checked)
}
export function startAttempt(m: Mission, p: Progress, phase: 'play' | 'practice' | 'retry') {
  if (phase === 'retry' && (!p.first || p.second || !m.allowNewCenter)) return
  if ((phase === 'practice' && !p.first) || (phase === 'play' && p.first)) return
  p.turn = phase === 'retry' ? 2 : 1
  p.phase = phase
  p.board =
    phase === 'retry' ? p.first!.slice() : phase === 'play' && p.source ? p.source.slice() : initial(m)
  delete p.mistakes
  delete p.held
  p.hintStep = 0
  p.undo = []
  p.checked = false
}
export function hint(p: Progress) {
  p.hintStep = Math.min(2, p.hintStep + 1)
  if (p.phase !== 'practice') p.maxHint = Math.max(p.hintStep, p.maxHint)
}
export const editing = (p: Progress) => ['play', 'retry', 'practice'].includes(p.phase)
export function submit(m: Mission, p: Progress) {
  if (!editing(p) || p.checked) return 'duplicate'
  if (p.board.includes(null)) return 'incomplete'
  p.checked = true
  if (p.phase !== 'practice') p.checks++
  if (!isWinningBoard(m, p.board)) return 'wrong'
  if (p.phase === 'retry') {
    if (!p.first || p.first[1] === p.board[1]) return 'same'
    p.second = p.board.slice()
    p.phase = 'compare'
  } else if (p.phase === 'practice') p.phase = 'practiceResult'
  else {
    p.first = p.board.slice()
    p.phase = 'firstResult'
  }
  p.checked = false
  p.undo = []
  return 'success'
}
export function totals(records: Record<string, Progress>) {
  const list = Object.values(records)
  return { bridges: list.filter((p) => p.first).length, flags: list.filter((p) => p.second).length }
}
