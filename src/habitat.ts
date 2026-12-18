import { friends } from './party.ts'
import { challengeOf } from './catalog.ts'
import { label } from './content.ts'
import type { Mission } from './rules.ts'

const flower = `<g stroke="#b45948" stroke-width="7">${Array.from({ length: 5 }, (_, i) => `<ellipse rx="43" ry="67" cy="-49" transform="rotate(${i * 72})" fill="#ffbdd2"/>`).join('')}<circle r="42" fill="#ffe363"/></g>`
export function gear(index: number) {
  switch (index) {
    case 1:
      return `<g transform="translate(405 220) rotate(-27)"><path d="M-70 0Q-202 45-156-64Q-88-69-70 0M-61-53Q-113-163 34-150L-12-72Z" fill="#97cc38" stroke="#456323" stroke-width="9"/>${flower}</g>`
    case 2:
      return `<g transform="translate(584 77) rotate(-14)" stroke="#693715" stroke-width="12"><path fill="#bf7341" d="M-288 62Q-263-122 -140-124Q-31-86 87-131Q230-150 264 52Z"/><path fill="#78431e" d="M-282-6Q-18 60 250-20L265 47Q-20 122-288 54Z"/><rect x="-49" y="18" width="97" height="57" rx="9" fill="#ffd86b"/><path d="M-324 11Q-5 84 352-14Q380 69 286 82Q-157 162-373 62Q-445-5-324 11Z" fill="#ecae55"/><path d="M-356 34Q-12 119 316 29" fill="none" stroke="#ffd989"/></g>`
    case 3:
      return `<g transform="translate(620 552) rotate(3)" stroke="#125076" stroke-width="12" stroke-linejoin="round"><path d="M-62-35L-236 284L-95 324L39-5" fill="#3d9bd5"/><path d="M-191 200L-60 245M-163 137L-38 185" stroke="white" stroke-width="32"/><path d="M-286-42Q-100 12 248-63Q303-50 268 50Q-37 158-302 52Z" fill="#3398dc"/><path d="M-210-9L-209 76M-78 10L-73 82M64-2L70 69M192-35L204 49" stroke="#e4ffff" stroke-width="34"/></g>`
    case 4:
      return `<g transform="translate(1034 674)" stroke="#733719" stroke-width="13"><circle cy="81" r="208" fill="url(#aura)" stroke="none"/><path d="M-62 33Q-45-117 58 33" fill="none"/><rect x="-72" y="40" width="144" height="156" rx="20" fill="#ffd84c"/><path fill="#538175" d="M-101 45L-51 2H49L94 45ZM-88 181H85V212H-88Z"/><path fill="#fffad1" stroke="none" d="M4 63L18 107L51 118L14 126L-3 165L-15 126L-51 118L-15 106Z"/></g>`
    default:
      return ''
  }
}

const petals = ['#fff398', '#ff91c5', '#ff9736', '#c8f9ff', '#ccb2ff']
export function growth(
  world: number,
  count: number,
  final: boolean,
  met: boolean,
  buddy: number | null,
  reunion: boolean,
  teacher: boolean,
  touch = false,
) {
  const extras = []
  if (count >= 3)
    extras.push(
      `<svg class="sprouts" viewBox="0 0 520 264">${[0, 1, 2].map((i) => `<g transform="translate(${95 + i * 157} ${i === 1 ? 90 : 143}) scale(.7)"><path d="M0 0V207M0 170Q-124 150-130 61Q-66 53 0 126Q42 90 135 98Q87 176 0 170" fill="#89cc34" stroke="#427821" stroke-width="13"/>${flower.replaceAll('#ffbdd2', petals[world])}</g>`).join('')}</svg>`,
    )
  if (count >= 6)
    extras.push(
      `<svg class="butterfly" viewBox="0 0 88 66" stroke="#643917" stroke-width="3"><path fill="#ffce26" d="M44 35Q6-22 3 15Q3 32 26 37Q8 57 28 61Q41 59 44 38Q56 73 68 54Q76 43 62 36Q92 24 82 5Q67-3 44 35Z"/><path d="M32 10L44 34 56 10M44 28V49" fill="none"/><path d="M12 11L27 27M74 11L61 27" stroke="white" stroke-width="6"/></svg><svg class="birds" viewBox="0 0 140 68" stroke="#fafef6" fill="none" stroke-width="7" stroke-linecap="round"><path d="M5 39Q23 27 47 52Q56 31 77 28M76 15Q91 7 103 23Q113 7 131 7"/></svg>`,
    )
  if (count >= 9 || final)
    extras.push(
      `<div class="bunting">${Array.from({ length: 7 }, (_, i) => `<i style="--n:${i}"></i>`).join('')}</div>`,
    )
  if (!teacher) extras.push(friends(world, buddy, met, reunion, touch))
  return `<div class="wildlife">${extras.join('')}</div>`
}
export function brief(m: Mission, simple = false) {
  switch (challengeOf(m)) {
    case 'fill':
      return '빈칸 두 곳을 채워 줘!'
    case 'restore':
      return '두 수를 바꿔서 고쳐 줘!'
    case 'switch':
      return `세로만 바뀌었어! <br>${label(m.previous!, true, simple)} → ${label(m.vertical, true, simple)}`
    case 'spare':
      return '마지막에 어떤 수가 남을까?'
    case 'final':
      return '마지막 다리도 이어 줘!'
    default:
      return ['이번엔 어디부터 놓아 볼까?', '가운데 수는 두 길에 모두 써.', '어느 줄부터 맞춰 볼까?'][
        Number(m.id) % 3
      ]
  }
}
