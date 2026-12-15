import { regions as zones, crest, type badges } from './adventure.ts'
import otterImage from '../sudari-spec/art/otter.png'
import { changes } from './learning.ts'
import { backdrop, bridge, flag, friend, icon, logo } from './art.ts'
import { axisLabel, change, equation } from './content.ts'
import { colors, soundBtn } from './play.ts'
import { btn } from './controls.ts'
import { totals, type Mode, type Progress } from './progress.ts'
import { axes, line, solveCenter, type Board, type Mission, type Solution } from './rules.ts'
import { modes, type StudentStore, warning } from './storage.ts'
import { positions } from './board.ts'
export const modeNames = { pair: '짝과 도전', solo: '혼자 연습' }
export const title = (m: Mission) => m.id + ' ' + m.title
const world = (inside: string, cls: string, scene = false) =>
  `<section class="world ${cls}">${backdrop}${scene ? bridge + flag + friend : ''}${inside}</section>`
const homeBtn = btn('home', icon('left') + '처음으로', 'teal')
const activityBtn = btn('activity', icon('book') + '이번 활동', 'teal')
const mapBtn = btn('map', icon('map') + '지도', 'teal')
export const saveBtn = btn('export', icon('down') + '기록 내려받기', 'cream')
export const settingsBtn = btn('settings', icon('gear'), 'orb', '설정 및 놀이 방법')
export const problemBtn = (s: StudentStore) => (s.problem ? btn('problem', '저장 안내', 'cream problem') : '')
export function problemInfo(s: StudentStore) {
  return `${s.blocked || s.badRoot ? `<p>${warning}</p>` : ''}
  ${s.badRoot ? '<p>저장된 파일을 읽을 수 없어 원본을 보관했어요. 새 모둠에서 두 모드의 기록을 지우고 다시 저장할 수 있어요.</p>' : ''}
  ${modes.map((mode) => [...s.damaged[mode].keys()].map((id, i) => `<p>${modeNames[mode]} · ${/^[0-9]{2}$/.test(id) ? id + '번' : '알 수 없는 번호'} 기록을 읽을 수 없어요. 이 기록만 지우고 현재 판을 저장할까요?</p>${btn('repair-' + mode + '-' + i, '이 기록만 초기화', 'teal')}`).join('')).join('')}
  <div class="actions">${saveBtn}${btn('new', '새 모둠')}${btn('close', '계속하기', 'honey')}</div>`
}

export function home(s: StudentStore, list: Mission[]) {
  const d = s.data
  const mode = d.lastMissionByMode[d.activeMode] ? d.activeMode : modes.find((k) => d.lastMissionByMode[k])
  const m = mode ? list.find((m) => m.id === d.lastMissionByMode[mode]) : null
  const resume =
    m && mode
      ? btn(
          'resume-' + mode + '-' + m.id,
          `${icon(mode)}${d.recordsByMode[mode][m.id].phase === 'retry' ? '재도전 ' : ''}이어하기 · ${title(m)}`,
          'teal resume',
        )
      : ''
  return world(
    `<div class="top-actions">${settingsBtn}${soundBtn(d.settings.sound)}</div>
 <div class="intro">
 <h1>${logo}<span class="sr">숲속 다리 모험</span></h1>
 <div class="wood-title" aria-hidden="true"><i></i>숲속 다리 모험<i></i></div>
 <nav class="modes" aria-label="놀이 선택">
 ${resume}
 ${btn('pair', icon('pair') + '짝과 도전' + icon('right'), 'honey primary')}
 ${btn('solo', icon('solo') + '혼자 연습' + icon('right'), 'cream')}
 ${btn('teacher', icon('teacher') + '교사 시연' + icon('right'), 'cream')}
 </nav>
 <div class="actions">${activityBtn}${btn('help', icon('bulb') + '놀이 방법', 'teal')}</div>
 </div>`,
    'home',
    true,
  )
}

