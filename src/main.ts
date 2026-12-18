import { lastSpace, twoChoices, guidedClue, type Fork } from './coaching.ts'
import { cardsFor } from './cards.ts'
import { positions } from './board.ts'
import { Extra, challenge, daily, centers, dayNumber } from './extra-games.ts'
import { AnotherWay, Riddle, riddleView } from './riddle.ts'
import { followSelection, rememberTiles } from './student.ts'
import { fish } from './seasons.ts'
import { wardrobe, gifts } from './gifts.ts'
import { greet } from './party.ts'
import {
  bonusFor,
  type Bonus,
  practiceHints,
  prepareStart,
  playingMission,
  variations,
  type Difficulty,
} from './journey.ts'
import { bindInk, newDemo, prompts, teacherPanel, type Demo } from './teacher.ts'
import { badges, journal, mountTrail } from './adventure.ts'
import { expression } from './learning.ts'
import { axes } from './rules.ts'
import './style.css'
import './screens.css'
import './inplay.css'
import './motion.css'
import './classroom.css'
import './adventure.css'
import { enableDrag } from './drag.ts'
import missionsUrl from '../sudari-spec/data/missions.json?url'
import notesUrl from '../sudari-spec/data/teaching.json?url'
import { icon } from './art.ts'
import { move, undoMove } from './board.ts'
import './worlds.css'
import './journey.css'
import { worlds, worldOf, recordsIn, campaign, size } from './catalog.ts'
import { atlas, album } from './atlas.ts'
import { label, hint2, type Notes } from './content.ts'
import { play, hintDirection, type PlayOptions } from './play.ts'
import { btn, modeNames } from './controls.ts'
import { editing, fresh, hint, startAttempt, submit, totals, type Mode, type Progress } from './progress.ts'
import type { Mission } from './rules.ts'
import { crossing, handleImageFailure } from './scene.ts'
import { clickCue } from './sounds.ts'
import { narration } from './narration.ts'
import { effect, puzzleMix, syncAudio, speakRule, stopVoice, readingRule } from './audio.ts'
import './audio.css'
import './student.css'
import './playful.css'
import './adventure-plus.css'
import { completed, previewAt, showExample, suggestSpace } from './lesson.ts'
import { Inquiry } from './inquiry.ts'
import './polish.css'
import './feedback.css'
import { Course } from './course.ts'
import { settingsView, audioLabel } from './settings.ts'
import { navigation } from './navigation.ts'
import { checkOffline, trapOverlay } from './offline.ts'
import { readStore, recordActions } from './record-actions.ts'
import { key, download, modes, StudentStore } from './storage.ts'
import {
  activity,
  answerInfo,
  comparison,
  examples,
  explain,
  home,
  mini,
  proof,
  mapView,
  problemBtn,
  problemInfo,
  result,
  saveBtn,
  title,
} from './views.ts'

const main = document.querySelector('main')!
const demoBoards = new Map<string, Demo>()
let detachInk = () => {}
let detachTrail = () => {}
let unlocked: ReturnType<typeof badges> = []
const cancelDrag = enableDrag(
  main,
  (value, to) => {
    if (screen !== 'play' || !editing(p) || options.crossing || dialog.open) return
    if (store.data.settings.sound) syncAudio(store.data.settings, true)
    if (move(movable(), p, value, to)) afterMove(to === null ? 'tile-' + value : 'slot-' + to)
  },
  (locked) => {
    if (!editing(p) || options.crossing || dialog.open) return
    effect('again')
    message(locked ? '자물쇠가 있는 가운데는 옮길 수 없어요.' : '숫자를 다리의 칸 안에 놓아 주세요.')
  },
  previewMove,
)
const dialog = document.querySelector('dialog')!
const live = document.getElementById('live')!
document.addEventListener('error', handleImageFailure, true)
let list: Mission[], notes: Notes, store: StudentStore
let mode: Mode = 'pair',
  screen = 'home',
  mission: Mission,
  p: Progress
let review: { m: Mission; p: Progress; mode: Mode } | null = null
let world = 0
let bonus: Bonus | undefined
const inquiry = new Inquiry()
let course: Course
let dayTrip: Extra[] = []
let dateOfTrip = 0
let quiz: Riddle | undefined
let fork: Fork | undefined
let stage = 0,
  opener = '',
  trigger = ''
let cancelScene = () => {},
  toastTimer = 0,
  nudgeTimer = 0
