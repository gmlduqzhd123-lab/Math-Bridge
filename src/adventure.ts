import type { Progress } from './progress.ts'
import { totals } from './progress.ts'
import { recordsIn, worlds, size } from './catalog.ts'
const motifs = [
  '<path fill="#65c93d" d="M50 76Q48 42 19 39Q20 64 50 64Q46 33 81 25Q81 58 54 55L54 76Z"/><path d="M32 49L49 63M70 39L53 54" fill="none"/>',
  '<g fill="#ffbd26" stroke="#a05104"><circle cx="50" cy="50" r="17"/><path d="M50 17V25M74 26L68 32M83 50H75M74 74L68 68M50 83V75M26 74L32 68M17 50H25M26 26L32 32" stroke-width="7"/></g>',
  '<path fill="#ae6532" d="M44 60H57V80H44Z"/><path fill="#64c962" d="M49 17L69 42H60L75 58H64L79 71H21L36 56H25L40 42H31Z"/><path d="M51 37V70M38 45L51 55L63 47" fill="none"/>',
  '<path fill="#67dfef" d="M36 20H66L74 63Q85 54 82 72H18Q12 59 26 62Z"/><path d="M44 30L41 57M55 30L58 48M22 75Q30 65 39 75T58 75T78 75" stroke="#fff" stroke-width="5" fill="none"/>',
  '<path d="M19 66H81M23 38V76M77 38V76M24 44Q50 64 77 44M33 49V66M45 54V66M56 54V66M67 49V66" fill="none" stroke="#854c18" stroke-width="6"/><path fill="#ffc431" d="M50 14L55 24L66 25L58 34L60 45L50 39L40 45L42 34L34 25L45 24Z"/>',
  '<path fill="#ff6344" d="M33 24C53 15 61 42 82 30Q75 58 57 52L33 48Z"/><path d="M32 21L28 81" stroke="#81481c" stroke-width="7"/><path fill="#fff29c" d="M46 38L51 29L54 37L62 41L54 44L50 49Z" stroke="none"/>',
]
export function crest(i: number) {
  return `<svg class="crest" aria-hidden="true" viewBox="0 0 100 110" stroke="#624110" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M26 71L16 105 34 99 43 108 51 76 61 108 69 99 86 105 75 69Z" fill="#ea5533"/><circle cx="50" cy="49" r="45" fill="#ffbf3e"/><circle cx="50" cy="48" r="39" fill="#ffed9d" stroke="#fffad3"/><circle cx="50" cy="49" r="34" fill="${['#f6ffe3', '#fff8da', '#dcffe2', '#dcf8ff', '#fff9c1', '#fff1ce'][i]}" stroke="#cd8422" stroke-width="2"/>${motifs[i]}</svg>`
}
export function badges(records: Record<string, Progress>, world = 0) {
  const { bridges, flags } = totals(recordsIn(records, world))
  const { zones: regions, name, flags: goal } = worlds[world]
  const zones = regions.map(
    (_, i) =>
      Array.from(
        { length: 4 },
        (_, j) => records[String(world * size + i * 4 + j + 1).padStart(2, '0')]?.first,
      ).filter(Boolean).length,
  )
  const names = world
    ? ['첫발 배지', ...regions.map((r) => r + ' 배지'), name + ' 배지', name + ' 탐험대장']
    : ['새싹 탐험가', '햇살 배지', '숲속 배지', '폭포 배지', '황금 다리 배지', '수다리 탐험대장']
  const counts = [Math.min(1, bridges), ...zones, bridges, flags]
  const limits = [1, 4, 4, 4, size, goal]
  const labels = ['첫 다리 완성', ...regions, world ? name + ' 완주' : '숲길 완주', '깃발 수집']
  return names.map((name, i) => ({
    name,
    mark: crest(i),
    index: i,
    done: counts[i] === limits[i],
    note: `${labels[i]} · ${counts[i]}/${limits[i]}`,
  }))
}
export function journal(records: Record<string, Progress>, world = 0) {
  const all = badges(records, world)
  return `<p>모은 배지　${all.filter((b) => b.done).length} / 6</p><div class="badges">${all.map((b) => `<section class="${b.done ? 'earned' : 'waiting'}">${b.mark}<h3>${b.name}</h3><p>${b.done ? '✓ 획득 · ' : ''}${b.note}</p></section>`).join('')}</div>`
}

// Join actual marker centers, even after wrapping Korean text or resizing.
export function mountTrail(trail: HTMLElement) {
  const svg = trail.querySelector('svg.pathway')!
  const markers = Array.from(trail.querySelectorAll('.stop'))
  const render = () => {
    const box = trail.getBoundingClientRect()
    const cards = markers.map((el) => el.getBoundingClientRect())
    const coords = cards.map((r) => [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top])
    const links = coords.slice(1).map(([x, y], i) => {
      const [from, top] = coords[i]
      const bend = i === 3 ? 1 : i === 7 ? -1 : 0
      const offset = bend * Math.min(105, box.width * 0.125)
      const d = bend
        ? `M${from} ${top} C ${from + offset} ${top}, ${x + offset} ${y}, ${x} ${y}`
        : `M${from} ${top} Q ${(x + from) / 2} ${(top + y) / 2 + 14} ${x} ${y}`
      const lit = markers[i].closest('.cleared') !== null
      const built = markers[i].classList.contains('done')
      return `<g clip-path="url(#between-cards)" class="${lit ? 'bright-path' : ''}"><path d="${d}" stroke="#643612" stroke-width="${built ? 22 : 14}"/><path d="${d}" stroke="${built ? '#ffc657' : '#ffe4a1'}" stroke-width="${built ? 18 : 10}"/><path d="${d}" stroke="${built ? '#9d4816' : '#b17937'}" stroke-dasharray="${built ? '2 11' : '1 12'}" stroke-width="${built ? 17 : 5}" stroke-linecap="${built ? 'butt' : 'round'}"/></g>`
    })
    // Cut the card interiors out of the trail itself, including after a rotation or a font resize.
    const holes = cards.map(
      (r) =>
        `M${r.left - box.left + 2} ${r.top - box.top + 2}h${r.width - 4}v${r.height - 4}h-${r.width - 4}Z`,
    )
    svg.innerHTML = `<defs><clipPath id="between-cards"><path clip-rule="evenodd" d="M-120 -120H${box.width + 120}V${box.height + 120}H-120Z ${holes.join(' ')}"/></clipPath></defs>${links.join('')}`
  }
  const observer = new ResizeObserver(render)
  observer.observe(trail)
  markers.forEach((el) => observer.observe(el))
  render()
  return () => observer.disconnect()
}