function stats(records: Record<string, Progress>) {
  const t = totals(records)
  return `<div class="stats">${icon('bridge')} ${t.bridges === 12 ? '숲길 완주!' : '완료'} ${t.bridges}/12 <b></b> ${icon('flag')} 깃발 ${t.flags}/9</div>`
}
export function mapView(s: StudentStore, list: Mission[], mode: Mode) {
  const records = s.data.recordsByMode[mode]
  const current = s.data.lastMissionByMode[mode] ?? '01'
  return world(
    `<header class="nav">${homeBtn}<h1>모험 지도</h1>${activityBtn}</header>
 <div class="map-summary"><span>${icon(mode)} ${modeNames[mode]}</span>${stats(records)}${btn('journal', icon('book') + '모험 수첩', 'honey')}</div>
 <div class="trail"><svg class="pathway" aria-hidden="true" fill="none"></svg>${zones
   .map((name, i) => {
     const range = list.slice(4 * i, 4 * i + 4)
     const done = range.every((m) => records[m.id]?.first)
     return `<section class="zone zone${i} ${done ? 'cleared' : ''}">
    <h2>${crest(i + 1)}${done ? '✓ ' : ''}${name}</h2>
    <div class="stops">${range
      .map((m) => {
        const p = records[m.id]
        const status =
          p?.phase === 'retry'
            ? '재도전 이어하기'
            : p?.phase === 'practice'
              ? '연습 이어하기'
              : p?.second
                ? '깃발 획득'
                : p?.first
                  ? '완료'
                  : p
                    ? '이어하기'
                    : '도전'
        return btn(
          'open-' + m.id,
          `${m.id === current ? `<i class="traveler" aria-hidden="true"><img alt="" draggable="false" src="${otterImage}"></i>` : ''}<strong>${m.id}</strong> <span>${m.title}</span> <small>${p?.first ? icon('bridge') : ''}${status}</small>${p?.second ? icon('flag') : ''}`,
          'stop ' + (p?.first ? 'done' : '') + (m.id === current ? ' current' : ''),
          '',
          m.id === current ? 'aria-current="step"' : '',
        )
      })
      .join('')}</div>
  </section>`
   })
   .join('')}</div>
 <p class="map-tip">${mode === 'pair' ? '한 명은 가로, 한 명은 세로를 맡아요. 가운데는 함께 의논해요.' : '건너고 싶은 다리를 골라 보세요.'}</p>`,
    'map-world',
  )
}

export function mini(board: Board) {
  return `<div class="mini" role="img" aria-label="${board.map((v, i) => positions[i] + ' ' + (v ?? '빈칸')).join(', ')}">${board.map((v, i) => `<span class="${colors[i]} pos${i} ${(v ?? 0) > 9 ? 'two' : ''}">${v ?? '□'}</span>`).join('')}</div>`
}
export function proof(m: Mission, b: Solution) {
  return `<div class="proof">${axes.map((a) => `<p><b>✓ ${axisLabel(a)}</b> ${equation(m[a], line(b, a))}</p>`).join('')}</div>`
}
export function examples(m: Mission) {
  const list =
    m.id === '04'
      ? [
          [3, 4, 5, 2, 6],
          [2, 3, 7, 1, 5],
        ]
      : m.tiles.map((n) => solveCenter(m, n)).filter((v): v is Solution => !!v)
  return `<div class="examples">${list.map((b) => `<section>${mini(b)}${proof(m, b)}</section>`).join('')}</div>`
}
export const explain = (p: Progress, mode: Mode) =>
  `<div class="actions explain">${btn('explain', `<span aria-hidden="true">${p.explained ? '✓' : ''}</span>${mode === 'pair' ? '짝에게 설명했어요' : '내 말로 설명했어요'}`, 'cream', '', `role="checkbox" aria-checked="${p.explained}"`)}${!p.explained ? btn('later', '나중에', 'plain') : ''}</div>`
