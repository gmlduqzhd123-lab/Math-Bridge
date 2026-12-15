import { costume } from './gifts.ts'
import { gear } from './habitat.ts'
import fur from '../sudari-spec/art/otter.png'

// The original painting is 1254 × 1254. Each joint has its own pivot and an
// overlapping section under the next joint, so steps never squash the face.
const parts = {
  tail: 'M0 750H240Q330 919 504 886L459 1076 396 1100 0 1150Z',
  far: 'M690 1035L842 982 1100 1095V1254H682Z',
  near: 'M397 994L595 1042 632 1117 616 1254H298L342 1118 384 1085Z',
  body: 'M166 550L427 393 982 465 980 710 1136 849 1030 998 933 1082 858 1094 721 1088 680 1140 602 1110 565 1136 382 1119 400 1013 396 926 172 869Z',
  arm: 'M933 535L1041 333H1245V697L949 788 919 702Z',
  head: 'M139 0H1254V351L1002 358 959 457 935 494 891 519 854 554 812 565 741 550 677 544 590 551 473 565 403 582 202 496Z',
}
const piece = (k: keyof typeof parts) =>
  `<g class="joint-${k}"><use href="#coat" clip-path="url(#cut-${k})"/></g>`
export function puppet(world = 0, gift: number | null = null) {
  return `<svg class="puppet" aria-hidden="true" viewBox="0 0 1254 1254">
 <defs><radialGradient id="aura"><stop stop-color="#fff68b" stop-opacity=".89"/><stop offset="1" stop-color="#fff985" stop-opacity="0"/></radialGradient>
 <image id="coat" href="${fur}" width="1254" height="1254"/>
 ${Object.entries(parts)
   .map(([id, d]) => `<clipPath id="cut-${id}"><path d="${d}"/></clipPath>`)
   .join('')}
 <linearGradient id="lid" x1="0" x2="0.28" y2="1"><stop stop-color="#ba6733"/><stop offset="0.55" stop-color="#de9151"/><stop offset="1" stop-color="#ffdcad"/></linearGradient>
 </defs>
 ${piece('tail')}${piece('far')}
 <g class="chest">
 ${piece('arm')}${piece('body')}
 <g class="look">${piece('head')}
 <g class="blink">
 <g fill="url(#lid)"><ellipse cx="633" cy="274" rx="59" ry="60"/><ellipse cx="904" cy="207" rx="47" ry="55" transform="rotate(-31 904 207)"/></g>
 <path d="M600 296Q623 254 669 274M880 227Q898 188 934 208" fill="none" stroke="#3b1709" stroke-width="15" stroke-linecap="round"/>
 </g>
 <g class="thinking-face"><path d="M737 317Q833 314 884 263L898 335 876 425 811 465 758 420Z" fill="#ffdfa9"/><path d="M779 364Q802 347 829 352" stroke="#51220b" stroke-linecap="round" stroke-width="13" fill="none"/></g>
 ${gift !== null ? costume(gift, true) : world < 3 ? gear(world) : ''}</g>${gift !== null ? costume(gift, false) : world >= 3 ? gear(world) : ''}</g>${piece('near')}
 </svg>`
}
