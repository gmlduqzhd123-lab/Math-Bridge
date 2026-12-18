import type { StudentStore } from './storage.ts'
import { editing, type Progress } from './progress.ts'
import { icon } from './art.ts'
import { btn } from './controls.ts'
import { difficulties, difficultyHelp } from './journey.ts'
import { aids } from './learning.ts'
import { offlinePanel } from './offline.ts'
export function audioLabel(on: boolean) {
  return icon(on ? 'sound' : 'mute') + (on ? '소리 켜짐' : '소리 꺼짐')
}

export function settingsView(store: StudentStore, screen: string, p: Progress | undefined, teacher: boolean) {
  const d = store.data.settings
  return `<div class="audio-panel">
  ${btn('audio', audioLabel(d.sound), 'cream', '', `aria-pressed="${d.sound}"`)}
  <label for="music-volume">배경 음악 <strong id="music-value">${d.musicVolume ? d.musicVolume + '%' : '끔'}</strong></label>
  <input id="music-volume" aria-label="배경 음악 크기" type="range" min="0" max="100" step="5" value="${d.musicVolume}">
  <label for="effects-volume">효과음 <strong id="effects-value">${d.effectsVolume ? d.effectsVolume + '%' : '끔'}</strong></label>
  <input id="effects-volume" aria-label="효과음 크기" type="range" min="0" max="100" step="5" value="${d.effectsVolume}">
  </div>${teacher ? '' : `<fieldset class="assist-config difficulty"><legend>난이도</legend><div class="actions">${difficulties.map((name, i) => btn('difficulty-' + i, name, d.difficulty === i ? 'teal' : 'cream', '', `aria-pressed="${d.difficulty === i}"`)).join('')}</div><p>${difficultyHelp[d.difficulty]}</p></fieldset>`}<fieldset class="assist-config"><legend>규칙 설명</legend>
  <div class="actions">${['쉬운 말', '수학 용어'].map((word, i) => btn('words-' + i, word, d.simpleWords === (i === 0) ? 'teal' : 'cream', '', `aria-pressed="${d.simpleWords === (i === 0)}"`)).join('')}</div>
  <p>${d.simpleWords ? '1씩 커져요' : '1씩 증가'} · 규칙을 누르면 예시와 뜻을 볼 수 있어요.</p></fieldset>
  <fieldset class="assist-config"><legend>학습 도움</legend><div class="actions">${aids.map((label, i) => btn('aid-' + i, label, i === d.aid ? 'teal' : 'cream', '', `aria-pressed="${i === d.aid}"`)).join('')}</div>
    <p>${['확인을 누를 때 두 규칙을 검사해요.', '놓은 숫자로 두 식을 만들어요.', '현재 합과 차이, 계산값도 표시해요.'][d.aid]}</p>
    ${!teacher ? btn('by-line', '한 줄씩 풀기 ' + (d.difficulty === 0 || d.byLine ? '켬' : '끔'), d.byLine || d.difficulty === 0 ? 'teal' : 'cream', '', d.difficulty === 0 ? 'disabled aria-pressed="true"' : `aria-pressed="${d.byLine}"`) + '<p>가로부터 한 줄씩 비춰요. 쉬움에서는 항상 켜져요.</p>' : ''}
    ${btn('alternate', '번갈아 놓기 ' + (d.alternate ? '켬' : '끔'), d.alternate ? 'teal' : 'cream', '', `aria-pressed="${d.alternate}"`)}
    <p>짝과 도전에서 한 수마다 다음 친구를 알려요.</p></fieldset><div class="actions">
 ${btn('motion', '동작 줄이기 ' + (d.reduced ? '켬' : '끔'), 'cream', '', `aria-pressed="${d.reduced}"`)}
 ${btn('fullscreen', document.fullscreenElement ? '전체 화면 종료' : '전체 화면', 'teal')}
 ${btn('help', '놀이 방법', 'teal')}
 ${screen === 'play' && !teacher ? btn('home', '시작 화면으로', 'teal') : ''}
 ${screen === 'play' && p && editing(p) ? btn('reset', '판 다시 놓기', 'honey') : ''}
 ${screen === 'play' && p?.phase === 'practice' ? btn('original', '저장한 풀이 보기') : ''}
 ${screen === 'home' ? btn('guest-mode', store.temporary ? '체험 마치기' : '공용 기기 체험', 'cream') : ''}</div>${screen === 'home' ? offlinePanel() : ''}`
}