export function result(
  m: Mission,
  p: Progress,
  mode: Mode,
  stage: number,
  teacher: boolean,
  counts: ReturnType<typeof totals>,
  unlocked: ReturnType<typeof badges>,
) {
  const compare = p.phase === 'compare'
  const practice = p.phase === 'practiceResult'
  const b = p.board as Solution
  const both = compare ? change(p.first!, p.second!) : null
  const label = compare
    ? '깃발을 얻었어요!'
    : practice
      ? '다시 다리를 이었어요!'
      : teacher
        ? '다리를 이었어요!'
        : '첫 다리를 이었어요!'
  const next = m.id === '12' ? '모험 기록 보기' : '다음 다리'
  const controls = teacher
    ? btn('exit', '시연 종료', 'teal') +
      btn('boards', '두 판 비교') +
      btn('edit-demo', '시연판으로', 'honey') +
      btn('practice', '다시 시연')
    : mapBtn +
      btn('practice', '다시 연습') +
      (practice ? btn('original', p.second ? '두 풀이 보기' : '첫 풀이 보기') : '') +
      (m.allowNewCenter && !p.second ? btn('retry', '다른 가운데로', 'honey') : '') +
      btn('next', next + icon('right'), compare || !m.allowNewCenter || p.second ? 'honey' : 'teal')
  return world(
    `<article class="sheet result ${compare ? 'compare stage' + stage : ''}">
 <p class="kicker">${title(m)}${!teacher && counts.bridges === 12 ? ' · 숲길 완주!' : ''}</p>
 <h1>${icon(compare ? 'flag' : 'paw')} ${label}</h1>
 ${unlocked.length ? `<div class="badge-banner">${unlocked.map((b) => btn('journal', b.mark + b.name + ' 획득', 'honey')).join('')}</div>` : ''}
 ${both ? `<div class="solutions">${[p.first!, p.second!].map((x, i) => `<section><h2>${i ? '두 번째' : '처음'} · 가운데 ${x[1]}</h2>${mini(x)}${proof(m, x)}</section>`).join('')}</div>` : `<div class="solution">${mini(b)}${proof(m, b)}</div>`}
 <div class="question">${both ? changes(m, p.first!, p.second!, stage) : ''}<p>${both && m.id === '04' ? both.ask : m.question}</p>
 ${both && stage > 0 ? `<p class="math">${m.id === '04' ? both.sides : `양옆　${p.first![0]}, ${p.first![2]} → ${b[0]}, ${b[2]}`}</p><p>${m.id === '04' ? both.answer : ''}</p>` : ''}
 ${both && stage === 2 ? `<p class="math">위아래　${p.first![3]}, ${p.first![4]} → ${b[3]}, ${b[4]}</p>` : ''}
 ${both ? btn('compare', stage === 0 ? '비교해 보기' : stage === 1 ? '위아래 살펴보기' : '가운데 다시 보기', 'teal') : ''}</div>
 ${!teacher && !practice && mode === 'pair' ? `<p class="pair-talk">${both ? '서로 맡은 줄에서 바뀐 수를 설명해 보세요.' : '가로와 세로에서 가운데를 어떻게 썼는지 서로 말해 보세요.'}</p>` : ''}
 ${teacher || practice ? '' : explain(p, mode)}
 <div class="actions">${controls}</div>
 </article>`,
    'result-world',
    true,
  )
}

export function activity(s: StudentStore, list: Mission[]) {
  const empty = modes.every((mode) => totals(s.data.recordsByMode[mode]).bridges === 0)
  return world(
    `<article class="sheet activity">
 <header class="nav">${homeBtn}<h1>이번 활동</h1>${mapBtn}</header>
 <div class="actions">${saveBtn}${btn('new', '새 모둠', 'teal')}</div>
 ${empty ? `<div class="empty">${icon('paw')}<p>아직 건넌 다리가 없어요</p>${btn('map', '지도 열기', 'honey')}</div>` : ''}
 ${modes
   .map((mode) => {
     const records = s.data.recordsByMode[mode]
     return `<section><h2>${modeNames[mode]} ${stats(records)}</h2>
 ${list
   .filter((m) => records[m.id])
   .map((m) => {
     const p = records[m.id]
     return `<div class="record"><div>${title(m)}<small>${p.first ? '완료' : '진행 중'} · 깃발 ${p.second ? '1' : '0'} · 확인 ${p.checks}회 · 힌트 ${p.maxHint}단계 · 설명 ${p.explained ? '완료' : '전'}</small></div>${p.first ? btn('question-' + mode + '-' + m.id, '질문 보기', 'cream') : btn('resume-' + mode + '-' + m.id, '이어하기', 'cream')}</div>`
   })
   .join('')}</section>`
   })
   .join('')}<p class="footnote">설명은 직접 표시해요. 기록은 이 기기의 현재 브라우저에만 저장돼요.</p>
 </article>`,
    'records-world',
  )
}
