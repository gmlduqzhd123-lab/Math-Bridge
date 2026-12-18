import { initial } from './board.ts'
import { exampleBoard, fits, isWinningBoard, solveCenter, type Mission, type Solution } from './rules.ts'
import type { Progress } from './progress.ts'
import { label, type Teaching } from './content.ts'

export const difficulties = ['쉬움', '보통', '도전'] as const
export type Difficulty = 0 | 1 | 2
export const difficultyHelp = [
  '몇 칸을 미리 채우고 계산을 도와줘요. 일반 문제는 필요한 타일만 보여 줘요.',
  '첫 세 다리를 차근차근 배워요. 카드가 최대 8장 나오고 마지막 한 칸에는 숫자만 눌러도 돼요.',
  '최대 9장에서 골라 마지막 칸까지 직접 놓아요. 도움이 필요하면 힌트를 눌러요.',
]
export const openings = [
  '첫걸음이야! 아래에서 숫자 4를 눌러 줘.',
  '세로는 다 놓았어. 양옆을 채워 볼까?',
  '가운데에서 출발해 두 길을 이어 줘!',
]
export function prepareStart(m: Mission, p: Progress, difficulty: Difficulty) {
  if (p.phase !== 'play' && p.phase !== 'practice') return
  p.board = p.phase === 'play' && p.source ? p.source.slice() : initial(m)
  if (p.phase === 'play' && p.intro && difficulty !== 2) {
    const b = exampleBoard(m)
    if (p.intro === 1) p.board = [1, 3, 5, 2, null]
    if (p.intro === 2) p.board = [null, b[1], null, b[3], b[4]]
    if (p.intro === 3) p.board = [null, b[1], null, null, null]
    return
  }
  if (difficulty !== 0 || m.start) return
  const [l, c, , u] = exampleBoard(m)
  p.board = [l, c, null, u, null]
}
// A saved position always takes precedence over a new difficulty setting.
export function trayFor(m: Mission, p: Progress, easy: boolean) {
  if (!easy || p.phase === 'retry' || m.previous || m.challenge === 'restore' || m.challenge === 'spare')
    return m.tiles
  const chosen = exampleBoard(m)
  return p.board.every((v) => v === null || chosen.includes(v)) ? chosen : m.tiles
}

// Generate a short, deterministic rotation from intersections of two valid lines.
// Only the index is persisted. The original mission and both scored boards stay unchanged.
const cache = new WeakMap<Mission, Mission[]>()
export function variations(m: Mission) {
  const cached = cache.get(m)
  if (cached) return cached
  let seed = Number(m.id) * 6719
  function shuffle<T>(values: T[]) {
    for (let i = values.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const j = seed % (i + 1)
      ;[values[i], values[j]] = [values[j], values[i]]
    }
    return values
  }
  const limit = Number(m.id) <= 5 ? 10 : Math.max(16, ...m.tiles)
  const out: Mission[] = []
  const unique = new Set([m.tiles.join(',')])
  // Constraints such as two common factors sometimes need a wider tile pool.
  for (const max of [limit, 24, 36]) {
    const pool = Array.from({ length: max }, (_, i) => i + 1)
    const lines = (rule: string, center: number) => {
      const rows: [number, number, string][] = []
      for (const a of pool)
        for (const b of pool) {
          if (a === b || a === center || b === center) continue
          const sum = a + b + center
          const code = rule.startsWith('S') ? 'S' + sum : rule
          if (code.startsWith('S') && (sum > Math.max(13, Number(rule.slice(1)) + 6) || code === rule))
            continue
          if (fits(code, [a, center, b])) rows.push([a, b, code])
        }
      return shuffle(rows)
    }
    const byCenter: Mission[][] = []
    for (const c of shuffle([...pool])) {
      const horizontal = lines(m.horizontal, c)
      if (!horizontal.length) continue
      const vertical = lines(m.vertical, c)
      const candidates: Mission[] = []
      outer: for (const [l, r, h] of horizontal)
        for (const [u, d, v] of vertical) {
          const solution = [l, c, r, u, d]
          if (new Set(solution).size !== 5) continue
          const extras = shuffle(pool.filter((n) => !solution.includes(n)))
          const tiles = solution.concat(extras.slice(0, m.tiles.length - 5)).sort((a, b) => a - b)
          if (unique.has(tiles.join(','))) continue
          const variant: Mission = {
            id: m.id,
            title: m.title,
            tiles,
            horizontal: h,
            vertical: v,
            lockedCenter: m.lockedCenter === null ? null : c,
            allowNewCenter: false,
            question: '새 숫자로 두 규칙을 어떻게 맞췄나요?',
            hintAxes: ['horizontal', 'vertical'],
          }
          if (!isWinningBoard(variant, solution)) continue
          unique.add(tiles.join(','))
          candidates.push(variant)
          if (candidates.length >= 6) break outer
        }
      if (candidates.length) byCenter.push(candidates)
      if (byCenter.length >= 6) break
    }
    for (let n = 0; n < 6 && out.length < 6; n++)
      for (const group of byCenter) {
        if (group[n] && out.length < 6) out.push(group[n])
      }
    if (out.length === 6) break
  }
  if (!out.length) throw Error('연습 문제 생성 실패 ' + m.id)
  cache.set(m, out)
  return out
}
export function playingMission(base: Mission, p: Progress) {
  return p.variant !== undefined && (p.phase === 'practice' || p.phase === 'practiceResult')
    ? (variations(base)[p.variant] ?? base)
    : base
}
export function practiceHints(m: Mission, p: Progress, simple = false): Teaching {
  const center = p.board[1]
  const candidate = center !== null ? solveCenter(m, center) : undefined
  return {
    hint1: '가로 규칙은 ‘' + label(m.horizontal, false, simple) + '’예요. 양쪽 수를 먼저 생각해 봐요.',
    hint2: candidate
      ? '가운데 ' + center + '에 맞는 세로의 두 수를 찾아요. 위에 ' + candidate[3] + '부터 놓아 볼까요?'
      : '세로 규칙은 ‘' + label(m.vertical, true, simple) + '’예요. 두 줄에 모두 쓸 수 있는 가운데를 찾아요.',
    teacherNote: '',
  }
}
export function retryTip(m: Mission, p: Progress) {
  if (p.phase === 'retry' && p.board[1] === p.first?.[1]) return '이번엔 가운데를 먼저 바꿔 봐!'
  if (p.board.includes(null)) return '빈칸을 먼저 눌러도 돼!'
  const horizontal = fits(m.horizontal, p.board.slice(0, 3) as Solution)
  const vertical = fits(m.vertical, [p.board[3], p.board[1], p.board[4]] as Solution)
  if (horizontal !== vertical)
    return horizontal ? '가로 성공! 세로를 다시 볼까?' : '세로 성공! 가로를 다시 볼까?'
  return p.checks >= 2 ? '힌트를 눌러 한 줄씩 살펴봐!' : '가운데를 두 줄에 같이 써 봐!'
}

