import { changedPlaces, profile, exampleOrder } from './answers.ts'
import type { Course } from './course.ts'
import type { Bonus } from './journey.ts'
import { season } from './seasons.ts'
import { centers, dayNumber } from './extra-games.ts'
import { gifts } from './gifts.ts'
import { stories, bonusCard, highFive, storyScene } from './party.ts'
import {
  worlds,
  recordsIn,
  worldOf,
  challengeOf,
  challengeNames,
  firstId,
  size,
  flagCount,
} from './catalog.ts'
import { crest, type badges } from './adventure.ts'
import otterImage from './paint/otter.webp'
import { changes } from './learning.ts'
import { backdrop, animal, bridge, flag, friend, icon, logo } from './art.ts'
import { axisLabel, change, equation, label as ruleName } from './content.ts'
import { colors, soundBtn } from './play.ts'
import { btn, modeNames } from './controls.ts'
import { totals, started, type Mode, type Progress } from './progress.ts'
import { axes, line, type Board, type Mission, type Solution } from './rules.ts'
import { type StudentStore, warning } from './storage.ts'
import { positions } from './board.ts'
const modes = Object.keys(modeNames) as Mode[]
export const title = (m: Mission) => m.id + ' ' + m.title
const world = (inside: string, cls: string, scene = false, index = 0) =>
  `<section class="world ${cls}">${backdrop(index)}${scene ? bridge + flag + friend : ''}${inside}</section>`
const homeBtn = btn('home', icon('left') + '<span>처음으로</span>', 'teal nav-start', '처음으로')
const activityBtn = btn('activity', icon('book') + '나의 모험', 'teal')
const mapBtn = btn('map', icon('map') + '지도', 'teal')
import { approach } from './records.ts'
export const saveBtn = btn('export', icon('down') + '기록 내려받기', 'cream')
export const settingsBtn = btn('settings', icon('gear'), 'orb', '설정 및 놀이 방법')
export const problemBtn = (s: StudentStore) => (s.problem ? btn('problem', '저장 안내', 'cream problem') : '')
export function problemInfo(s: StudentStore) {
  return `${s.blocked || s.badRoot ? `<p>${warning}</p>` : ''}
  ${s.badRoot ? '<p>저장된 파일을 읽을 수 없어 원본을 보관했어요. 새 모둠에서 두 모드의 기록을 지우고 다시 저장할 수 있어요.</p>' : ''}
  ${modes.map((mode) => [...s.damaged[mode].keys()].map((id, i) => `<p>${modeNames[mode]} · ${/^[0-9]{2}$/.test(id) ? id + '번' : '알 수 없는 번호'} 기록을 읽을 수 없어요. 이 기록만 지우고 현재 판을 저장할까요?</p>${btn('repair-' + mode + '-' + i, '이 기록만 초기화', 'teal')}`).join('')).join('')}
  <div class="actions">${saveBtn}${btn('backup', '전체 백업')}${btn('new', '새 모둠')}${btn('close', '계속하기', 'honey')}</div>`
}

export function home(s: StudentStore, list: Mission[], course = '') {
  const d = s.data
  const mode = d.lastMissionByMode[d.activeMode] ? d.activeMode : modes.find((k) => d.lastMissionByMode[k])
  const m = mode ? list.find((m) => m.id === d.lastMissionByMode[mode]) : null
  const resume =
    m && mode
      ? btn(
          'resume-' + mode + '-' + m.id,
          `${icon(mode)}<span>${d.recordsByMode[mode][m.id].phase === 'retry' ? '재도전 ' : ''}이어하기 · ${title(m)}<small>${modeNames[mode]} · ${worlds[worldOf(m.id)].name}</small></span>`,
          'teal resume',
        )
      : ''
  return world(
    `<div class="top-actions"><details class="access"><summary class="ys-pill">${icon('map')} 접속·설치</summary><div class="access-items"><button type="button" data-ys-install>${icon('down')} 앱 설치</button><button type="button" data-qr aria-label="QR 코드로 접속">${icon('qr')} QR 접속</button></div></details>${settingsBtn}${soundBtn(d.settings.sound)}</div>
 <div class="intro">${s.temporary ? btn('guest-mode', '공용 체험 · 마치기', 'teal guest-exit') : ''}
 <h1>${logo}<span class="sr">다섯 세계의 모험</span></h1>
 <div class="wood-title" aria-hidden="true"><i></i>다섯 세계의 모험<i></i></div>
 <div class="home-crossing">${bridge + flag + friend}</div>
 ${course}<nav class="modes" aria-label="놀이 선택">
 ${resume}
 ${modes.map((mode) => btn(mode, icon(mode) + modeNames[mode] + icon('right'), mode === 'solo' ? 'honey primary' : 'cream')).join('')}
 ${btn('teacher', icon('teacher') + '교사 시연' + icon('right'), 'cream')}
 </nav>
 <div class="actions quick-play">${btn('today', icon('paw') + (d.stamp === dayNumber() ? '오늘의 모험 ✓' : '오늘의 모험'), 'honey', '오늘의 모험 · 세 문제')}${activityBtn}${btn('help', icon('bulb') + '놀이 방법', 'teal')}</div>
 <p class="ys-credit"><span>© 2026 엽쌤. All rights reserved.</span><a href="https://gmlduqzhd123-lab.github.io/YScode/">엽쌤의 다른 앱 보기 →</a></p>
 </div>`,
    'home',
  )
}

