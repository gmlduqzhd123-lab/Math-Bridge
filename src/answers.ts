import { solutions } from './coaching.ts'
import type { Mission, Solution, Board } from './rules.ts'
import { positions } from './board.ts'
import { axisLabel, operator } from './content.ts'
export function profile(m: Mission) {
  const all = solutions(m)
  const centers = [...new Set(all.map((row) => row[1]))].sort((a, b) => a - b)
  const kept =
    m.challenge === 'fill' && m.start
      ? all.filter((row) => m.start!.every((v, i) => v === null || row[i] === v))
      : undefined
  return {
    all,
    centers,
    kept,
    kind:
      all.length === 1
        ? '정답 찾기'
        : centers.length > 1 && m.allowNewCenter
          ? '다른 가운데 찾기'
          : '여러 방법 찾기',
  }
}

export function difference(a: Solution, b: Solution) {
  if (a[1] !== b[1]) return 'center'
  if (a.some((n) => !b.includes(n))) return 'numbers'
  if (a.some((n, i) => n !== b[i])) return 'order'
  return 'same'
}
export function praise(a: Solution, b: Solution) {
  const kind = difference(a, b)
  if (kind === 'center')
    return `가운데를 ${a[1]}에서 ${b[1]}${[0, 3, 6].includes(b[1] % 10) ? '으로' : '로'} 바꿔 두 규칙을 맞췄어!`
  if (kind === 'numbers')
    return `가운데는 그대로 두고 ${b.filter((v) => !a.includes(v)).join(', ')} 카드로 새 길을 찾았어!`
  if (kind === 'order') return '같은 카드로 자리를 바꿔도 두 규칙이 맞네!'
  return '첫 풀이와 같아. 다른 배치도 찾아볼까?'
}

// Cover the last slot without revealing the answer or assuming that the other four are correct.
export function think(m: Mission, b: Board, slot: number) {
  if (slot === 1) return '가운데에 어떤 수를 놓아야 두 줄이 모두 맞을까?'
  const k = slot < 3 ? 'horizontal' : 'vertical'
  const row = k === 'horizontal' ? [0, 1, 2] : [3, 1, 4]
  const rule = m[k],
    n = rule.slice(1)
  const [x, y, z] = row.map((i) => (i === slot || b[i] === null ? '□' : b[i]))
  const sign = operator(rule)
  const q = sign
    ? `${x} ${sign} ${y} = ${z}`
    : rule[0] === 'S'
      ? `${x} + ${y} + ${z} = ${n}`
      : rule[0] === 'F'
        ? `${n} ÷ □의 나머지가 0일까?`
        : rule[0] === 'B'
          ? `□ ÷ ${n}의 나머지가 0일까?`
          : `${x} → ${y} → ${z} · ${rule[0] === 'G' ? '두 배씩' : n + '씩 ' + (rule[0] === 'D' ? '커져' : '작아져')}`
  return `${axisLabel(k)} · ${q}`
}
export const changedPlaces = (a: Board, b: Board) => positions.filter((_, i) => a[i] !== b[i]).join(', ')

export function exampleOrder(m: Mission) {
  const { all, centers, kept } = profile(m)
  const listed = new Set<Solution>()
  const add = (b: Solution | undefined) => {
    if (b) listed.add(b)
  }
  if (m.id === '04') {
    add(all.find((row) => row.join() === '3,4,5,2,6'))
    add(all.find((row) => row.join() === '2,3,7,1,5'))
  }
  kept?.forEach(add)
  for (const c of centers) add(all.find((row) => row[1] === c))
  all.forEach(add)
  return [...listed]
}