const options: PlayOptions = {
  simpleWords: true,
  secret: false,
  gift: null,
  byLine: false,
  quickSlot: null,
  sound: false,
  streak: 0,
  selected: null,
  destination: null,
  difficulty: 1,
  buddy: null,
  teacher: false,
  shade: 0,
  large: false,
  clueIndex: 0,
  message: '',
  crossing: false,
  arrived: false,
  placed: false,
  pair: false,
  aid: 0,
  alternate: false,
  tip: '',
  zoneWin: false,
  bridges: 0,
  reunion: false,
  tipLevel: 1,
  hideFeedback: false,
}
const actionOf = (el: Element | null) => el?.closest('button')?.dataset.act
const focus = (a?: string, root: Element = main) => {
  const target = a ? root.querySelector<HTMLButtonElement>(`[data-act="${a}"]:not(:disabled)`) : null
  if (target) target.focus({ preventScroll: true })
  else if (root === main) main.focus({ preventScroll: true })
}
function say(text: string) {
  live.textContent = ''
  requestAnimationFrame(() => {
    live.textContent = text
  })
}
function modal(label: string, inner: string, cls = '', target?: string) {
  if (options.tip) {
    options.tip = ''
    draw()
  }
  if (!dialog.open) opener = trigger || actionOf(document.activeElement) || ''
  dialog.removeAttribute('aria-describedby')
  dialog.className = cls
  dialog.innerHTML = `<h2 id="dialog-title">${label}</h2>${btn('close', icon('close'), 'plain close', '닫기')}${inner}`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  focus(target || 'close', dialog)
}
function close() {
  if (!dialog.open) return
  dialog.close()
  dialog.replaceChildren()
  focus(opener)
  review = null
  fork = undefined
  inquiry.reset()
  quiz = undefined
  dayTrip = []
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  close()
})
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
  }
})
let resultObserver: ResizeObserver | undefined
function watchResult(body: HTMLElement) {
  const pager = main.querySelector<HTMLButtonElement>('.page-result')!
  function refresh() {
    const end = body.scrollHeight - body.clientHeight
    const up = body.scrollTop >= end - 2
    pager.hidden = end < 2
    pager.classList.toggle('to-top', up)
    pager.setAttribute('aria-label', up ? '풀이 처음으로' : '풀이 더 보기')
    pager.title = pager.getAttribute('aria-label')!
  }
  body.onscroll = refresh
  body.addEventListener('toggle', refresh, true)
  resultObserver = new ResizeObserver(refresh)
  resultObserver.observe(body)
  for (const e of body.children) resultObserver.observe(e)
  refresh()
}
function problem() {
  modal('저장 안내', problemInfo(store))
}
function resetHome() {
  close()
  history.replaceState({ sudari: ['home'] }, '', '#home')
  route()
  syncAudio(store.data.settings)
}
function refreshShared() {
  if (!store || !store.changed()) return
  const old = store
  store = readStore(list)
  if (old.data.generation !== store.data.generation || store.problem) {
    resetHome()
    if (store.problem) problem()
    else say('다른 탭에서 모둠 기록을 바꿨어요.')
    return
  }
  // A different tab can update a different mission. Refresh without saving or stealing navigation.
  if (screen === 'play' && !options.teacher) {
    const record = store.data.recordsByMode[mode][mission.id]
    if (!record) {
      resetHome()
      return
    }
    const changed = JSON.stringify(record) !== JSON.stringify(p)
    p = record
    mission = playingMission(list[Number(p.id) - 1], p)
    if (
      !changed &&
      options.simpleWords === store.data.settings.simpleWords &&
      options.difficulty === store.data.settings.difficulty
    )
      return
    clearTransient()
    close()
  } else if (options.teacher) return
  else close()
  draw()
  syncAudio(store.data.settings)
}
const handleRecords = recordActions(dialog, modal, resetHome)
function save() {
  const blocked = store.blocked
  store.save()
  if (store.stale) queueMicrotask(refreshShared)
  if (!blocked && store.blocked) problem()
}
function clearTransient() {
  cancelDrag()
  cancelScene()
  stopVoice()
  clearTimeout(toastTimer)
  Object.assign(options, {
    selected: null,
    destination: null,
    message: '',
    clueIndex: 0,
    crossing: false,
    arrived: false,
  })
  options.quickSlot = null
  options.hideFeedback = false
  options.tip = ''
  options.placed = false
  options.tipLevel = 1
  stage = 0
}
function previewMove(value?: number, slot?: number) {
  const scene = main.querySelector('.scene')
  const last = scene?.querySelector<HTMLElement>('.preview-math')
  const text =
    scene &&
    value !== undefined &&
    slot !== undefined &&
    !options.teacher &&
    !options.crossing &&
    options.difficulty !== 2 &&
    editing(p) &&
    !dialog.open
      ? previewAt(movable(), p.board, value, slot, options.difficulty === 0 || options.aid === 2)
      : ''
  if (!text || !scene) {
    last?.remove()
    return
  }
  if (last?.innerText === text) return
  const card = last ?? document.createElement('div')
  card.className = 'toast preview-math'
  card.setAttribute('role', 'status')
  card.innerText = text
  if (!last) scene.append(card)
}
function lookAhead(event: Event) {
  if (screen !== 'play' || options.teacher) return
  const target = (event.target as Element).closest<HTMLElement>('.cell,.tile')
  if (!target) return
  const act = target.dataset.act!
  if (act?.startsWith('slot-') && options.selected !== null)
    previewMove(options.selected, Number(act.slice(5)))
  if (act?.startsWith('tile-')) {
    const slot =
      options.destination ??
      (options.selected === null
        ? (lastSpace(p.board) ?? options.quickSlot)
        : p.board.indexOf(options.selected))
    if (slot !== null && slot >= 0) previewMove(Number(act.slice(5)), slot)
  }
}
for (const type of ['pointerover', 'focusin', 'pointerdown']) main.addEventListener(type, lookAhead)
for (const type of ['pointerout', 'focusout', 'pointercancel', 'pointerup'])
  main.addEventListener(type, () => previewMove())