function stats(records: Record<string, Progress>, index?: number) {
  const goal = index === undefined ? size * worlds.length : size
  const flags = index === undefined ? flagCount : worlds[index].flags
  const t = totals(records)
  return `<div class="stats">${icon('bridge')} ${t.bridges === goal ? (index === 0 ? '숲길 완주!' : '완주!') : '완료'} ${t.bridges}/${goal} <b></b> ${icon('flag')} 깃발 ${t.flags}/${flags}</div>`
}
function steps(done: boolean[]) {
  const count = done.filter(Boolean).length
  return `<span class="four-steps" role="img" aria-label="다리 4개 중 ${count}개 완료">${done.map((v, i) => `<i class="${v ? 'walked' : i === done.indexOf(false) ? 'upcoming' : ''}" aria-hidden="true">${v ? '✓' : i + 1}</i>`).join('')}</span>`
}
function nextGoal(records: Record<string, Progress>, m: Mission) {
  const first = Math.floor((Number(m.id) - 1) / 4) * 4
  const done = Array.from({ length: 4 }, (_, i) =>
    Boolean(records[String(first + i + 1).padStart(2, '0')]?.first),
  )
  const left = done.filter((v) => !v).length
  return `<div class="short-goal">${steps(done)}<span>${left ? `${left}개 더 이으면 황금 다리!` : '황금 다리까지 도착했어!'}</span></div>`
}
export function mapView(s: StudentStore, list: Mission[], mode: Mode, index: number) {
  const records = recordsIn(s.data.recordsByMode[mode], index)
  const last = s.data.lastMissionByMode[mode]
  const current = last && records[last] ? last : firstId(index)
  const suggestion = list.slice(size * index, size * (index + 1)).find((m) => !records[m.id]?.first)?.id
  const { name, zones } = worlds[index]
  const built = totals(records).bridges
  const met = built === size
  list = list.slice(size * index, size * index + size)
  return world(
    `<header class="nav">${homeBtn}<h1>${name}</h1><div class="nav-end">${soundBtn(s.data.settings.sound)}${activityBtn}</div></header>
 <div class="map-summary">${btn('worlds', icon('left') + '세계 지도', 'teal', '세계 지도 · 뒤로가기')}<span>${icon(mode)} ${modeNames[mode]}</span>${stats(records, index)}${btn('journal', icon('book') + '모험 수첩', 'honey')}</div>
 ${mode === 'pair' ? '<details class="partners"><summary>짝 놀이 방법 · ' + (s.data.settings.secret ? '비밀 작전' : s.data.settings.alternate ? '번갈아 놓기' : '자유롭게') + '</summary><div class="pair-options">' + btn('free-map', '자유롭게', !s.data.settings.secret && !s.data.settings.alternate ? 'honey' : 'cream') + btn('alternate-map', '번갈아 놓기', s.data.settings.alternate ? 'honey' : 'cream', '', `aria-pressed="${s.data.settings.alternate}"`) + btn('secret-map', '비밀 작전', s.data.settings.secret ? 'honey' : 'cream', '', `aria-pressed="${s.data.settings.secret}"`) + '</div><p>번갈아 놓기는 한 수씩 교대해요. 비밀 작전에서는 한 줄씩 설명하고 놓는 역할을 바꿔요.</p></details>' : ''}
 <p class="map-tip">${storyScene(index, built)}${met ? ' 수첩에서 친구를 골라요.' : ''}</p>
 <div class="trail"><svg class="pathway" aria-hidden="true" fill="none"></svg>${zones
   .map((name, i) => {
     const range = list.slice(4 * i, 4 * i + 4)
     const done = range.every((m) => records[m.id]?.first)
     return `<section class="zone zone${i} ${done ? 'cleared' : ''}">
    <h2>${crest(i + 1)}${done ? '✓ ' : ''}<span class="zone-title">${name}${steps(range.map((m) => !!records[m.id]?.first))}</span></h2>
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
                  : p && started(p)
                    ? '이어하기'
                    : challengeOf(m) === 'build'
                      ? '도전'
                      : challengeNames[challengeOf(m)]
        return btn(
          'open-' + m.id,
          `${m.id === current ? `<i class="traveler" aria-hidden="true"><img alt="" draggable="false" src="${otterImage}"></i>` : ''}<strong>${m.id}</strong> <span>${m.title}</span> <small>${suggestion === m.id ? icon('paw') : ''}${p?.first ? icon('bridge') : ''}${status}</small>${p?.second ? icon('flag') : ''}`,
          'stop ' +
            (suggestion === m.id ? 'suggested ' : '') +
            (p?.first ? 'done' : '') +
            (m.id === current ? ' current' : ''),
          suggestion === m.id ? title(m) + ' ' + status + ' · 추천' : '',
          m.id === current ? 'aria-current="step"' : '',
        )
      })
      .join('')}</div>
  </section>`
   })
   .join('')}</div>
`,
    'map-world',
    false,
    index,
  )
}

