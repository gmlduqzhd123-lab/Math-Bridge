import { btn } from './controls.ts'
export const gifts = ['새싹 왕관', '연꽃 모자', '도토리 가방', '눈꽃 목도리', '별빛 왕관']
const star =
  '<path d="M0-95L29-34 98-24 50 23 63 94 0 59-63 94-50 23-98-24-29-34Z" fill="#ffe25f" stroke="#9b5413" stroke-width="12"/><path d="M-29-25L0-74 14-38" fill="none" stroke="white" stroke-width="11"/>'
const flake = Array.from(
  { length: 6 },
  (_, i) =>
    `<path transform="rotate(${i * 60})" d="M0 0V-58M-18-40L0-26 18-40" stroke="white" fill="none" stroke-width="10"/>`,
).join('')
const leaf =
  '<path d="M0 28Q-112 64-142-72Q-28-85 0 28M0 28Q-12-98 139-112Q120 21 0 28" fill="#8bdb38" stroke="#295c27" stroke-width="13"/><path d="M-80-26L0 27 78-57" stroke="#e1ff8a" fill="none" stroke-width="14"/>'
export function adorn(i: number) {
  const shape = [
    `<path d="M-242-55L-125 3 0-109 121 0 248-61 212 95Q0 47-207 121Z" fill="#ffcd42"/><path d="M-198 67Q0 5 210 54" stroke="#fff3a2" fill="none" stroke-width="31"/><g transform="translate(0 -64)">${leaf}</g><circle cy="21" r="42" fill="#2daa60"/>`,
    `<ellipse cy="59" rx="291" ry="63" fill="#75b945" stroke="#235f37"/>${[-65, -32, 0, 32, 65].map((a, j) => `<path transform="translate(0 35) rotate(${a})" d="M0 0Q-142-78 0-226Q133-88 0 0" fill="${j % 2 ? '#ff92b9' : '#ffd1e2'}" stroke="#ae355c" stroke-width="10"/>`).join('')}<ellipse cy="45" rx="94" ry="38" fill="#ffe148"/>`,
    `<path d="M383-310Q236-172 57 22" stroke="#744127" fill="none" stroke-width="68"/><path d="M383-310Q236-172 57 22" fill="none" stroke="#f2bd5d" stroke-width="39"/><path d="M-130-18Q-164 144 0 217Q169 158 125-30" fill="#c77a31"/><path d="M-158 1Q-158-142-14-145L12-192 48-174 37-133Q158-121 158 2Q0 59-158 1Z" fill="#7b3e18"/><path d="M-114-46Q-10-98 99-50" fill="none" stroke="#dca458" stroke-width="18"/><circle cy="29" r="29" fill="#ffdd52"/>`,
    `<path d="M-171 35L-275 284L-119 332L0 49" fill="#2593c3"/><path d="M-268-58Q-90 57 227-65Q317-16 251 61Q-43 169-298 50Z" fill="#72dfff"/><g transform="translate(-181 198)">${flake}</g>${[-199, -48, 109].map((x) => `<g transform="translate(${x} 40) scale(.74)">${flake}</g>`).join('')}`,
    `<path d="M-274-112L-122-10 0-166 126-5 270-114 216 87Q0 43-221 100Z" fill="#8150c6"/><path d="M-212 67Q0 4 216 67" stroke="#ffc853" stroke-width="48" fill="none"/>${[-1, 0, 1].map((x) => `<g transform="translate(${x * 208} ${x ? -69 : -119}) scale(${x ? 0.68 : 1.06})">${star}</g>`).join('')}<circle cy="30" r="44" fill="#fff3b1"/>`,
  ][i]
  return shape
    ? `<g class="worn-gift" data-gift="${i}" stroke="${i === 3 ? '#134f78' : '#703610'}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">${shape}</g>`
    : ''
}
export function costume(i: number, head: boolean) {
  if (head !== [0, 1, 4].includes(i)) return ''
  const position =
    i === 2
      ? 'translate(388 821) rotate(-8)'
      : i === 3
        ? 'translate(622 558)'
        : 'translate(619 95) rotate(-12)'
  return `<g transform="${position}">${adorn(i)}</g>`
}
export function wardrobe(i: number, unlocked: boolean, wearing: number | null) {
  const active = wearing === i
  return `<div class="wardrobe"><svg viewBox="-380 -310 780 680" aria-hidden="true">${adorn(i)}</svg><span>${gifts[i]}<small>${!unlocked ? '다리 12개를 이으면 받아요' : active ? '착용 중' : '완주 기념품'}</small></span>${unlocked ? btn('wear-' + i, active ? '벗기' : '착용', active ? 'teal' : 'honey', gifts[i] + (active ? ' 벗기' : ' 착용'), `aria-pressed="${active}"`) : ''}</div>`
}