export interface Bonus {
  title: string
  prompt: string
  choices: string[]
  answer: number
  proof: string
  wrong?: number
  done?: boolean
}
function puzzle(
  title: string,
  prompt: string,
  choices: string[],
  correct: string,
  proof: string,
  seed: number,
): Bonus {
  const offset = seed % choices.length
  const order = [...choices.slice(offset), ...choices.slice(0, offset)]
  return { title, prompt, choices: order, answer: order.indexOf(correct), proof }
}
// One optional, self-contained question per new zone badge. No score or storage.
export function bonusFor(zone: number, simple = false): Bonus {
  const n = 2 + Math.floor(zone / 3)
  const triple = (x: number) => [String(x - 1), String(x), String(x + 1)]
  const ask = (name: string, q: string, opts: string[], right: string, why: string) =>
    puzzle(name, q, opts, right, why, zone)
  switch (zone % 7) {
    case 0:
      return ask(
        '사라진 숫자',
        `${n + 1} + ? = ${2 * n + 4}`,
        triple(n + 3),
        String(n + 3),
        `${n + 1} + ${n + 3} = ${2 * n + 4}`,
      )
    case 1:
      return ask(
        '비밀 규칙',
        `${n} → ${n + 2} → ${n + 4} · 어떤 규칙일까?`,
        [1, 2, 3].map((n) => label('D' + n, false, simple)),
        label('D2', false, simple),
        '두 번 모두 2만큼 커져요.',
      )
    case 2: {
      const bad = zone % 2 === 0 ? '세로' : '가로'
      const h = 2 * n + 1 + (bad === '가로' ? 1 : 0)
      const v = 2 * n + 3 + (bad === '세로' ? 1 : 0)
      return ask(
        '수달의 실수',
        `어느 줄이 틀렸을까?<br>가로　${n} + ${n + 1} = ${h}　·　세로　${n + 2} + ${n + 1} = ${v}`,
        ['가로', '세로'],
        bad,
        bad +
          '를 고쳤어! ' +
          (bad === '가로' ? `${n} + ${n + 1} = ${2 * n + 1}` : `${n + 2} + ${n + 1} = ${2 * n + 3}`),
      )
    }
    case 3:
      return ask(
        '뒤바뀐 숫자',
        `${n + 1} → ${n} → ${n + 2} · 1씩 커지려면 어디를 바꿀까?`,
        ['앞 두 칸', '뒤 두 칸', '양 끝'],
        '앞 두 칸',
        `${n} → ${n + 1} → ${n + 2}`,
      )
    case 4:
      return ask(
        '가짜 숫자',
        '짝수 다리에 놓을 수 없는 타일은?',
        triple(2 * n + 1),
        String(2 * n + 1),
        `홀수 ${2 * n + 1} 발견! 짝수만 건널 수 있어요.`,
      )
    case 5:
      return ask(
        '얼어붙은 다리',
        `가운데 고정 숫자 ${n}　? × ${n} = ${3 * n}`,
        triple(3),
        '3',
        `3 × ${n} = ${3 * n}`,
      )
    default:
      return ask(
        '무너진 다리',
        `${n} → ? → ? → ${n + 6} · 2씩 커져요.`,
        [`${n + 1}, ${n + 3}`, `${n + 2}, ${n + 4}`, `${n + 3}, ${n + 5}`],
        `${n + 2}, ${n + 4}`,
        `${n} → ${n + 2} → ${n + 4} → ${n + 6}`,
      )
  }
}