export function mini(board: Board, before?: Board) {
  return `<div class="mini" role="img" aria-label="${board.map((v, i) => positions[i] + ' ' + (v ?? '빈칸')).join(', ')}">${board.map((v, i) => `<span class="${before && before[i] !== v ? 'changed-cell' : ''} ${colors[i]} pos${i} ${(v ?? 0) > 9 ? 'two' : ''}">${v ?? '□'}</span>`).join('')}</div>`
}
export function proof(m: Mission, b: Solution) {
  return `<div class="proof">${axes.map((a) => `<p><b>✓ ${axisLabel(a)}</b> ${equation(m[a], line(b, a))}</p>`).join('')}</div>`
}
export function comparison(a: Board, b: Board) {
  const changed = changedPlaces(a, b)
  return `<div class="solutions compare-pair"><section><h3>첫 풀이</h3>${mini(a)}</section><section><h3>새 풀이</h3>${mini(b, a)}</section></div><p>${changed ? '달라진 칸 · ' + changed : '두 판의 배치가 같아요.'}</p>`
}
export function answerInfo(m: Mission) {
  const { all, centers, kept, kind } = profile(m)
  return `<div class="answer-info"><b>${kind}</b><p>${ruleName(m.horizontal, false)} · ${ruleName(m.vertical, true)}</p>
  <p>정답 배치 <strong>${all.length}가지</strong> · 가운데 ${centers.join(', ')}</p>
  ${kept ? `<p>처음 놓인 수를 그대로 두면 ${kept.length}가지</p>` : ''}
  <small>기본 카드 기준으로 양 끝의 순서를 바꾼 배치도 따로 세었어요.</small></div>`
}
export function examples(m: Mission, page = 0) {
  const list = exampleOrder(m)
  const start = page * 2
  return (
    answerInfo(m) +
    `<div class="examples">${list
      .slice(start, start + 2)
      .map((b) => `<section>${mini(b)}${proof(m, b)}</section>`)
      .join('')}</div>
  <div class="actions">${page ? btn('examples-' + (page - 1), '이전 풀이') : ''}${list.length > 2 ? `<span>${page + 1} / ${Math.ceil(list.length / 2)}</span>` : ''}${start + 2 < list.length ? btn('examples-' + (page + 1), '다른 풀이 보기', 'teal') : ''}${btn('prompts', '수업 질문 보기', 'cream')}</div>`
  )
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
  sound: boolean,
  bonus?: Bonus,
  streak = 0,
  rescued: number[] = [],
  records: Record<string, Progress> = {},
  teamwork = false,
  course?: Course,
) {
  const choices = profile(m)
  const compare = p.phase === 'compare'
  const practice = p.phase === 'practiceResult'
  const b = p.board as Solution
  const both = compare ? change(p.first!, p.second!) : null
  const index = worldOf(m.id)
  const end = Number(m.id) % size === 0
  const met = unlocked.some((b) => b.index === 4)
  let label = '다리를 이었어요!'
  if (compare) label = '깃발을 얻었어요!'
  else if (practice) label = '다시 다리를 이었어요!'
  else if (met) label = `다리 ${size}개 완성!`
  else if (!teacher && counts.bridges === 1) label = '첫 다리를 이었어요!'
  const next = course?.label(mode, m.id, end ? '모험 기록 보기' : '다음 다리') ?? '다음 다리'
  const controls = teacher
    ? btn('exit', '시연 종료', 'teal') +
      btn('boards', '두 판 비교') +
      btn('edit-demo', '시연판으로', 'honey') +
      btn('practice', '다시 시연')
    : mapBtn + btn('next', next + icon('right'), 'honey')
  const extra =
    (end || met ? btn('worlds', icon('map') + '세계 지도', 'teal') : '') +
    (mode === 'pair' && !teacher ? btn('quiz-start', icon('pair') + '짝에게 문제 내기', 'teal') : '') +
    btn('study-menu', icon('bulb') + '생각 놀이터', 'teal') +
    '<details class="replay"><summary>다시 도전</summary><p>연습은 기록을 유지해요.' +
    (choices.all.length > 1 ? ' 다른 배치도 정답이 될 수 있어요.' : '') +
    (m.allowNewCenter && !p.second ? ' 깃발은 다른 가운데로 다시 풀면 얻어요.' : '') +
    '</p><div class="actions">' +
    (choices.all.length > 1 ? btn('another-way', '다른 배치 찾기', 'cream') : '') +
    (centers(m).length > 1 ? btn('center-pick', '내 숫자로 도전', 'cream') : '') +
    btn('practice', '다시 연습', 'cream', '다시 연습 · 새 숫자로') +
    (practice ? btn('original', p.second ? '두 풀이 보기' : '첫 풀이 보기') : '') +
    (m.allowNewCenter && !p.second ? btn('retry', icon('flag') + '다른 가운데로', 'teal') : '') +
    '</div></details>'
  return world(
    `${teacher ? '' : season(index, true, met || end)}<article class="sheet result ${teacher ? '' : 'student-result'} ${compare ? 'compare stage' + stage : ''}">
 <div class="result-body" ${teacher ? '' : 'tabindex="0" role="region" aria-label="풀이와 활동"'}>
 <div class="result-sound">${soundBtn(sound)}</div>
 <p class="kicker">${teacher ? '' : (course?.heading(mode, m.id) ?? '')}${practice && p.variant !== undefined ? '새 숫자 연습 · ' : ''}${title(m)}${!teacher && counts.bridges === size ? '<span>' + worlds[index].name + ' 완주!</span>' : ''}</p>
 <h1>${icon(compare ? 'flag' : 'paw')} ${label}</h1>
 ${both ? `<div class="solutions">${[p.first!, p.second!].map((x, i) => `<section><h2>${i ? '두 번째' : '처음'} · 가운데 ${x[1]}</h2>${mini(x, i ? p.first! : undefined)}${proof(m, x)}</section>`).join('')}</div>` : `<div class="solution">${mini(b)}${proof(m, b)}</div>`}
 <div class="question">${both ? '<p>달라진 칸 · ' + changedPlaces(p.first!, p.second!) + '</p>' : ''}${both ? changes(m, p.first!, p.second!, stage) : ''}<p>${both && m.id === '04' ? both.ask : m.question}</p>
 ${both && stage > 0 ? `<p class="math">${m.id === '04' ? both.sides : `양옆　${p.first![0]}, ${p.first![2]} → ${b[0]}, ${b[2]}`}</p><p>${m.id === '04' ? both.answer : ''}</p>` : ''}
 ${both && stage === 2 ? `<p class="math">위아래　${p.first![3]}, ${p.first![4]} → ${b[3]}, ${b[4]}</p>` : ''}
 ${both ? btn('compare', stage === 0 ? '비교해 보기' : stage === 1 ? '위아래 살펴보기' : '가운데 다시 보기', 'teal') : ''}</div>
 ${!teacher && mode === 'pair' && !practice ? (teamwork ? highFive.replace('두 친구가 힘을 합쳤어요!', '번갈아 놓고 함께 해냈어!') : highFive) : ''}
 ${!teacher && streak >= 2 && !practice ? `<p class="success-run">${icon('paw')} ${streak}번 연속 성공!</p>` : ''}
 ${met && rescued.length ? `<div class="friend-parade" role="img" aria-label="함께 축하하는 친구들 · ${rescued.map((i) => worlds[i].animal).join(', ')}">${rescued.map(animal).join('')}</div>` : ''}
 ${!teacher && !practice && (compare || p.checks >= 2) ? `<p class="persevere">${compare ? '다른 가운데로 새 길을 찾았어!' : p.checks >= 3 ? '포기하지 않고 해냈구나!' : '잘못 놓은 수를 스스로 고쳤어!'}</p>` : ''}
 ${!teacher && !practice && !compare && !bonus && !met ? nextGoal(records, m) : ''}
 ${!teacher && !practice && !compare && [3, 6, 9].includes(counts.bridges) ? `<p class="chapter-note">${storyScene(index, counts.bridges)}</p>` : ''}
 ${met ? `<div class="reunion"><span>${worlds[index].animal}와 만났어요!<small>${stories[index][1]} · ${gifts[index]} 선물!</small></span></div>` : ''}
 ${!compare && m.challenge === 'spare' ? `<p class="leftover">남은 숫자　<b>${m.tiles.find((v) => !b.includes(v))}</b></p>` : ''}
 ${m.previous && !compare ? `<p class="before-line">처음 세로　${line((p.source ?? m.start) as Solution, 'vertical').join(' · ')}　→　지금 세로　${line(b, 'vertical').join(' · ')}</p>` : ''}
 ${unlocked.length ? `<details class="reward-list"><summary>모험 보상 · ${unlocked[0].name} 획득</summary><div class="badge-banner">${unlocked.map((b) => btn('journal', b.mark + b.name + ' 획득', 'honey')).join('')}</div></details>` : ''}
 ${bonus ? bonusCard(bonus) : ''}
 ${!teacher && !practice && mode === 'pair' ? `<details class="talk-tip"><summary>짝과 이야기하기</summary><p class="pair-talk">${both ? '서로 맡은 줄에서 바뀐 수를 설명해 보세요.' : '가로와 세로에서 가운데를 어떻게 썼는지 서로 말해 보세요.'}</p></details>` : ''}
 ${teacher || practice ? '' : explain(p, mode)}
 ${teacher ? '' : `<div class="actions other-actions">${extra}</div>`}
 </div>
 <div class="actions route-actions">${controls}${teacher ? '' : btn('page-result', icon('down') + '<span>풀이</span>', 'cream page-result', '풀이 더 보기', 'hidden')}</div>
 </article>`,
    'result-world',
    true,
    index,
  )
}

