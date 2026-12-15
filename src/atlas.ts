import { soundBtn } from './play.ts'
import { invite } from './party.ts'
import panorama from './paint/atlas.webp'
import portrait from './paint/portrait.webp'
import otter from '../sudari-spec/art/otter.png'
import { icon, animal, landscapes } from './art.ts'
import { btn, modeNames } from './controls.ts'
import { totals, started, type Progress, type Mode } from './progress.ts'
import { worlds, worldOf, size, recordsIn, flagCount } from './catalog.ts'
import type { StudentStore } from './storage.ts'

export function atlas(store: StudentStore, mode: Mode) {
  const records = store.data.recordsByMode[mode]
  const last = store.data.lastMissionByMode[mode]
  const firstTrip = !Object.values(records).some(started)
  const current = firstTrip ? 0 : worldOf(last ?? '01')
  const all = totals(records)
  const lights: string[] = []
  const islands = worlds
    .map((w, i) => {
      const { bridges } = totals(recordsIn(records, i))
      const done = bridges === size
      if (done) lights.push(`<i class="beacon light-${i}"></i>`)
      const marker = i === current ? `<img class="explorer" alt="" src="${otter}">` : ''
      return btn(
        'world-' + (i + 1),
        `${marker}${firstTrip && i === 0 ? '<span class="start-here">여기서 시작!</span>' : ''}${done ? animal(i) : ''}<span class="isle-title"><b>${i + 1}</b>${w.name}</span><span class="isle-stats">${w.topic} <strong>${done ? '✓ ' : ''}${bridges}/${size}</strong></span>`,
        `isle island-${i} ${done ? 'reached' : ''} ${i === current ? 'here' : ''}`,
        '',
        i === current ? 'aria-current="location"' : '',
      )
    })
    .join('')
  return `<section class="atlas">
 <picture><source media="(max-aspect-ratio: 9/10)" srcset="${portrait}"><img src="${panorama}" alt="" fetchpriority="high"></picture>
 <div class="lights" aria-hidden="true">${lights.join('')}</div>
 <header class="nav">${btn('home', icon('left') + '<span>처음으로</span>', 'teal nav-start', '처음으로')}<h1>세계 지도</h1><div class="nav-end">${soundBtn(store.data.settings.sound)}${btn('journal', icon('book') + '모험 수첩', 'honey')}</div></header>
 <nav aria-label="여행할 월드">${islands}</nav>
 <footer><div class="voyage">${icon(mode)} ${modeNames[mode]}<i></i>${icon('bridge')} ${all.bridges}/${size * worlds.length} <i></i>${icon('flag')} ${all.flags}/${flagCount}</div>${last ? btn('resume-' + mode + '-' + last, '이어하기 · ' + last + icon('right'), 'honey') : ''}</footer></section>`
}
export function album(records: Record<string, Progress>, selected: number, buddy: number | null) {
  const tabs = worlds
    .map((w, i) => {
      const { bridges } = totals(recordsIn(records, i))
      return btn(
        'album-' + i,
        `<img alt="" src="${landscapes[i]}">${bridges === size ? animal(i) : ''}<span>${w.name}</span>`,
        'postcard ' + (bridges === size ? 'souvenir' : ''),
        '',
        `aria-pressed="${i === selected}"`,
      )
    })
    .join('')
  const { bridges, flags } = totals(recordsIn(records, selected)),
    w = worlds[selected]
  return `<div class="postcards" aria-label="월드별 모험 앨범" role="group">${tabs}</div><p class="album-title">${w.name}　다리 ${bridges}/${size} · 깃발 ${flags}/${w.flags}</p>
 <div class="album-note">${bridges === size ? invite(selected, buddy) : w.animal + ' 만나기까지 다리 ' + (size - bridges) + '개'}</div>`
}
