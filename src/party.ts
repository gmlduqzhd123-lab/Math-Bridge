import type { Bonus } from './journey.ts'
import { animal, livelyAnimal, icon } from './art.ts'
import otter from '../sudari-spec/art/otter.png'
import { btn } from './controls.ts'
import { worlds } from './catalog.ts'

export const stories = [
  ['길을 잃은 아기 토끼를 집에 데려다줘!', '우리 집을 찾았어!'],
  ['아기 오리가 가족을 찾을 수 있게 도와줘!', '가족이 기다리는 연못이야!'],
  ['다람쥐와 잃어버린 도토리를 찾아 줘!', '여기 내 도토리가 있었네!'],
  ['눈 속에 갇힌 흰여우에게 길을 내 줘!', '눈밭에서 빠져나왔어!'],
  ['깜깜한 동굴 속 아기 부엉이에게 빛을 밝혀 줘!', '이제 별빛이 보여!'],
]
const chapters = [
  [
    '풀숲에서 작은 토끼 발자국을 찾았어!',
    '저기, 토끼 가족의 귀가 보여!',
    '강 건너에서 토끼 가족이 손을 흔들어!',
  ],
  ['연잎에 노란 깃털이 붙어 있어!', '저 멀리서 꽥꽥 소리가 들려!', '엄마 오리가 갈대 사이로 마중 나왔어!'],
  ['다람쥐가 남긴 껍질을 발견했어!', '흔들다리 너머에 도토리 나무가 보여!', '바위 틈에서 도토리가 반짝여!'],
  ['눈밭에 꼬리 자국이 남았어!', '눈더미 너머로 하얀 귀가 움직여!', '흰여우가 앞발로 눈을 밀고 있어!'],
  ['깃털 옆에 작은 별빛을 찾았어!', '동굴 안에서 부엉 소리가 들려!', '수정이 빛나며 출구를 비추고 있어!'],
]
export function chapter(index: number, count: number) {
  const step = Math.min(4, Math.floor(count / 3))
  return step === 0 ? stories[index][0] : step === 4 ? stories[index][1] : chapters[index][step - 1]
}
export function storyScene(index: number, count: number) {
  const trail =
    count < 3
      ? ''
      : count < 6
        ? icon('paw') + icon('paw')
        : count < 9
          ? animal(index)
          : animal(index) + animal(index)
  return `<span aria-hidden="true" class="story-art chapter-${Math.floor(count / 3)}">${animal(index)}${trail}</span><span>${chapter(index, count)}</span>`
}
export function friends(
  index: number,
  buddy: number | null,
  saved: boolean,
  reunion: boolean,
  touch: boolean,
) {
  const pal = (i: number, cls: string, inside: string) =>
    touch
      ? btn('pal-' + i, inside, cls + ' touch-friend', worlds[i].animal + '와 인사하기')
      : `<div class="${cls}" aria-hidden="true">${inside}</div>`
  const guest = buddy === null ? '' : pal(buddy, 'buddy friend-' + buddy, livelyAnimal(buddy) + '<i>!</i>')
  const waiting =
    buddy === index
      ? ''
      : pal(
          index,
          'companion ' + (reunion ? 'rescued' : 'waiting-pal'),
          livelyAnimal(index) + (saved ? '' : '<b>♥</b>'),
        )
  return guest + waiting
}

export function invite(index: number, buddy: number | null) {
  const active = index === buddy
  return btn(
    'buddy-' + index,
    animal(index) + (worlds[index].animal + (active ? ' · 쉬게 하기' : '와 함께 가기')),
    'pick-pal ' + (active ? 'teal' : 'honey'),
    '',
    `aria-pressed="${active}"`,
  )
}
const reactions = ['안녕!', '살랑살랑!', '폴짝!', '고마워!', '히히!', '첨벙!']
let next = 0
export function greet(pet: HTMLElement, reduced: boolean) {
  const n = next++ % reactions.length
  const tag = document.createElement('span')
  tag.className = 'pet-reaction'
  tag.textContent = n === 3 ? '♥' : reactions[n]
  pet.querySelector('.pet-reaction')?.remove()
  pet.dataset.pose = String(n)
  pet.append(tag)
  if (!reduced) {
    const target = pet.querySelector<SVGElement>(
      ['.joint-arm', '.joint-tail', '.puppet', '.look', '.look', '.joint-near'][n],
    )
    const pose = [
      'rotate(-32deg)',
      'rotate(17deg)',
      'translateY(-16%)',
      'rotate(-8deg)',
      'rotate(6deg)',
      'translateY(9%) rotate(18deg)',
    ][n]
    target?.animate([{ transform: 'none' }, { transform: pose }, { transform: 'none' }], {
      duration: n === 2 ? 560 : 390,
      iterations: n === 1 || n === 0 ? 3 : 1,
      easing: 'ease-in-out',
    })
  }
  setTimeout(() => {
    if (tag.isConnected) {
      delete pet.dataset.pose
      tag.remove()
    }
  }, 1300)
  return reactions[n]
}

const palm = `<svg viewBox="0 0 54 64" aria-hidden="true"><path d="M9 58Q8 48 5 40L2 23Q1 17 7 18L12 29L7 12Q7 6 13 8L20 25L17 6Q18 0 24 3L29 24L29 8Q31 3 36 6L39 33L45 26Q51 23 52 29L43 47Q38 52 38 58Z" stroke="#763b19" stroke-width="3" fill="currentColor"/><path d="M13 35Q26 29 35 38" stroke="#763b19" stroke-width="2" fill="none"/></svg>`
export const highFive = `<div class="high-five"><i>${palm}${palm}</i><span>하이파이브! 두 친구가 힘을 합쳤어요.</span></div>`

export function bonusCard(b: Bonus) {
  return `<section class="bonus-card ${b.done ? 'bonus-win' : ''}" aria-label="보너스 다리">
 <div class="gold-path" aria-hidden="true"><img src="${otter}" alt=""></div>
 ${
   b.done
     ? `<h2>황금 다리도 건넜어요!</h2><p>${b.proof}</p>`
     : `<h2>${icon('bridge')} 보너스 · ${b.title}</h2><p>${b.prompt}</p>
 <div class="bonus-choices">${b.choices.map((choice, i) => btn('bonus-' + i, choice, i === b.wrong ? 'cream missed' : 'honey')).join('')}</div>
 <div class="bonus-tail">${b.wrong !== undefined ? '한 번 더 골라 봐!' : ''}${btn('bonus-skip', '건너뛰기', 'plain')}</div>`
 }
 ${btn('repair-start', '수달 선생님 · 실수 고치기', 'teal')}
 </section>`
}
