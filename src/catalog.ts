import { levels } from './levels.ts'
import { validate, type Notes } from './content.ts'
import { isWinningBoard, solveCenter, validBoard, rulePattern, type Mission } from './rules.ts'
import type { Progress } from './progress.ts'

export const size = 12
export const worlds = [
  {
    name: '초록빛 숲속 강',
    theme: 'forest',
    animal: '아기 토끼',
    zones: ['햇살 여울', '구구단 숲길', '폭포 전망대'],
    topic: '덧셈과 규칙',
    flags: 9,
  },
  {
    name: '꽃잎 호수',
    theme: 'lake',
    animal: '아기 오리',
    zones: ['벚꽃 나루', '버들 연못', '연꽃 정원'],
    topic: '합과 차',
    flags: 8,
  },
  {
    name: '단풍 협곡',
    theme: 'canyon',
    animal: '다람쥐',
    zones: ['도토리 마을', '바람 고개', '단풍 봉우리'],
    topic: '곱셈과 나눗셈',
    flags: 8,
  },
  {
    name: '눈꽃 계곡',
    theme: 'snow',
    animal: '흰여우',
    zones: ['눈꽃 들판', '빙하 터널', '오로라 언덕'],
    topic: '약수와 배수',
    flags: 10,
  },
  {
    name: '별빛 동굴',
    theme: 'cave',
    animal: '아기 부엉이',
    zones: ['반딧불 길', '달빛 호수', '은하수 마루'],
    topic: '복합 규칙',
    flags: 9,
  },
]
export const flagCount = worlds.reduce((n, w) => n + w.flags, 0)
export const worldOf = (id: string) => Math.floor((Number(id) - 1) / size)
export const firstId = (i: number) => String(i * size + 1).padStart(2, '0')
export function recordsIn(records: Record<string, Progress>, i: number) {
  return Object.fromEntries(Object.entries(records).filter(([id]) => worldOf(id) === i))
}
export const challengeNames = {
  build: '다리 만들기',
  fill: '빈칸 찾기',
  restore: '다리 수리',
  spare: '남는 수 찾기',
  switch: '규칙 바꾸기',
  final: '마지막 다리',
}
export const challengeOf = (m: Mission) => m.challenge ?? (Number(m.id) % size === 0 ? 'final' : 'build')
export function campaign(base: Parameters<typeof validate>[0], original: Notes) {
  const list: Mission[] = validate(base, original)
  const notes = { ...original }
  for (const { hint1, hint2, ...level } of levels) {
    const m: Mission = { ...level, lockedCenter: null, allowNewCenter: false }
    const { id, tiles, start, previous, horizontal, vertical } = m
    if (
      Number(id) !== list.length + 1 ||
      tiles.length < 5 ||
      tiles.length > 7 ||
      new Set(tiles).size !== tiles.length ||
      tiles.some((v) => !Number.isSafeInteger(v) || v < 1 || v > 99) ||
      ![horizontal, vertical].every((c) => rulePattern.test(c)) ||
      (start && (!validBoard(m, start) || isWinningBoard(m, start)))
    )
      throw Error('시작판 ' + id)
    if (previous) {
      const before = list[list.length - 1]
      if (
        before.horizontal !== horizontal ||
        before.vertical !== previous ||
        String(before.tiles) !== String(tiles) ||
        !isWinningBoard(before, start)
      )
        throw Error('이전 규칙 ' + id)
    }
    const centers = tiles.filter((n) => solveCenter(m, n))
    if (!centers.length || ![hint1, hint2, level.response, level.question].every((s) => s.trim()))
      throw Error('미션 ' + id)
    m.allowNewCenter = centers.length > 1
    list.push(m)
    notes[id] = {
      hint1,
      hint2,
      teacherNote: `가능한 가운데 수는 ${centers.join(', ')}입니다. 학생이 두 줄을 함께 검산하도록 안내하세요. 예시 설명 · “${level.response}”`,
    }
  }
  if (
    list.length !== worlds.length * size ||
    worlds.some((w, i) => w.flags !== list.filter((m) => worldOf(m.id) === i && m.allowNewCenter).length)
  )
    throw Error('월드 목표')
  return { list, notes }
}