export function activity(s: StudentStore, list: Mission[]) {
  const empty = modes.every((mode) => totals(s.data.recordsByMode[mode]).bridges === 0)
  return world(
    `<article class="sheet activity">
 <header class="nav">${homeBtn}<h1>나의 모험</h1><div class="nav-end">${soundBtn(s.data.settings.sound)}${mapBtn}</div></header>
 <div class="actions">${btn('journal', icon('book') + '모험 수첩', 'honey')}${saveBtn}${btn('files', '기록 관리', 'cream')}${btn('new', '새 모둠', 'teal')}</div>
 <h2>이번 활동</h2>
 ${empty ? `<div class="empty">${icon('paw')}<p>아직 건넌 다리가 없어요</p>${btn('map', '지도 열기', 'honey')}</div>` : ''}
 ${modes
   .map((mode) => {
     const records = s.data.recordsByMode[mode]
     return `<section><h2>${modeNames[mode]} ${stats(records)}</h2>
 ${list
   .filter((m) => records[m.id] && started(records[m.id]))
   .map((m) => {
     const p = records[m.id]
     return `<div class="record"><div>${title(m)} · ${worlds[worldOf(m.id)].name}<small>${p.first ? '완료' : '진행 중'} · 깃발 ${p.second ? '1' : '0'} · 확인 ${p.checks}회 · 힌트 ${p.maxHint}단계 · 설명 ${p.explained ? '완료' : '전'}</small>${approach(p) ? '<small>' + approach(p) + '</small>' : ''}</div>${p.first ? btn('question-' + mode + '-' + m.id, '질문 보기', 'cream') : btn('resume-' + mode + '-' + m.id, '이어하기', 'cream')}</div>`
   })
   .join('')}</section>`
   })
   .join(
     '',
   )}<p class="footnote">설명은 직접 표시해요. ${s.temporary ? '체험을 마치면 이 기록은 사라져요.' : '기록은 이 기기의 현재 브라우저에만 저장돼요.'}</p>
 </article>`,
    'records-world',
  )
}
