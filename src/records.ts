import { StudentStore, modes, downloadJson, type Save } from './storage.ts'
import type { Mission } from './rules.ts'
import type { Progress } from './progress.ts'
import { btn } from './controls.ts'
export const limit = 2 * 1024 * 1024
export const guest = () => new URLSearchParams(location.search).get('guest') === '1'
export function readStore(list: Mission[]) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!guest()) return new StudentStore(list, reduced)
  const store = new StudentStore(list, reduced, { getItem: () => null, setItem: () => {} })
  store.temporary = true
  return store
}
export function changeSession(shared: boolean) {
  const u = new URL(location.href)
  if (shared) u.searchParams.set('guest', '1')
  else u.searchParams.delete('guest')
  u.hash = 'home'
  location.replace(u.href)
}
export function approach(p: Progress) {
  const steps = []
  if (p.guidedStart) steps.push('시작 도움')
  if (p.twoChoices) steps.push('두 수 선택 ' + p.twoChoices + '회')
  if (p.placedTogether) steps.push('함께 놓기 ' + p.placedTogether + '회')
  if (p.independent) steps.push('첫 풀이 도움 없이 완료')
  if (p.exitCheck)
    steps.push('마무리 ' + { solo: '혼자 해결', help: '도움 받아 해결', retry: '더 생각하기' }[p.exitCheck])
  return steps.join(' · ')
}
export function report(store: StudentStore) {
  const activities = store.exportActivity().activities.map((row) => {
    const p = store.data.recordsByMode[row.mode][row.id]
    return {
      ...row,
      support: {
        twoChoices: p.twoChoices ?? 0,
        placedTogether: p.placedTogether ?? 0,
        guidedStart: p.guidedStart ?? null,
        independent: p.independent ?? null,
        exitCheck: p.exitCheck ?? null,
      },
    }
  })
  downloadJson({ kind: 'sudari-report', version: 1, activities }, 'report')
}
export function backup(store: StudentStore) {
  downloadJson({ kind: 'sudari-save', version: 1, data: store.data }, 'backup')
}
export function inspectBackup(raw: string, list: Mission[]): Save {
  if (raw.length > limit) throw Error('size')
  const file = JSON.parse(raw)
  if (file?.kind !== 'sudari-save' || file.version !== 1 || !file.data) throw Error('format')
  const data = file.data
  // Backups from before the wording option have no such field.
  if (data.settings && typeof data.settings === 'object' && !Object.hasOwn(data.settings, 'simpleWords'))
    data.settings.simpleWords = true
  const candidate = new StudentStore(list, false, { getItem: () => JSON.stringify(data), setItem: () => {} })
  if (candidate.problem) throw Error('invalid record')
  // Reject unknown fields and malformed values instead of silently dropping them on import.
  const keys =
    'id phase board first second checks maxHint hintStep explained undo checked turn mistakes held intro variant source twoChoices placedTogether independent guidedStart exitCheck'.split(
      ' ',
    )
  for (const mode of modes) {
    for (const p of Object.values(candidate.data.recordsByMode[mode])) {
      if (Object.keys(p).some((k) => !keys.includes(k))) throw Error('record')
    }
  }
  if (!equivalent(data, candidate.data)) throw Error('invalid backup')
  return candidate.data
}
function equivalent(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b))
    return false
  return (
    Object.keys(a).length === Object.keys(b).length &&
    Object.entries(a).every(
      ([k, v]) => Object.hasOwn(b, k) && equivalent(v, (b as Record<string, unknown>)[k]),
    )
  )
}
export function files(store: StudentStore) {
  return (
    '<p>활동 요약에는 풀이와 확인 횟수가, 상세 보고서에는 도움 사용과 마무리 결과도 담겨요.</p><div class="actions">' +
    btn('export', '활동 요약') +
    btn('report', '상세 보고서') +
    '</div><hr><p>백업 파일은 두 모드의 기록, 설정과 풀던 판까지 담아요. 공용 기기에서는 파일을 남기지 마세요.</p><div class="actions">' +
    btn('backup', '전체 백업', 'honey') +
    (!store.temporary && !store.problem
      ? btn('import', '백업 불러오기') +
        '<input type="file" id="load-save" accept=".json,application/json" hidden>'
      : '') +
    '</div><p class="file-note" role="status"></p>'
  )
}
