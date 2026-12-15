import type { Axis } from './rules.ts'

export function narration(axis: Axis, rule: string) {
  const vertical = axis === 'vertical'
  const start = vertical ? '위' : '왼쪽',
    end = vertical ? '아래' : '오른쪽'
  const n = Number(rule.slice(1))
  const op: Record<string, string> = { A: '더하면', M: '곱하면', X: '빼면', Q: '나누면' }
  let text = ''
  switch (rule[0]) {
    case 'S':
      text = `세 수를 더한 값은 ${n}.`
      break
    case 'D':
      text = `${start}부터 ${n}씩 커져요.`
      break
    case 'R':
      text = `${start}부터 ${n}씩 작아져요.`
      break
    case 'G':
      text = `${start}부터 두 배씩 커져요.`
      break
    case 'F':
      text = `세 수 모두 ${n}의 약수예요.`
      break
    case 'B':
      text = `세 수 모두 ${n}의 배수예요.`
      break
    default: {
      const particle = ({ A: '에', X: '에서', M: '에', Q: '를' } as Record<string, string>)[rule]
      text = `${start} 수${particle} 가운데 수${rule === 'Q' ? '로' : '를'} ${op[rule]}, ${end} 수가 돼요.`
    }
  }
  return (vertical ? '세로. ' : '가로. ') + text
}
