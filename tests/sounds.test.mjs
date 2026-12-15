import assert from 'node:assert/strict'
import test from 'node:test'
import { clickCue, cueNames, rate, samples, wave } from '../src/sounds.ts'

test('효과음 10종은 짧고 서로 다르며 양쪽 끝에서 무음으로 이어진다', () => {
  const seen = new Set()
  for (const name of cueNames) {
    const pcm = samples(name)
    assert(pcm.length / rate < 0.7)
    assert(Math.abs(pcm[0]) < 1e-5 && Math.abs(pcm.at(-1)) < 1e-5)
    const peak = Math.max(...pcm.map(Math.abs))
    assert(peak > 0.03 && peak < 0.15)
    const bytes = Buffer.from(wave(name))
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
    assert.equal(bytes.readUInt32LE(24), rate)
    assert.equal(bytes.readUInt32LE(40), pcm.length * 2)
    assert.equal(bytes.length, 44 + pcm.length * 2)
    for (let i = 0; i < pcm.length; i++)
      assert.equal(bytes.readInt16LE(44 + 2 * i), Math.round(pcm[i] * 32767) || 0)
    seen.add(bytes.toString('base64'))
  }
  assert.equal(seen.size, 10)
})

test('조작 결과에 따라 효과음을 정하는 버튼은 기본 클릭음을 겹치지 않는다', () => {
  for (const action of ['slot-0', 'tile-12', 'check', 'undo', 'return', 'pet', 'bonus-1', 'audio', 'sound'])
    assert.equal(clickCue(action), undefined)
  assert.equal(clickCue('settings'), 'tap')
  assert.equal(clickCue('hint-next'), 'hint')
  assert.equal(clickCue('world-3'), 'travel')
  assert.equal(clickCue('close'), 'back')
})
