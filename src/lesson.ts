import { type Mission, type Axis, type Board, type Solution, axes, fits } from './rules.ts'
import { move } from './board.ts'
import { expression } from './learning.ts'
import { operator, axisLabel } from './content.ts'
import { solutions } from './coaching.ts'

export const places = (axis: Axis) => (axis === 'horizontal' ? [0, 1, 2] : [3, 1, 4])
export function completed(m: Mission, b: Board, axis: Axis) {
  const line = places(axis).map((i) => b[i])
  return !line.includes(null) && fits(m[axis], line as number[])
}
export function nextLine(m: Mission, b: Board) {
  return axes.find((axis) => !completed(m, b, axis))
}
export function suggestSpace(m: Mission, b: Board) {
  if (b[1] === null) return 1
  const axis = nextLine(m, b)
  return (axis && places(axis).find((i) => b[i] === null)) ?? b.indexOf(null)
}
export function sample(m: Mission, axis: Axis) {
  const rule = m[axis],
    n = Number(rule.slice(1)),
    ids = places(axis)
  // Use an illustration outside the solution set whenever possible.
  const valid = solutions(m).map((row) => ids.map((i) => row[i]).join())
  if (rule.startsWith('B')) {
    // Leave the original tile set even when every multiple on the tray is a possible answer.
    let k = 3
    while (m.tiles.includes(k * n)) k++
    return [n, 2 * n, k * n]
  }
  let spare: Solution | undefined
  const limit = Math.max(12, n || 0)
  for (let x = 1; x <= limit; x++)
    for (let y = 1; y <= limit; y++) {
      if (x === y) continue
      for (let z = 1; z <= limit; z++) {
        if (z === x || z === y || !fits(rule, [x, y, z])) continue
        const row = [x, y, z]
        spare ??= row
        if (!valid.includes(row.join())) return row
      }
    }
  return spare ?? places(axis).map((i) => solutions(m)[0][i])
}
export function showExample(root: HTMLElement, m: Mission, axis: Axis, reduced: boolean) {
  const button = root.querySelector<HTMLElement>('.rule.' + axis + ' .rule-read')
  if (!button) return
  root.querySelectorAll('.example-strip').forEach((e) => e.remove())
  const [x, y, z] = sample(m, axis)
  const rule = m[axis],
    k = rule[0],
    n = rule.slice(1)
  const hop = k === 'D' ? '+' + n : k === 'R' ? '−' + n : k === 'G' ? '×2' : ''
  const formula = hop
    ? [x, hop, y, hop, z]
    : k === 'S'
      ? [x, '+', y, '+', z, '=' + n]
      : k === 'F' || k === 'B'
        ? [n + (k === 'F' ? '의 약수' : '의 배수'), x, y, z]
        : [x, operator(k), y, '=', z]
  const strip = document.createElement('span')
  strip.setAttribute('aria-hidden', 'true')
  strip.className = 'example-strip'
  strip.innerHTML =
    '<span class="sample-sums">' +
    formula
      .map((part) => (typeof part === 'number' ? '<b>' + part + '</b>' : '<i>' + part + '</i>'))
      .join('') +
    '</span>'
  button.append(strip)
  const sums = strip.firstElementChild as HTMLElement
  strip.insertAdjacentHTML('beforeend', '<small>예시</small>')
  const ratio = Math.min(1, (button.clientWidth - 6) / Math.max(1, sums.offsetWidth))
  sums.style.transform = 'scale(' + ratio + ')'
  if (!reduced) {
    const dots = Array.from(sums.querySelectorAll('b'))
    dots.forEach((dot, i) =>
      dot.animate(
        [
          { background: '#ffdb41', color: '#382304' },
          { background: '#ffdb41', color: '#382304' },
        ],
        { delay: 150 + i * 960, duration: 950 },
      ),
    )
    const pet = root.querySelector('.otter .puppet')
    if (pet)
      pet.animate(
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(-12%) rotate(-6deg)', offset: 0.3 },
          { transform: 'translateY(0)', offset: 0.65 },
          { transform: 'translateY(0)' },
        ],
        { duration: 960, iterations: 3, easing: 'ease-out' },
      )
  }
  setTimeout(() => strip.remove(), 3400)
}
export function previewAt(m: Mission, b: Board, value: number, slot: number, calculate: boolean) {
  const draft = { board: b, undo: [], checked: false }
  if (!move(m, draft, value, slot)) return ''
  return axes
    .filter((a) => places(a).includes(slot))
    .map((a) => axisLabel(a) + ' ' + expression(m, a, draft.board, calculate))
    .join('\n')
}
