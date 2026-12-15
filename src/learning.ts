import { axes, line, type Board, type Mission, type Axis, type Solution } from './rules.ts'
import { axisLabel, operator, arithmetic } from './content.ts'
export const aids = ['기본', '생각 도우미', '계산 도움'] as const
export function thinking(m: Mission, b: Board, level: number, instruction = '') {
  if (level === 0) return ''
  return `<aside class="thinking" aria-label="${aids[level]}">${instruction ? `<span class="task-note">${instruction}</span>` : ''}${axes.map((axis) => `<div><b>${axisLabel(axis)}</b> ${expression(m, axis, b, level === 2)}</div>`).join('')}</aside>`
}
export function expression(m: Mission, axis: Axis, board: Board, calculate: boolean) {
  const code = m[axis],
    n = Number(code.slice(1))
  const values = (axis === 'horizontal' ? [0, 1, 2] : [3, 1, 4]).map((i) => board[i])
  const [a, b, c] = values
  const [x, y, z] = values.map((v) => v ?? '□')
  const gap = (x: number | null, y: number | null) => (x === null || y === null ? '?' : signed(y - x))
  switch (code[0]) {
    case 'S': {
      const sum = values.reduce<number>((s, v) => s + (v ?? 0), 0)
      return `${x} + ${y} + ${z} → 목표 ${n}` + (calculate ? ` · 현재 ${sum}` : '')
    }
    case 'G':
      return calculate
        ? `${x} × 2 → ${a === null ? '□' : 2 * a} · ${y} × 2 → ${b === null ? '□' : 2 * b}`
        : `${x} → ${y} → ${z} (두 배씩)`
    case 'F':
      return calculate
        ? '나머지　' + values.map((v) => (v === null ? '□' : n % v)).join(' · ')
        : `${n} ÷ (${x}, ${y}, ${z})`
    case 'R':
    case 'D':
      return calculate
        ? `${x} ⟶(${gap(a, b)}) ${y} ⟶(${gap(b, c)}) ${z}`
        : `${x} → ${y} → ${z}　(${code[0] === 'D' ? '+' : '−'}${n}씩)`
    case 'B':
      return calculate
        ? '나머지　' + values.map((v) => (v === null ? '□' : v % n)).join(' · ')
        : `${x}, ${y}, ${z} ÷ ${n}`
    default: {
      const sign = operator(code)
      const result = a !== null && b !== null ? arithmetic(code, a, b) : '□'
      return `${x} ${sign} ${y} → ${z}` + (calculate ? ` · 계산값 ${result}` : '')
    }
  }
}
function signed(n: number) {
  return n === 0 ? '같음' : n > 0 ? '+' + n : '−' + Math.abs(n)
}
function metric(rule: string, [a, b, c]: number[]) {
  const n = Number(rule.slice(1))
  switch (rule[0]) {
    case 'S':
      return { label: '양 끝의 합', v: a + c }
    case 'F':
      return { label: `${n} ÷ 가운데`, v: n / b }
    case 'X':
      return { label: '차', v: a - b }
    case 'Q':
      return { label: '몫', v: a / b }
    case 'R':
    case 'G':
    case 'D':
      return { label: '시작 수', v: a }
    case 'B':
      return { label: `가운데 ÷ ${n}`, v: b / n }
    case 'A':
      return { label: '합', v: a + b }
    default:
      return { label: '곱', v: a * b }
  }
}
function row(name: string, x: number, y: number) {
  return `<div class="change-row"><b>${name}</b> <span>${x} → ${y}</span> <em>${signed(y - x)}</em></div>`
}
export function changes(m: Mission, first: Solution, second: Solution, step: number) {
  const parts = [row('가운데', first[1], second[1])]
  for (const axis of axes.slice(0, step)) {
    const before = metric(m[axis], line(first, axis)),
      after = metric(m[axis], line(second, axis))
    parts.push(row(axisLabel(axis) + ' · ' + before.label, before.v, after.v))
  }
  return `<div class="changes">${parts.join('')}</div>`
}