main.addEventListener('pointerdown', () => {
  main.querySelector('.scene')?.classList.add('example-over')
  main.querySelectorAll('.example-strip').forEach((e) => e.remove())
})
const seenRules = new Set<string>()
function introduceRules() {
  if (
    options.teacher ||
    store.data.settings.reduced ||
    options.difficulty === 2 ||
    !editing(p) ||
    p.checked ||
    p.undo.length
  )
    return
  const host = main.querySelector<HTMLElement>('.scene')
  if (!host) return
  const playNext = () => {
    if (!host.isConnected || dialog.open || document.hidden || host.classList.contains('example-over')) return
    const a = axes.find((axis) => !seenRules.has(mission[axis][0]))
    if (!a) return
    seenRules.add(mission[a][0])
    showExample(host, mission, a, false)
    setTimeout(playNext, 3500)
  }
  playNext()
}
function draw(target?: string, goTop = false) {
  resultObserver?.disconnect()
  cancelDrag()
  detachInk()
  detachTrail()
  detachInk = detachTrail = () => {}
  options.zoneWin = unlocked.some((b) => b.index >= 1 && b.index <= 3)
  const localTotals = totals(recordsIn(store.data.recordsByMode[mode], world))
  options.bridges = options.teacher ? 0 : localTotals.bridges
  options.reunion = unlocked.some((b) => b.index === 4)
  main.dataset.theme = worlds[world].theme
  options.simpleWords = store.data.settings.simpleWords
  options.sound = store.data.settings.sound
  options.pair = !options.teacher && mode === 'pair'
  options.difficulty = options.teacher ? 1 : store.data.settings.difficulty
  options.secret = options.pair && store.data.settings.secret
  options.byLine =
    options.secret || (!options.teacher && (options.difficulty === 0 || store.data.settings.byLine))
  options.aid = store.data.settings.aid
  const gift = store.data.gifts[mode]
  options.gift =
    !options.teacher &&
    gift !== null &&
    totals(recordsIn(store.data.recordsByMode[mode], gift)).bridges === size
      ? gift
      : null
  const buddy = store.data.companions[mode]
  options.buddy =
    !options.teacher &&
    buddy !== null &&
    totals(recordsIn(store.data.recordsByMode[mode], buddy)).bridges === size
      ? buddy
      : null
  if (options.tip && !options.teacher && options.buddy === null) {
    const pals = worlds.flatMap((_, i) =>
      totals(recordsIn(store.data.recordsByMode[mode], i)).bridges === size ? [i] : [],
    )
    options.buddy = pals.includes(4) ? 4 : (pals[Number(mission.id) % pals.length] ?? null)
  }
  options.alternate = store.data.settings.alternate
  document.body.classList.toggle('reduced', store.data.settings.reduced)
  puzzleMix(screen === 'play' && (editing(p) || options.crossing))
  let view = ''
  if (screen === 'home') view = home(store, list, course.home())
  else if (screen === 'worlds') view = atlas(store, mode)
  else if (screen === 'map') view = mapView(store, list, mode, world)
  else if (screen === 'activity') view = activity(store, list)
  else if (editing(p) || options.crossing) view = play(mission, p, options)
  else {
    const rescued = options.reunion
      ? worlds.flatMap((_, i) =>
          totals(recordsIn(store.data.recordsByMode[mode], i)).bridges === size ? [i] : [],
        )
      : []
    view = result(
      mission,
      p,
      mode,
      stage,
      options.teacher,
      localTotals,
      unlocked,
      options.sound,
      bonus,
      options.streak,
      rescued,
      store.data.recordsByMode[mode],
      options.alternate && p.turn !== undefined,
      course,
    )
  }
  const previousScroll = goTop ? 0 : main.querySelector('.result-body')?.scrollTop
  const talkOpen = !goTop && main.querySelector('.talk-tip[open]')
  main.style.setProperty('--ambient', String(-performance.now() / 1000) + 's')
  main.innerHTML = view + problemBtn(store)
  if (!store.data.settings.reduced) followSelection(main)
  if (talkOpen) main.querySelector('.talk-tip')?.setAttribute('open', '')
  const resultBody = main.querySelector('.result-body')
  if (resultBody && previousScroll) resultBody.scrollTop = previousScroll
  if (resultBody && !options.teacher) watchResult(resultBody as HTMLElement)
  if (options.placed && target?.startsWith('slot-'))
    main.querySelector(`[data-act="${target}"]`)?.classList.add('just-placed')
  options.placed = false

  const trail = main.querySelector<HTMLElement>('.trail')
  if (trail) detachTrail = mountTrail(trail)
  const jump = main.querySelector<HTMLSelectElement>('#jump')
  if (jump) {
    jump.innerHTML = worlds
      .map(
        (w, i) =>
          `<optgroup label="${w.name}">${list
            .slice(i * size, i * size + size)
            .map((m) => `<option value="${m.id}" ${m === mission ? 'selected' : ''}>${title(m)}</option>`)
            .join('')}</optgroup>`,
      )
      .join('')
    jump.onchange = () => go('teacher/' + jump.value)
  }
  const canvas = main.querySelector<HTMLCanvasElement>('.ink')
  if (canvas && options.demo) detachInk = bindInk(canvas, options.demo)
  if (!dialog.open) focus(target)
  if (goTop) window.scrollTo(0, 0)
  clearTimeout(nudgeTimer)
  if (
    screen === 'play' &&
    !options.teacher &&
    editing(p) &&
    options.difficulty !== 2 &&
    !options.tip &&
    !options.message &&
    !p.checked &&
    options.selected === null &&
    options.destination === null
  ) {
    nudgeTimer = window.setTimeout(() => {
      if (dialog.open || document.hidden) return
      const scene = main.querySelector('.scene')
      if (!scene) return
      const space = suggestSpace(mission, p.board)
      if (space >= 0) scene.querySelector('.pos' + space)?.classList.add('start-space')
      else scene.querySelector('[data-act="check"]')?.classList.add('start-space')
      const line = p.board.includes(null)
        ? p.board[1] === null
          ? '가운데 수부터 골라 볼까?'
          : '빈칸을 누르고 숫자를 골라 봐!'
        : '다리 확인으로 두 줄을 살펴봐!'
      scene.classList.add('pond-break')
      if (!store.data.settings.reduced)
        scene
          .querySelector('.otter')
          ?.insertAdjacentHTML(
            'beforeend',
            `<svg viewBox="0 0 32 32" class="watch-fish" aria-hidden="true">${fish}</svg>`,
          )
      if (p.phase === 'play' && p.undo.length === 0 && (p.intro || mission.start)) return
      let chat = scene.querySelector('.chat')
      if (!chat) {
        chat = document.createElement('p')
        chat.className = 'chat'
        scene.append(chat)
      }
      chat.textContent = line
      const mobile = scene.querySelector('.phone-brief')
      if (mobile) mobile.textContent = line
      const aid = scene.querySelector('.thinking')
      if (aid && !aid.querySelector('.task-note')) {
        const note = document.createElement('span')
        note.className = 'task-note'
        note.textContent = line
        aid.prepend(note)
      }
    }, 10000)
  }
}
function message(text: string) {
  options.message = text
  if (main.querySelector('.scene')) {
    options.tip = ''
    draw(trigger)
  } else {
    main.querySelector('.toast')?.remove()
    const toast = document.createElement('div')
    toast.className = 'toast'
    toast.textContent = text
    main.querySelector('.scene,.sheet')?.append(toast)
  }
  say(text)
  clearTimeout(toastTimer)
  const expire = () => {
    // A slow audio request can outlast the caption. Redrawing would also clear the highlighted row.
    if (readingRule() && main.querySelector('.scene .rule.speaking')) {
      toastTimer = window.setTimeout(expire, 250)
      return
    }
    options.message = ''
    if (main.querySelector('.scene .toast')) draw(actionOf(document.activeElement))
    else main.querySelector('.toast')?.remove()
  }
  toastTimer = window.setTimeout(expire, 3100)
}
const mapPositions = new Map<string, number>()
function route() {
  const returning = screen === 'play' || screen === 'activity'
  if (trigger !== 'next') options.streak = 0
  bonus = undefined
  unlocked = []
  const [view, who, id] = location.hash.slice(1).split('/')
  const prev = options.teacher
  const current = list.find((m) => m.id === (view === 'teacher' ? who : id))
  close()
  clearTransient()
  options.teacher = false
  options.demo = undefined
  mode = store.data.activeMode
  screen = 'home'
  world = 0
  if ((view === 'play' || view === 'map' || view === 'worlds') && modes.includes(who as Mode)) {
    mode = who as Mode
    store.data.activeMode = mode
    screen = view === 'worlds' ? 'worlds' : 'map'
    world =
      view === 'map' && id && worlds[Number(id) - 1]
        ? Number(id) - 1
        : worldOf(store.data.lastMissionByMode[mode] ?? '01')
    if (view === 'play' && current) {
      screen = 'play'
      mission = current
      world = worldOf(mission.id)
      p = store.open(mission, mode)
      mission = playingMission(current, p)
    }
    save()
  } else if (view === 'teacher' && current) {
    if (!prev) options.large = false
    screen = 'play'
    options.teacher = true
    mission = current
    world = worldOf(mission.id)
    const demo = demoBoards.get(mission.id) ?? newDemo(mission)
    demo.writing = null
    demo.reveal = 0
    demoBoards.set(mission.id, demo)
    options.demo = demo
    p = demo.boards[demo.active]
  } else if (view === 'activity') screen = 'activity'
  if (prev && !options.teacher) {
    demoBoards.clear()
    options.shade = 0
  }
  document.title =
    (screen === 'play'
      ? title(mission)
      : screen === 'worlds'
        ? '세계 지도'
        : screen === 'map'
          ? worlds[world].name
          : screen === 'activity'
            ? '이번 활동'
            : '다섯 세계의 모험') + ' · 수다리'
  draw(undefined, true)
  if (screen === 'map' && returning) {
    window.scrollTo(0, mapPositions.get(location.hash) ?? 0)
    main.querySelector<HTMLElement>('.stop.current')?.scrollIntoView({ block: 'nearest' })
  }
  if (screen === 'play') {
    introduceRules()
    say(title(mission) + (p.phase === 'retry' ? ' 재도전 이어하기' : ''))
    if (!options.teacher && store.damaged[mode].has(mission.id)) problem()
  }
}
let nav: ReturnType<typeof navigation>
function go(path: string, replace = false) {
  nav.go(path, replace)
}
function finish() {
  clearTransient()
  draw(undefined, true)
  say(main.querySelector('h1')?.textContent || '다리를 이었어요')
}
function movable() {
  return options.teacher ? mission : { ...mission, tiles: cardsFor(mission, p, options.difficulty) }
}
function afterMove(target: string, quickSlot: number | null = null) {
  if (
    !options.teacher &&
    p.phase === 'play' &&
    (options.difficulty === 0 || options.aid > 0 || (p.intro && options.difficulty !== 2))
  )
    p.guidedStart = true
  const animate = store.data.settings.reduced ? null : rememberTiles(main)
  clearTransient()
  options.quickSlot = quickSlot
  if (options.pair) p.turn = (p.turn ?? (p.phase === 'retry' ? 2 : 1)) === 1 ? 2 : 1
  options.placed = true
  if (!options.teacher) save()
  draw(target)
  animate?.()
  effect(target === 'undo' || target.startsWith('tile-') ? 'back' : 'set')
}
function playAction(a: string) {
  if (options.crossing) {
    if (a === 'skip') finish()
    return
  }
  const persist = () => {
    if (!options.teacher) save()
  }
  if (a.startsWith('tile-') || a.startsWith('slot-') || a === 'return') {
    const tile = a.startsWith('tile-')
    const index = a === 'return' ? null : Number(a.split('-')[1])
    const value = tile ? index : index !== null ? p.board[index] : null
    if (
      !options.teacher &&
      options.difficulty !== 2 &&
      tile &&
      value !== null &&
      options.destination === null &&
      options.selected === null
    ) {
      const quick = lastSpace(p.board) ?? options.quickSlot
      if (quick !== null && move(movable(), p, value, quick)) {
        afterMove('slot-' + quick, quick)
        say(positions[quick] + ' 칸에 ' + value + '! 다리 확인을 눌러요.')
        return
      }
    }
    options.quickSlot = null
    if (!tile && index === 1 && mission.lockedCenter !== null) {
      effect('again')
      message(`가운데 ${mission.lockedCenter}은 고정된 수예요.`)
      return
    }
    if (options.destination !== null && value !== null) {
      const to = options.destination
      if (move(movable(), p, value, to)) afterMove('slot-' + to)
      return
    }
    const selected = options.selected
    if (tile && selected !== null && value !== null && p.board.includes(selected)) {
      const slot = p.board.indexOf(selected)
      if (move(movable(), p, value, slot)) afterMove('slot-' + slot)
      return
    }
    if (selected !== null && !tile && value !== selected) {
      if (move(movable(), p, selected, index)) afterMove(index === null ? 'tile-' + selected : a)
      return
    }
    if (value === null) {
      options.message = ''
      options.destination = options.destination === index ? null : index
      effect(options.destination === null ? 'tap' : 'pick')
      draw(a)
      say(options.destination === null ? '선택을 취소했어요.' : '놓을 숫자를 골라요.')
      return
    }
    options.message = ''
    options.selected = selected === value ? null : value
    effect(options.selected === null ? 'tap' : 'pick')
    draw(a)
    return
  }
  if (a === 'undo') {
    if (!options.teacher && (options.selected !== null || options.destination !== null)) {
      options.selected = options.destination = null
      effect('back')
      draw('undo')
      say('선택을 취소했어요.')
    } else if (undoMove(p)) afterMove('undo')
    else if (!options.teacher) message('아직 놓은 숫자가 없어요.')
    return
  }
  if (a === 'dismiss') {
    options.hideFeedback = true
    draw('check')
    return
  }
  if (a === 'clue') {
    options.clueIndex = 1 - options.clueIndex
    draw(a)
    say(main.querySelector('.feedback p:last-of-type')!.textContent!)
  }
  if (a === 'check') {
    options.destination = null
    options.tip = ''
    const records = store.data.recordsByMode[mode]
    const previous = badges(records, world)
    const outcome = submit(movable(), p)
    if (outcome === 'incomplete') {
      effect('again')
      message(`아직 ${p.board.filter((v) => v === null).length}칸이 비어 있어요.`)
      return
    }
    options.message = ''
    options.selected = null
    if (outcome === 'wrong' && !options.teacher) {
      p.mistakes = (p.mistakes ?? 0) + 1
      p.held = axes.find((a) => completed(mission, p.board, a))
    }
    if (outcome === 'success' && !options.teacher && p.phase === 'firstResult') {
      p.guidedStart = Boolean(
        (p.intro && options.difficulty !== 2) || options.difficulty === 0 || options.aid > 0 || p.guidedStart,
      )
      p.independent = !p.guidedStart && !p.maxHint && !p.placedTogether && !p.twoChoices
    }
    if (outcome !== 'duplicate') persist()
    if (outcome !== 'success') {
      effect('again')
      if (outcome !== 'duplicate') options.streak = 0
      options.hideFeedback = false
      draw(a)
      say(main.querySelector('.feedback')?.textContent || '')
      return
    }
    unlocked = options.teacher ? [] : badges(records, world).filter((b, i) => b.done && !previous[i].done)
    const zone = unlocked.find((b) => b.index >= 1 && b.index <= 3)
    bonus = zone ? bonusFor(world * 3 + zone.index - 1, options.simpleWords) : undefined
    if (!options.teacher && p.phase !== 'practiceResult') options.streak++
    effect('win')
    if (store.data.settings.reduced) {
      finish()
      return
    }
    options.crossing = true
    draw('skip')
    cancelScene = crossing(
      () => {
        options.arrived = true
        main.querySelector('.scene')?.classList.add('arrived')
      },
      finish,
      p.phase === 'practiceResult',
      options.reunion,
    )
    return
  }
  if (a === 'hint' || a === 'hint-next' || a === 'hint-prev') {
    const guided = p.checked && (p.mistakes ?? 0) >= 3 && !options.tip
    if (a === 'hint' && ((options.tip && options.tipLevel === 2) || guided) && !options.teacher) {
      const choice = twoChoices(mission, p, cardsFor(mission, p, options.difficulty))
      if (!choice) {
        message('두 줄을 다 맞췄는지 다리 확인을 눌러 봐!')
        return
      }
      if (guided) {
        hint(p)
        hint(p)
        persist()
      }
      if (p.phase !== 'practice') {
        p.twoChoices = (p.twoChoices ?? 0) + 1
        persist()
      }
      const help = guided && (p.mistakes ?? 0) >= 4
      modal(
        positions[choice.slot] + ' 칸에 어울리는 수는?',
        `<p>지금 놓은 수를 최대한 살려 보자. 한 수만 같이 골라 봐!</p><div class="actions fork-picks">${choice.choices.map((v) => btn('choose-' + v, String(v), 'honey')).join('')}</div><p role="status" class="fork-note">다리에 있는 수를 고르면 위치가 바뀌어요.</p>${help ? btn('place-together', '수달과 한 칸 놓기', 'teal') : ''}`,
        'fork-sheet',
      )
      fork = choice
      return
    }
    const t =
      p.phase === 'practice' && p.variant !== undefined
        ? practiceHints(mission, p, options.simpleWords)
        : notes[mission.id]
    if (a !== 'hint-prev') {
      hint(p)
      persist()
    }
    options.tipLevel = a === 'hint-prev' || p.hintStep === 1 ? 1 : 2
    const direction = hintDirection(mission, p, options.tipLevel)
    const custom =
      !options.teacher && options.tipLevel === 2 && (!p.checked || p.checks > 1)
        ? guidedClue(mission, p, direction)
        : ''
    options.tip = options.tipLevel === 1 ? t.hint1 : custom || hint2(mission, p, t)
    options.message = ''
    draw(options.tipLevel === 1 ? 'hint-next' : 'close')
    say(options.tipLevel + '단계 힌트. ' + options.tip)
    return
  }
  if (a === 'line-tip') {
    store.data.settings.byLine = true
    persist()
    options.tip = ''
    options.hideFeedback = true
    draw('hint')
    say('가로부터 한 줄씩 도와줄게. 놀이 설정에서 끌 수 있어!')
    return
  }
  if (a === 'first-look' && p.first)
    modal(
      '첫 풀이 · ' + title(mission),
      mini(p.first) +
        proof(mission, p.first) +
        '<p>가운데 수를 바꿔 두 길을 다시 완성해 보세요.</p>' +
        btn('close', '도전 이어가기', 'teal'),
    )
  if (a === 'reset')
    modal(
      '판 다시 놓기',
      `<p>${p.phase === 'retry' ? '첫 풀이에서 다시 시작할까요?' : mission.start ? '미션을 시작할 때의 배치로 돌아갈까요?' : '지금 놓은 수를 모두 거두고 다시 시작할까요?'}</p><div class="actions">${btn('close', '취소')}${btn('reset-yes', '다시 놓기', 'honey')}</div>`,
    )
  if (a === 'reset-yes' || a === 'practice' || a === 'retry' || a === 'original') {
    close()
    clearTransient()
    bonus = undefined
    unlocked = []
    if (options.demo) {
      const d = options.demo
      p = fresh(mission)
      d.boards[d.active] = p
      d.notes[d.active] = []
      d.focus = null
    } else if (a === 'original') {
      mission = list[Number(mission.id) - 1]
      p.phase = p.second ? 'compare' : 'firstResult'
      p.board = (p.second || p.first)!.slice()
      p.undo = []
      p.checked = false
    } else {
      const phase = a === 'retry' ? 'retry' : a === 'practice' ? 'practice' : p.phase
      const base = list[Number(mission.id) - 1]
      if (a === 'practice') {
        p.variant = ((p.variant ?? -1) + 1) % variations(base).length
        mission = variations(base)[p.variant]
      } else if (phase !== 'practice') mission = base
      if (phase === 'play' || phase === 'retry' || phase === 'practice') {
        startAttempt(mission, p, phase)
        prepareStart(mission, p, options.difficulty)
      }
    }
    persist()
    draw(undefined, true)
    if (a === 'retry')
      message(
        mode === 'pair'
          ? '이번에는 가로와 세로를 바꿔요. 다른 길도 찾아볼까요?'
          : '다른 가운데로 새 길을 찾아볼까요?',
      )
  }
  if (a === 'next') {
    const index = course.index(mode, mission.id)
    if (index >= 0 && course.plan) {
      const next = course.plan.ids[index + 1]
      if (next) go('play/' + mode + '/' + next)
      else
        modal(
          '코스를 마쳤어요!',
          '<p>' +
            course.plan.ids.join(' → ') +
            '</p><p>어떤 규칙이 기억에 남나요?</p><div class="actions">' +
            btn('home', '처음으로') +
            btn('activity', '활동 보기', 'honey') +
            btn('study-exit', '마무리 다리', 'teal') +
            '</div>',
        )
      return
    }
    const next = list[Number(mission.id)]
    go(Number(mission.id) % size === 0 ? 'activity' : next ? 'play/' + mode + '/' + next.id : 'activity')
  }
  if (a === 'page-result') {
    const body = main.querySelector<HTMLElement>('.result-body')
    if (body)
      body.scrollTop =
        body.scrollTop + body.clientHeight >= body.scrollHeight - 2
          ? 0
          : body.scrollTop + body.clientHeight * 0.82
    return
  }
  if (a === 'compare') {
    stage = (stage + 1) % 3
    draw('compare')
    say(main.querySelector('.question')!.textContent!)
    main.querySelector('.question')?.scrollIntoView({ block: 'nearest' })
  }
  if (a === 'zoom') {
    options.large = !options.large
    draw(a)
  }
  if (options.teacher && (a === 'example' || a.startsWith('examples-'))) {
    const index = a === 'example' ? 0 : Number(a.slice(9))
    modal('예시 풀이 · ' + title(mission), examples(mission, index), 'big')
  }
  if (a === 'note')
    modal(
      '교사 해설',
      answerInfo(mission) +
        `<p>${notes[mission.id].teacherNote}</p>${!mission.allowNewCenter ? '<p>가능한 가운데 수가 하나뿐이라 다른 배치를 만들어도 깃발은 주어지지 않아요.</p>' : ''}<p>발문 · ${mission.question}</p><div class="actions">${btn('example', '다른 풀이 보기', 'teal')}${btn('prompts', '수업 질문 보기')}</div>`,
    )
}
function updateSpeakers() {
  const on = store.data.settings.sound
  options.sound = on
  const button = main.querySelector('[data-act="sound"]')
  if (button) {
    button.innerHTML = icon(on ? 'sound' : 'mute')
    button.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기')
    button.setAttribute('title', on ? '소리 끄기' : '소리 켜기')
    button.setAttribute('aria-pressed', String(on))
  }
  const master = dialog.querySelector('[data-act="audio"]')
  if (master) {
    master.innerHTML = audioLabel(on)
    master.setAttribute('aria-pressed', String(on))
  }
}
function settings() {
  modal('놀이 설정', settingsView(store, screen, p, options.teacher))
  if (screen === 'home') void checkOffline()
}
function questionDialog() {
  const r = review!
  modal(
    title(r.m),
    `<p>${r.m.question}</p>${explain(r.p, r.mode)}${btn('resume-' + r.mode + '-' + r.m.id, '다리 열기', 'teal')}`,
  )
}
function demoAction(a: string, d: Demo) {
  const showPanel = () => modal('수업 도구', teacherPanel(d, options.shade), 'workshop')
  switch (a) {
    case 'teach':
      showPanel()
      return true
    case 'shade':
      options.shade = (options.shade + 1) % 3
      draw()
      showPanel()
      focus('shade', dialog)
      return true
    case 'focus-h':
    case 'focus-v':
    case 'focus-none':
      d.focus = a === 'focus-h' ? 'horizontal' : a === 'focus-v' ? 'vertical' : null
      break
    case 'pen':
    case 'eraser':
    case 'highlighter':
      d.writing = a
      break
    case 'ink-undo':
      d.notes[d.active].pop()
      break
    case 'ink-clear':
      d.notes[d.active] = []
      break
    case 'pen-end':
      d.writing = null
      break
    case 'reveal':
      d.reveal = Math.min(d.reveal + 1, mission.lockedCenter ? 4 : 5)
      break
    case 'reveal-prev':
      d.reveal = Math.max(0, d.reveal - 1)
      break
    case 'reveal-all':
      d.reveal = mission.lockedCenter ? 4 : 5
      break
    case 'reveal-end':
      d.reveal = 0
      break
    case 'prompts':
      modal('발문 카드 · ' + title(mission), prompts(mission))
      return true
    case 'boards':
      modal(
        '두 판 비교 · ' + title(mission),
        `<div class="solutions">${d.boards.map((item, i) => `<section>${btn('board-' + (i ? 'b' : 'a'), (i ? 'B' : 'A') + '판 편집', 'teal')}${mini(item.board, i ? d.boards[0].board : undefined)}${axes.map((axis) => `<p>${axis === 'horizontal' ? '가로' : '세로'}　${expression(mission, axis, item.board, true)}</p>`).join('')}</section>`).join('')}</div>`,
        'big',
      )
      return true
    case 'board-a':
    case 'board-b':
    case 'edit-demo':
      d.active = a === 'edit-demo' ? d.active : a === 'board-b' ? 1 : 0
      p = d.boards[d.active]
      if (!editing(p)) {
        p.phase = 'play'
        p.first = null
        p.checked = false
      }
      break
    default:
      return false
  }
  close()
  clearTransient()
  draw(a)
  return true
}
function handle(a: string) {
  if (course.handle(a, list, dialog, modal, go, draw)) return
  if (a === 'offline') {
    void checkOffline(true)
    return
  }
  if (handleRecords(a, store, list)) return
  const resultOpen = screen === 'play' && !options.teacher && !editing(p) && !options.crossing
  if (resultOpen && inquiry.handle(a, mission, p, mode === 'pair', modal, save, options.simpleWords)) return
  if (a === 'center-pick' && resultOpen) {
    modal(
      '내 숫자로 도전',
      `<p>어떤 수를 가운데 놓고 시작할까?</p><div class="actions fork-picks">${centers(mission)
        .map((c) => btn('center-play-' + c, String(c), 'honey'))
        .join('')}</div><p>새 다리를 만들어도 첫 풀이와 깃발은 그대로야.</p>`,
      'fork-sheet',
    )
    return
  }
  let first = false
  if (a === 'today' && screen === 'home') {
    dateOfTrip = dayNumber()
    dayTrip = daily(list, store.data.recordsByMode.solo, store.data.settings.difficulty, dateOfTrip)
    quiz = dayTrip[0]
    first = true
  } else if (
    a === 'trip-next' &&
    quiz instanceof Extra &&
    quiz.stage === 'won' &&
    quiz.round > 0 &&
    quiz.round < 3
  ) {
    quiz = dayTrip[quiz.round]
    first = true
  } else if (a === 'repair-start' && resultOpen && bonus) {
    quiz = new Extra(mission, p.board as number[], 'repair', Number(mission.id))
    first = true
  } else if (a.startsWith('center-play-') && resultOpen) {
    quiz = challenge(mission, Number(a.split('-')[2]))
    first = true
  } else if (a === 'another-way' && resultOpen) {
    quiz = new AnotherWay(mission, p.board as number[])
    first = true
  } else if (a === 'quiz-start' && resultOpen && mode === 'pair') {
    quiz = new Riddle(mission, p.board)
    first = true
  }
  if (first || (a.startsWith('quiz-') && dialog.open && quiz)) {
    if (!quiz) return
    if (!first) quiz.act(a)
    const extra = quiz instanceof Extra ? quiz : null
    const won = quiz.stage === 'won'
    if (extra?.round === 3 && won) {
      store.data.stamp = dateOfTrip
      save()
      draw()
    }
    const nextRound = extra && extra.round > 0 && extra.round < 3
    const done = extra
      ? nextRound
        ? btn('trip-next', '다음 문제', 'honey')
        : btn('close', '마치기', 'honey')
      : undefined
    const view = riddleView(quiz, done, extra?.repair && !extra.single, options.simpleWords)
    const keep = dialog.scrollTop
    const next = won
      ? extra
        ? nextRound
          ? 'trip-next'
          : 'close'
        : 'quiz-again'
      : first || a === 'quiz-again'
        ? 'quiz-spot-' + (quiz.hidden[0] ?? 0)
        : a
    if (quiz instanceof AnotherWay) {
      if (won) {
        modal(
          '다른 배치도 정답이야!',
          comparison(quiz.original, quiz.board) +
            `<p>${quiz.note}</p><div class="actions">${btn('another-way', '한 번 더')}${btn('close', '마치기', 'teal')}</div>`,
          'big',
        )
        effect('gold')
        say(quiz.note)
        return
      }
      view.title = '다른 배치 찾기'
    }
    const prize = extra?.round === 3 && won
    const title = prize
      ? '오늘의 모험 성공!'
      : extra
        ? won
          ? '다리를 이었어요!'
          : extra.headline
        : view.title
    const stamp = prize ? `<div class="trip-stamp">${icon('paw')}세 다리 완성!</div>` : ''
    modal(title, stamp + view.html, 'quiz-dialog' + (prize ? ' stamped' : ''), next)
    if (!first && !won) dialog.scrollTop = keep
    if (!dialog.contains(document.activeElement) || document.activeElement === dialog)
      dialog
        .querySelector<HTMLButtonElement>('.quiz-grid button:not(:disabled),.actions button:not(:disabled)')
        ?.focus({ preventScroll: true })
    say(view.text)
    if (a === 'quiz-check') effect(won ? 'gold' : 'again')
    return
  }
  if (a.startsWith('read-') && screen === 'play' && !options.crossing) {
    const axis = a === 'read-horizontal' ? 'horizontal' : 'vertical'
    const code = mission[axis]
    const term = label(code, axis === 'vertical')
    const text =
      narration(axis, code) + (options.simpleWords && /^[DRGS]/.test(code) ? ' (' + term + ')' : '')
    message(options.sound ? text : '소리를 켜면 읽어 줘요. ' + text)
    const rule = main.querySelector('.rule.' + axis)
    const scene = main.querySelector('.scene')
    showExample(main, mission, axis, store.data.settings.reduced)
    rule?.classList.add('speaking')
    scene?.classList.add('read-' + axis)
    if (options.sound)
      speakRule(axis, mission[axis], (ok) => {
        rule?.classList.remove('speaking')
        scene?.classList.remove('read-' + axis)
        if (!ok && rule?.isConnected) message(text)
      })
    return
  }
  if (a === 'place-together' && fork && dialog.open) {
    const value = fork.choices.find((v) => fork!.valid.includes(v))
    if (value !== undefined) {
      if (p.phase !== 'practice') p.placedTogether = (p.placedTogether ?? 0) + 1
      handle('choose-' + value)
    }
    return
  }
  if (a.startsWith('choose-') && fork && dialog.open) {
    const value = Number(a.slice(7))
    if (!fork.choices.includes(value)) return
    if (!fork.valid.includes(value)) {
      dialog.querySelector('.fork-note')!.textContent = '이 수로는 더 많이 옮겨야 해. 다른 수를 골라 볼까?'
      return
    }
    const slot = fork.slot
    close()
    if (move(movable(), p, value, slot)) {
      afterMove('slot-' + slot)
      say(positions[slot] + ' 칸에 놓았어. 나머지도 살펴봐!')
    }
    return
  }
  if (a === 'close') {
    if (!dialog.open && options.tip) {
      options.tip = ''
      draw('hint')
      return
    }
    close()
    return
  }
  if (options.crossing && !['skip', 'map', 'home', 'exit', 'sound'].includes(a)) return
  if (options.demo && demoAction(a, options.demo)) return
  if (a.startsWith('pal-')) {
    const friend = main.querySelector<HTMLElement>('[data-act="' + a + '"]')
    if (friend) {
      const index = Number(a.slice(4))
      const reply = [
        '폴짝! 같이 가자!',
        '꽥꽥! 힘내!',
        '도토리처럼 단단해!',
        '꼬리 살랑! 잘하고 있어!',
        '부엉! 힌트가 필요하면 불러!',
      ][index]
      const tag = document.createElement('span')
      tag.className = 'pal-heart'
      tag.textContent = '♥'
      friend.querySelector('.pal-heart')?.remove()
      friend.append(tag)
      if (!store.data.settings.reduced) {
        main
          .querySelector('.otter .joint-arm')
          ?.animate(
            [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-54deg)' }, { transform: 'rotate(0deg)' }],
            { duration: 480, iterations: 2 },
          )
      }
      if (!store.data.settings.reduced)
        friend
          .querySelector('.animal')
          ?.animate([{ translate: '0 0' }, { translate: '0 -17%' }, { translate: '0 0' }], {
            duration: 380,
            iterations: 2,
          })
      setTimeout(() => tag.remove(), 1050)
      say(reply)
      effect('pal')
    }
    return
  }
  if (a === 'pet') {
    const pet = main.querySelector<HTMLElement>('[data-act=pet]')
    if (pet) {
      say(greet(pet, store.data.settings.reduced))
      effect('pal')
    }
    return
  }
  if (a.startsWith('bonus-') && bonus && !bonus.done) {
    if (a === 'bonus-skip') {
      bonus = undefined
      draw('next')
      say('보너스를 건너뛰었어요.')
    } else {
      const i = Number(a.slice(6))
      if (i === bonus.answer) {
        bonus.done = true
        effect('gold')
        draw('next')
        say('황금 다리도 건넜어요. ' + bonus.proof)
      } else {
        effect('again')
        bonus.wrong = i
        draw(a)
        say('한 번 더 골라 봐!')
      }
    }
    return
  }
  if (a === 'worlds') {
    go('worlds/' + mode)
    return
  }
  if (a.startsWith('world-')) {
    go('map/' + mode + '/' + a.slice(6))
    return
  }
  if (a === 'journal' || a.startsWith('album-') || a.startsWith('wear-') || a.startsWith('buddy-')) {
    const w = a === 'journal' ? world : Number(a.split('-')[1])
    const records = store.data.recordsByMode[mode]
    const earned = totals(recordsIn(records, w)).bridges === size
    if (a.startsWith('wear-') && earned) {
      const inventory = store.data.gifts
      inventory[mode] = inventory[mode] === w ? null : w
      save()
      say(gifts[w] + (inventory[mode] === null ? ' 벗었어!' : ' 착용했어!'))
    }
    if (a.startsWith('buddy-') && totals(recordsIn(records, w)).bridges === size) {
      const companions = store.data.companions
      companions[mode] = companions[mode] === w ? null : w
      save()
      say(companions[mode] === w ? worlds[w].animal + '와 함께 떠나요!' : '친구가 잠시 쉬어요.')
    }
    modal(
      '모험 수첩 · ' + modeNames[mode],
      album(records, w, store.data.companions[mode]) +
        wardrobe(w, earned, store.data.gifts[mode]) +
        journal(records, w) +
        (screen === 'activity'
          ? ''
          : '<div class="actions">' + btn('activity', '이번 활동 기록', 'teal') + '</div>'),
      'big album',
      a === 'journal' ? 'close' : a,
    )
    return
  }
  if (a === 'home' || a === 'exit') {
    go('home', options.teacher)
    return
  }
  if (a === 'map') {
    go(screen === 'activity' ? 'worlds/' + mode : 'map/' + mode + '/' + (world + 1))
    return
  }
  if (a === 'pair' || a === 'solo') {
    go('worlds/' + a)
    return
  }
  if (a === 'teacher') {
    go('teacher/01')
    return
  }
  if (a === 'activity') {
    go('activity')
    return
  }
  if (a === 'problem') {
    problem()
    return
  }
  if (a.startsWith('repair-')) {
    const [, k, n] = a.split('-')
    const damaged = store.damaged[k as Mode]
    store.repair(k as Mode, [...damaged.keys()][Number(n)])
    close()
    draw()
    if (store.problem) problem()
    return
  }
  if (a.startsWith('open-')) {
    go('play/' + mode + '/' + a.split('-')[1])
    return
  }
  if (a.startsWith('resume-')) {
    const [, k, id] = a.split('-')
    go('play/' + k + '/' + id)
    return
  }
  if (a.startsWith('question-')) {
    const [, k, id] = a.split('-')
    review = {
      mode: k as Mode,
      m: list.find((m) => m.id === id)!,
      p: store.data.recordsByMode[k as Mode][id],
    }
    questionDialog()
    return
  }
  if (a === 'explain' || a === 'later') {
    const target = review?.p ?? p
    if (a === 'explain') target.explained = !target.explained
    save()
    draw('explain')
    if (review) {
      if (a === 'later') close()
      else {
        questionDialog()
        focus('explain', dialog)
      }
    } else if (a === 'later') message('이번 활동에서 질문을 다시 볼 수 있어요.')
    return
  }
  if (a === 'export') {
    download(store)
    return
  }
  if (a === 'new') {
    modal(
      '새 모둠',
      `<p>이 기기에 저장된 ‘${modeNames.solo}’와 ‘${modeNames.pair}’ 기록을 모두 지울까요?</p><div class="actions">${saveBtn}${btn('close', '취소')}${btn('erase', '지우고 시작', 'teal')}</div>`,
    )
    return
  }
  if (a === 'erase') {
    if (store.clear()) resetHome()
    else
      modal(
        '기록을 지우지 못했어요',
        '<p>브라우저 저장 설정을 확인해 주세요. 지금 기록은 남겨 두었어요.</p>' + saveBtn,
      )
    return
  }
  if (a === 'free-map' && screen === 'map' && mode === 'pair') {
    store.data.settings.secret = false
    store.data.settings.alternate = false
    save()
    draw()
    say('순서 없이 함께 놓아요.')
    return
  }
  if (a === 'secret-map' && screen === 'map' && mode === 'pair') {
    const d = store.data.settings
    d.secret = !d.secret
    d.alternate = false
    save()
    draw(a)
    say(d.secret ? '가로는 1번이 설명하고 2번이 놓아요. 세로는 역할을 바꿔요.' : '비밀 작전을 마쳤어요.')
    return
  }
  if (a === 'alternate-map' && screen === 'map' && mode === 'pair') {
    store.data.settings.secret = false
    store.data.settings.alternate = !store.data.settings.alternate
    save()
    draw(a)
    say(
      store.data.settings.alternate
        ? '번갈아 놓기를 켰어요. 한 수마다 차례가 바뀌어요.'
        : '순서 없이 함께 놓아요.',
    )
    return
  }
  if (a.startsWith('difficulty-') || a === 'easy-keep' || a === 'easy-new') {
    const d = store.data.settings
    const easyChoice = a === 'easy-keep' || a === 'easy-new'
    const choice = easyChoice ? 0 : (Number(a.slice(-1)) as Difficulty)
    if (
      a === 'difficulty-0' &&
      screen === 'play' &&
      !options.teacher &&
      editing(p) &&
      (p.undo.length || p.checked) &&
      p.phase !== 'retry'
    ) {
      modal(
        '어떻게 도와줄까?',
        `<p>지금 놓은 숫자를 두고 계산 도움만 받을 수 있어요. 새로 시작하면 이번 판의 숫자만 처음으로 돌아가요.</p><div class="actions">${btn('easy-keep', '지금 판에서 도움받기', 'honey')}${btn('easy-new', '쉬운 판으로 시작하기', 'cream')}</div>`,
      )
      return
    }
    d.difficulty = choice
    d.aid = d.difficulty === 0 ? 2 : 0
    if (screen === 'play' && !options.teacher && editing(p)) {
      if (a === 'easy-new' && (p.phase === 'practice' || p.phase === 'play'))
        startAttempt(mission, p, p.phase)
      if (a !== 'easy-keep' && !p.undo.length && !p.checked) prepareStart(mission, p, d.difficulty)
      clearTransient()
    }
    save()
    if (easyChoice) {
      close()
      draw('menu')
      say(a === 'easy-keep' ? '지금 판에 계산 도움을 켰어요.' : '쉬운 판으로 다시 시작했어요.')
      return
    }
    draw()
    settings()
    focus(a, dialog)
    return
  }
  if (a.startsWith('words-')) {
    store.data.settings.simpleWords = a === 'words-0'
    save()
    draw()
    settings()
    focus(a, dialog)
    return
  }
  if (a.startsWith('aid-') || a === 'alternate' || a === 'by-line') {
    const settingsData = store.data.settings
    if (a === 'by-line') settingsData.byLine = !settingsData.byLine
    else if (a === 'alternate') {
      settingsData.secret = false
      settingsData.alternate = !settingsData.alternate
    } else settingsData.aid = Number(a.slice(-1))
    save()
    draw()
    settings()
    focus(a, dialog)
    return
  }
  if (a === 'sound' || a === 'audio' || a === 'motion') {
    const d = store.data.settings
    if (a === 'motion') d.reduced = !d.reduced
    else {
      d.sound = !d.sound
      syncAudio(d, true)
      if (d.sound) effect('tap')
      save()
      updateSpeakers()
      return
    }
    save()
    draw(a)
    settings()
    focus(a, dialog)
    return
  }
  if (a === 'fullscreen') {
    close()
    const task = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.()
    const fail = () =>
      modal(
        '전체 화면 안내',
        '<p>이 브라우저는 전체 화면 전환을 지원하지 않아요. 브라우저의 전체 화면 메뉴를 이용해 주세요.</p>',
      )
    if (task) void task.catch(fail)
    else fail()
    return
  }
  if (a === 'settings' || a === 'menu') {
    settings()
    return
  }
  if (a === 'help') {
    modal(
      '놀이 방법',
      `<p>숫자와 빈칸을 한 번씩 눌러요. 쉬움과 보통은 마지막 한 칸에 숫자만 눌러도 들어가요. 도전은 마지막까지 놓을 칸을 직접 골라요. ✓가 있는 카드는 다리에 놓인 수예요. 어느 쪽을 먼저 눌러도 돼요. 숫자를 끌어서 놓아도 돼요. 놓인 숫자끼리 바꾸거나 받침대로 돌려보낼 수도 있어요.</p><p>소리를 켜고 가로 또는 세로 규칙을 누르면 읽어 줘요. 2단계 힌트가 열리면 아래의 ‘두 수 힌트’를 눌러 한 칸을 같이 풀 수 있어요.</p><p>가로는 왼쪽에서 오른쪽으로, 세로는 위에서 아래로 읽어요. 가운데 수는 두 줄 모두에 써요.</p><p>두 규칙을 맞춘 다음 ‘다리 확인’을 눌러요. 깃발 미션에서는 다른 가운데로 한 번 더 풀어 보세요.</p><p>짝과 함께라면 가로와 세로를 하나씩 맡고 가운데는 의논해요.</p><p>빈칸이 어려우면 놀이 설정에서 ‘쉬움’을 골라요. 세계 지도에서 원하는 곳으로 떠나요. 미리 놓인 숫자도 자물쇠가 없으면 옮길 수 있어요. 한 곳에서 다리 12개를 이으면 새 친구를 만나요. 모험 수첩에서 친구를 골라 함께 떠나 보세요.</p>${btn('close', '알겠어요', 'honey')}`,
    )
    return
  }
  if (screen === 'play') playAction(a)
}
dialog.addEventListener('input', (e) => {
  const slider = e.target
  if (!(slider instanceof HTMLInputElement) || !['music-volume', 'effects-volume'].includes(slider.id)) return
  const d = store.data.settings
  const music = slider.id === 'music-volume'
  const level = slider.valueAsNumber
  if (music) d.musicVolume = level
  else d.effectsVolume = level
  if (level > 0) d.sound = true
  dialog.querySelector(music ? '#music-value' : '#effects-value')!.textContent = level ? level + '%' : '끔'
  syncAudio(d, true)
  updateSpeakers()
  save()
})
dialog.addEventListener('change', (e) => {
  if (e.target instanceof HTMLInputElement && e.target.id === 'effects-volume') effect('pick')
})
let recentTap = { act: '', stamp: 0 }
document.addEventListener('click', (e) => {
  if (store?.changed()) refreshShared()
  const access = main.querySelector<HTMLDetailsElement>('.access[open]')
  if (access && !access.contains(e.target as Node)) access.open = false
  const target = (e.target as Element).closest('button, summary')
  if (target && !target.isConnected) return
  const a = actionOf(e.target as Element)
  if (a && e.detail > 0) {
    const tapKey = location.hash + ':' + a + ':' + (target?.getAttribute('data-value') ?? '')
    if (
      tapKey === recentTap.act &&
      e.timeStamp - recentTap.stamp < 125 &&
      /^(?:tile-|slot-|check$|bonus-|choose-|quiz-|map$|next$|read-)/.test(a)
    )
      return
    recentTap = { act: tapKey, stamp: e.timeStamp }
  }
  if (
    target &&
    store?.data.settings.sound &&
    a !== 'audio' &&
    a !== 'sound' &&
    !target.matches(':disabled')
  ) {
    syncAudio(store.data.settings, true)
    const cue = clickCue(a ?? 'tap')
    if (cue) effect(cue)
  }
  if (a) {
    trigger = a
    handle(a)
    trigger = ''
  }
})
document.addEventListener('keydown', trapOverlay)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !dialog.open && options.destination !== null) {
    options.destination = null
    draw(actionOf(document.activeElement))
    return
  }
  if (e.key === 'Escape' && !dialog.open && options.tip && options.selected === null) {
    handle('close')
    return
  }
  if (e.key === 'Escape' && !dialog.open && options.demo?.writing) {
    handle('pen-end')
    return
  }
  if (e.key === 'Escape' && !dialog.open && options.demo?.reveal) {
    handle('reveal-end')
    return
  }
  if (e.key === 'Escape' && !dialog.open && options.selected !== null) {
    options.selected = null
    draw(actionOf(document.activeElement))
  }
})
async function load() {
  main.innerHTML = '<p class="loading">다리를 준비하고 있어요</p>'
  try {
    const read = async (url: string) => {
      const r = await fetch(url, { signal: AbortSignal.timeout(12000) })
      if (!r.ok) throw Error('데이터')
      return r.json()
    }
    const [data, teaching] = await Promise.all([read(missionsUrl), read(notesUrl)])
    const game = campaign(data, teaching)
    list = game.list
    notes = game.notes
  } catch {
    main.innerHTML = `<div class="loading">미션을 열지 못했어요<br>${btn('reload', '다시 시도', 'honey')}</div>`
    main.querySelector('button')!.onclick = () => void load()
    return
  }
  store = readStore(list)
  course = new Course(list)
  window.addEventListener('storage', (e) => {
    if (e.key === key || e.key === null) refreshShared()
  })
  window.addEventListener('focus', refreshShared)
  nav = navigation(list, route, close, () => {
    if (screen === 'map') mapPositions.set(location.hash, window.scrollY)
  })
  nav.initRoutes()
  window.addEventListener('popstate', route)
  document.addEventListener('visibilitychange', () => syncAudio(store.data.settings))
  window.addEventListener('pagehide', () => {
    cancelScene()
    syncAudio(store.data.settings, false, true)
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      if (store.changed()) {
        refreshShared()
        return
      }
      route()
      syncAudio(store.data.settings)
    }
  })
  route()
  if (store.problem) problem()
}
void load()

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  })
}
