import lake from './paint/lake.webp'
import canyon from './paint/canyon.webp'
import snow from './paint/snow.webp'
import cave from './paint/cave.webp'
import pets from './paint/friends.webp'
import forest from './paint/forest.webp'
import small from './paint/forest-small.webp'
import otter from './paint/otter.webp'
const glyphs: Record<string, string> = {
  undo: '<path stroke-width="4" d="M7 10h7.5a5 5 0 0 1 0 10H11"/><path fill="currentColor" d="M10 4 3 10l7 6z"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-6v6h6"/>',
  check: '<path stroke-width="3.5" d="m3 12 6 6 12-13"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  right: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  bulb: '<path d="M9 17c0-4-3.5-4-3.5-8A6.5 6.5 0 0 1 18.5 9c0 4-3.5 4-3.5 8zM10 20h4m-3 2h2M2 6l1 1m18 0 1-1"/><path stroke="#fff" d="M9 8q.3-2 3-2"/>',
  sound: '<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2z"/><path d="M16 8q3 4 0 8m3-11q6 7 0 14"/>',
  mute: '<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2z"/><path d="m16 9 6 6m0-6-6 6"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="3" fill="currentColor"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/><circle cx="12" cy="16" r="1" fill="white" stroke="white"/>',
  book: '<path d="M3 4q5-2 9 1 4-3 9-1v16q-5-2-9 1-4-3-9-1zM12 5v16"/>',
  teacher: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="m6 22 4-5m8 5-4-5M7 10l3 2 6-5"/>',
  pair: '<circle cx="8" cy="7" r="4"/><path d="M1 21v-2a7 6 0 0 1 14 0v2M16 4a4 4 0 0 1 0 8m2 2q5 1 5 7"/>',
  solo: '<circle cx="12" cy="7" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/>',
  qr: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM21 14v3m-7 4h4m3 0h.1"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M10 2h4l1 3 2 1 3-.3 2 3.5-2 2v2l2 2-2 3.5-3-.4-2 1-1 3h-4l-1-3-2-1-3 .4-2-3.5 2-2v-2l-2-2 2-3.5 3 .3 2-1z"/>',
  flag: '<path stroke="#75390e" d="M5 22V2"/><path stroke="#b22c12" fill="#ff513a" d="M6 3c7-4 8 5 16 1q-4 9-10 7l-6-1z"/>',
  bridge: '<path d="M2 5v15M22 5v15M2 9q10 6 20 0M2 16q10 6 20 0M7 11v7m5-6v7m5-8v7"/>',
  map: '<path fill="#a8da4a" stroke="#fff9d6" stroke-width="1.6" d="m1 6 6-3 7 3 8-3v16l-8 3-7-3-6 3z"/><path d="m2 15 5-5 6 6 8-4" stroke="#598b38" stroke-dasharray="1 2" stroke-width="1.3"/><path stroke="#fff9" stroke-width="1" d="M7 4v15m7-13v15"/><path stroke="#c04118" stroke-width=".8" fill="#ff653a" d="M18 12c-10-13 10-13 0 0Z"/><circle fill="#fff4d6" stroke="none" cx="18" cy="5.8" r="1.7"/>',
  paw: '<g fill="currentColor" stroke="none"><ellipse cx="12" cy="17" rx="7.5" ry="5.5"/><ellipse cx="4" cy="10" rx="2.6" ry="3.2"/><ellipse cx="9.4" cy="5.6" rx="2.6" ry="3.2"/><ellipse cx="15.8" cy="5.8" rx="2.6" ry="3.2"/><ellipse cx="21" cy="11" rx="2.6" ry="3.2"/></g>',
  down: '<path d="M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5"/>',
}
export const icon = (name: string) =>
  `<svg aria-hidden="true" class="icon ${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]}</svg>`
const letters =
  'M66 43Q58 68 26 79M57 60Q71 72 94 78M16 104L102 98M60 106L63 133 M174 55L132 59L135 110L171 103M201 44V126M204 81H217 M252 48L293 50L291 81L247 79L245 113L290 115M328 50L324 132'
export const logo = `<svg class="logo" role="img" aria-label="수다리" viewBox="-10 0 367 166" stroke-linecap="round" stroke-linejoin="round" fill="none">
<defs><linearGradient id="cream" x2="0" y2="1"><stop stop-color="#fffef0"/><stop offset="1" stop-color="#ffe8b5"/></linearGradient></defs>
<path d="${letters}" transform="translate(0 7)" stroke="#001d22" stroke-width="52"/>
<path d="${letters}" stroke="#003a3b" stroke-width="48"/>
<path d="${letters}" transform="translate(0 4)" stroke="#301a0d" stroke-width="29"/>
<path d="${letters}" stroke="#fff" stroke-width="23"/>
<path d="${letters}" stroke="url(#cream)" stroke-width="21"/>
<path fill="#b6ed27" d="M303 42q-3-16-17-14Q259 27 262 7Q293 1 303 21Q313 0 339 6Q340 28 315 28L308 43Z" stroke="#00282a" stroke-width="7"/><path d="M275 14q23 2 30 23 4-17 24-24" stroke="#56800d" stroke-width="3"/></svg>`
const riverLight = `<div class="ambience" aria-hidden="true"><i class="waterfall"></i>${[
  [29, 34],
  [70, 38],
  [22, 65],
  [63, 67],
  [33, 74],
  [55, 25],
  [39, 57],
  [76, 59],
]
  .map(([x, y], i) => `<i class="glint" style="left:${x}%;top:${y}%;--delay:${i * 0.83}s"></i>`)
  .join(
    '',
  )}${[0, 1].map((i) => `<svg class="leaf l${i}" viewBox="0 0 30 30"><path d="M4 25Q1 5 27 3Q28 27 4 25" fill="${i ? '#ffdc40' : '#b6ed43'}" stroke="#65941a"/><path d="M0 29L21 10" stroke="#6d8c1e" stroke-width="2"/></svg>`).join('')}</div>`
