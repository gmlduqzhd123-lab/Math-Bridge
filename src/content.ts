import {
  axes,
  fits,
  line,
  rulePattern,
  solveCenter,
  type Mission,
  type Axis,
  type Solution,
} from './rules.ts'
import type { Progress } from './progress.ts'
export interface Teaching {
  hint1: string
  hint2: string
  teacherNote: string
}
export type Notes = Record<string, Teaching>
export function validate(data: { version: number; missions: Mission[] }, notes: Notes) {
  const safe = (s: string) => typeof s === 'string' && s.trim() && !/[<>&]/.test(s)
  if (
    data.version !== 1 ||
    !Array.isArray(data.missions) ||
    data.missions.length !== 12 ||
    Object.keys(notes).length !== 12
  )
    throw Error('미션 수 또는 버전')
  return data.missions.map((m, i) => {
    const { id, title, tiles, horizontal, vertical, lockedCenter, allowNewCenter, question } = m
    if (
      id !== String(i + 1).padStart(2, '0') ||
      !safe(title) ||
      !safe(question) ||
      !Array.isArray(tiles) ||
      tiles.length < 5 ||
      tiles.length > 7 ||
      tiles.some((v) => !Number.isSafeInteger(v) || v < 1) ||
      new Set(tiles).size !== tiles.length ||
      (lockedCenter !== null && !tiles.includes(lockedCenter)) ||
      ![horizontal, vertical].every((r) => typeof r === 'string' && rulePattern.test(r)) ||
      ![notes[id]?.hint1, notes[id]?.hint2, notes[id]?.teacherNote].every(safe)
    )
      throw Error('미션 구성')
    const n = tiles.filter((v) => solveCenter(m, v)).length
    if (!n || allowNewCenter !== n > 1) throw Error('미션 목표')
    return { id, title, tiles, horizontal, vertical, lockedCenter, allowNewCenter, question }
  })
}
export const axisLabel = (a: Axis) => (a === 'horizontal' ? '가로' : '세로')
export function label(rule: string, vertical: boolean) {
  const n = rule.slice(1)
  switch (rule[0]) {
    case 'S':
      return '합 ' + n
    case 'D':
      return n + '씩 증가'
    case 'B':
      return '모두 ' + n + '의 배수'
    default:
      return (
        (vertical ? '위' : '왼쪽') +
        (rule === 'M' ? ' × ' : ' + ') +
        '가운데 = ' +
        (vertical ? '아래' : '오른쪽')
      )
  }
}
export function equation(rule: string, [a, b, c]: number[]) {
  const n = Number(rule.slice(1))
  switch (rule[0]) {
    case 'S':
      return `${a} + ${b} + ${c} = ${a + b + c}`
    case 'D':
      return `${b} − ${a} = ${b - a}, ${c} − ${b} = ${c - b}`
    case 'B':
      return [a, b, c].map((x) => `${x} ÷ ${n} = ${x / n}`).join(', ')
    case 'A':
      return `${a} + ${b} = ${c}`
    default:
      return `${a} × ${b} = ${c}`
  }
}
export function hint2(m: Mission, p: Progress, t: Teaching) {
  const c = p.board[1]
  if (c !== null) {
    if (p.phase === 'retry' && p.first?.[1] === c)
      return `첫 가운데는 ${c}였어요. 다른 가운데 수를 골라 볼까요?`
    if (!solveCenter(m, c)) return '이 가운데로는 두 길을 함께 완성할 수 없어요. 가운데 수를 바꿔 볼까요?'
    if (m.id === '04' && p.board[4] === null)
      return (
        `아래에 올 수는 ${c}에 2를 더한 값이에요. ` +
        (p.board.includes(c + 2) ? '이미 놓은 타일의 위치를 다시 살펴보세요.' : '남은 타일에서 찾아보세요.')
      )
  }
  return t.hint2
}
function clue(rule: string, [a, b, c]: number[]) {
  const n = Number(rule.slice(1))
  switch (rule[0]) {
    case 'S':
      return `합은 ${a + b + c}예요. 목표보다 얼마나 ${a + b + c > n ? '큰' : '작은'}가요?`
    case 'D':
      return b - a === n
        ? `${a}에서 ${b}로는 ${n} 커져요. ${b}에서 ${c}로는 어떻게 달라지나요?`
        : `${a}에서 ${b}로 가면 ${n}만큼 커지나요?`
    case 'B':
      return `${[a, b, c].find((x) => x % n)} ÷ ${n}의 나머지는 얼마인가요?`
    default:
      return `${a} ${rule === 'M' ? '×' : '+'} ${b}의 값과 마지막 수(${c})를 비교해 보세요.`
  }
}
export function evaluate(m: Mission, board: Solution) {
  return axes.map((axis) => {
    const values = line(board, axis)
    const right = fits(m[axis], values)
    return {
      axis,
      right,
      text: axisLabel(axis) + (right ? ' 맞아요' : ' 다시 생각해요'),
      clue: right ? '' : clue(m[axis], values),
    }
  })
}
export function change(first: Solution, second: Solution) {
  const delta = second[1] - first[1]
  const side = ([l, , r]: Solution) => `${l} + ${r} = ${l + r}`
  return {
    ask: `가운데가 ${first[1]}에서 ${second[1]}${second[1] === 3 ? '으로' : '로'} ${delta < 0 ? '줄었' : '커졌'}어요. 양옆의 합은 어떻게 됐나요?`,
    sides: `${side(first)} → ${side(second)}`,
    answer: `가운데가 ${Math.abs(delta)} ${delta < 0 ? '줄어서' : '커져서'} 양옆의 합은 ${Math.abs(delta)} ${delta < 0 ? '커졌' : '줄었'}어요.`,
  }
}