export const landscapes = [forest, lake, canyon, snow, cave]
export const backdrop = (world = 0) =>
  `<img class="forest" alt="" src="${landscapes[world]}" ${world === 0 ? `srcset="${small} 960w, ${forest} 1536w" sizes="(max-width: 640px) 96vw, 100vw"` : ''} draggable="false" fetchpriority="high">${riverLight}`
export function animal(i: number) {
  const left = [0, 382, 756, 1278, 1732][i]
  const width = [420, 360, 520, 454, 440][i]
  return `<svg class="animal pet-${i}" aria-hidden="true" width="${width}" height="648" viewBox="0 0 ${width} 648" preserveAspectRatio="xMidYMax meet"><svg width="${width}" height="648" overflow="hidden"><image href="${pets}" x="${-left}" width="2172" height="724"/></svg></svg>`
}
// The two ears and the fox's tail pivot on their attachment points in the supplied sprite.
export function livelyAnimal(i: number) {
  if (i !== 0 && i !== 3) return animal(i)
  const path =
    i === 0
      ? 'M109 160L119 0H420V212L270 249L230 203L186 171Z'
      : 'M253 403L306 331H454V634H299L284 566L296 515Z'
  const sprite = animal(i)
  const media = sprite.match(/<image [^>]+\/>/)![0]
  return sprite.replace(
    media,
    `<defs>
  <clipPath id="paw-still-${i}"><path d="M0 0H454V648H0Z ${path}" clip-rule="evenodd"/></clipPath>
  <clipPath id="paw-move-${i}"><path d="${path}"/></clipPath></defs>
  <g clip-path="url(#paw-still-${i})">${media}</g><g class="wiggle-part" clip-path="url(#paw-move-${i})">${media}</g>`,
  )
}
export const friend = `<div class="otter" aria-hidden="true"><img src="${otter}" alt="" draggable="false"><span hidden>${icon('paw')}</span></div>`
export const flag = `<svg class="pole" viewBox="0 0 165 243" aria-hidden="true">
<defs><linearGradient id="pole"><stop stop-color="#623115"/><stop offset=".24" stop-color="#b06524"/><stop offset=".55" stop-color="#ffc66c"/><stop offset=".8" stop-color="#8f450f"/><stop offset="1" stop-color="#562808"/></linearGradient>
<linearGradient id="silk" x2="1" y2=".5"><stop stop-color="#ff9c3d"/><stop offset=".2" stop-color="#ff4d19"/><stop offset=".47" stop-color="#e23316"/><stop offset=".76" stop-color="#ff6728"/><stop offset="1" stop-color="#ff3015"/></linearGradient></defs>
<path fill="#746348" d="M0 228l8-27 19-9 25 7 10 31-24 6z"/><path fill="#ffdb89" d="M8 201l19-9 25 7-15 8z"/><path fill="#b38a59" d="M8 201l29 6-5 25-32-4z"/>
<rect x="21" y="16" width="22" height="186" rx="6" fill="url(#pole)" stroke="#713b14" stroke-width="2"/>
<path class="silk" d="M41 35C92 24 99 94 163 59Q137 111 94 113Q54 104 41 119Z" fill="url(#silk)" stroke="#ffae5e" stroke-width="3"/>
<circle cx="32" cy="18" r="16" stroke="#713b14" stroke-width="2" fill="url(#pole)"/><ellipse cx="26" cy="10" rx="6" ry="4" fill="#fff1bb"/>
<path d="M18 36l26 4m-26 4 26 4m-26 58 26 4m-26 4 26 4" stroke="#6e3506" stroke-width="9" stroke-linecap="round"/><path d="M18 34l26 4m-26 4 26 4m-26 58 26 4m-26 4 26 4" stroke="#ffc46a" stroke-width="5" stroke-linecap="round"/></svg>`
export const bridge = `<div class="bridge" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i style="--tilt:${((i * 7) % 9) - 4}deg;--y:${((i * 11) % 9) - 4}%"></i>`).join('')}<b></b><b></b></div>`
export const arrow = (vertical: boolean) =>
  `<svg aria-hidden="true" class="arrow" viewBox="0 0 62 48"><path transform="${vertical ? 'rotate(90 31 24)' : ''}" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="4" d="M11 18H33V8L51 24 33 40V30H11Z"/></svg>`
