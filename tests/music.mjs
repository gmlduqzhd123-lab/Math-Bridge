import assert from 'node:assert/strict'
import { setup } from './support.mjs'

// Observe the real audio graph or media player. Keep the native audio backend running.
async function probe(page) {
  await page.addInitScript(() => {
    const state = (window.mixTest = { sources: [], volumes: [], effects: 0 })
    const A = window.AudioContext
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes('otter-walk')) state.media = this
      if (this.dataset.cue) {
        state.effects++
        state.lastEffect = this
      }
      return play.call(this)
    }
    if (!A) return
    const make = A.prototype.createBufferSource
    A.prototype.createBufferSource = function () {
      const source = make.call(this)
      const connect = source.connect
      source.connect = function (node) {
        if (source.buffer?.duration < 1) {
          state.effects++
          state.lastEffect = source
          state.fxGain = node
          return connect.call(this, node)
        }
        state.level = node
        state.samples = this.context.createAnalyser()
        state.samples.fftSize = 4096
        node.connect(state.samples)
        state.sources.push(this)
        state.ctx = this.context
        return connect.call(this, node)
      }
      return source
    }
    state.rms = () => {
      if (!state.samples) return 0
      const b = new Float32Array(state.samples.fftSize)
      state.samples.getFloatTimeDomainData(b)
      return Math.sqrt(b.reduce((s, v) => s + v * v, 0) / b.length)
    }
  })
}

export async function music(browser, url, engine = 'chromium') {
  const g = await setup(browser, url, true, true, probe)
  const { load, page, click, size, el, state, place, layout } = g
  const requests = []
  page.on('request', (r) => {
    if (r.url().endsWith('.mp3')) requests.push(r.url())
  })
  const running = () =>
    page.waitForFunction(
      () => {
        const s = window.mixTest
        return s.media
          ? !s.media.paused && s.media.currentTime > 0.08
          : s.ctx?.state === 'running' && s.rms() > 0.0002
      },
      undefined,
      { timeout: 12000 },
    )
  const paused = () => page.waitForFunction(() => mixTest.media?.paused || mixTest.ctx?.state === 'suspended')
  const volume = async (target) =>
    page.waitForFunction((v) => {
      const s = window.mixTest
      return Math.abs((s.media ? s.media.volume : s.level.gain.value) - v) < 0.005
    }, target)
  await load()
  await size(320, 640)
  await click('settings')
  const count = () => page.evaluate(() => mixTest.effects)
  assert.equal(await count(), 0)
  await layout('음량 설정 320')
  const slider = page.locator('#music-volume')
  assert.equal(await slider.inputValue(), '45')
  assert.equal(requests.length, 0)
  assert.equal(await page.evaluate(() => !!mixTest.ctx || !!mixTest.media), false)
  await click('audio')
  await running()
  assert.equal(await count(), 1)
  await volume(0.33 * 0.45)
  const backend = await page.evaluate(() => (mixTest.media ? 'HTMLAudio' : 'WebAudio'))
  const duration = await page.evaluate(() => mixTest.media?.duration ?? mixTest.sources[0].buffer.duration)
  assert(Math.abs(duration - 80) < 0.1)
  assert(await page.evaluate(() => mixTest.media?.loop ?? mixTest.sources[0].loop))
  if (backend === 'WebAudio') {
    assert.equal(await page.evaluate(() => mixTest.sources.length), 1)
    assert(
      await page.evaluate(
        () => Math.abs(mixTest.sources[0].loopEnd - mixTest.sources[0].loopStart - 80) < 0.01,
      ),
    )
  } else {
    await page.evaluate(() => {
      mixTest.media.currentTime = mixTest.media.duration - 0.65
    })
    await page.waitForFunction(
      () => mixTest.media.currentTime < 3 && mixTest.media.currentTime > 0.11 && !mixTest.media.paused,
    )
  }
  await slider.press('ArrowRight')
  await volume(0.33 * 0.5)
  assert.equal((await state()).settings.musicVolume, 50)
  await click('close')
  assert.equal(await count(), 2)
  await click('solo')
  assert.equal(await count(), 3)
  await click('sound')
  await paused()
  assert.equal(await count(), 3)
  await click('sound')
  await running()
  await click('world-1')
  await click('open-01')
  await volume(0.24 * 0.5)
  if (backend === 'WebAudio') assert.equal(await page.evaluate(() => mixTest.sources.length), 1)
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await paused()
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
  await running()
  await size(390, 844)
  await click('menu')
  const fx = page.locator('#effects-volume')
  assert.equal(await fx.inputValue(), '80')
  await fx.press('Home')
  assert.equal((await state()).settings.effectsVolume, 0)
  const silent = await count()
  await click('close')
  await click('menu')
  assert.equal(await count(), silent)
  await running()
  await fx.press('End')
  assert.equal((await state()).settings.effectsVolume, 100)
  await fx.press('ArrowLeft')
  await click('close')
  assert.equal(
    await page.evaluate(() =>
      mixTest.media ? mixTest.lastEffect.volume : Math.round(mixTest.fxGain.gain.value * 100) / 100,
    ),
    0.95,
  )
  const beforeHint = await count()
  await click('hint')
  assert.equal(await count(), beforeHint + 1)
  await click('close')
  await click('menu')
  assert.equal(await count(), beforeHint + 3)
  await slider.press('Home')
  assert.equal((await state()).settings.musicVolume, 0)
  assert.equal((await state()).settings.sound, true)
  if (backend === 'HTMLAudio') await paused()
  await click('close')
  const effects = await page.evaluate(() => mixTest.effects)
  await place(4, 4)
  await click('check')
  assert.equal(await page.evaluate(() => mixTest.effects), effects + 2) // one-tap final placement and one success chord
  if (backend === 'HTMLAudio') await page.waitForFunction(() => mixTest.lastEffect.currentTime > 0)
  else assert((await page.evaluate(() => mixTest.lastEffect.buffer.duration)) > 0.55)
  await click('sound')
  assert.equal((await state()).settings.sound, false)
  await click('next')
  await click('menu')
  assert.equal(await count(), effects + 2)
  await slider.press('End')
  await running()
  await volume(0.24)
  assert.equal((await state()).settings.musicVolume, 100)
  await click('close')
  await page.reload()
  await page.waitForSelector('.board')
  assert.equal((await state()).settings.effectsVolume, 95)
  assert.equal((await state()).settings.musicVolume, 100)
  assert.equal(await page.evaluate(() => !!mixTest.ctx || !!mixTest.media), false)
  await click('pet')
  await running()
  if (backend === 'HTMLAudio') {
    const stream = await page.evaluate(() => mixTest.media.currentSrc)
    assert(stream.startsWith(url) && stream.endsWith('.mp3'))
  } else assert(requests.length > 0)
  assert(requests.every((x) => x.startsWith(url)))
  await click('sound')
  await paused()
  assert.equal(await el('sound').getAttribute('aria-pressed'), 'false')
  await g.close()
  console.log(
    'PASS',
    engine,
    backend,
    'BGM',
    duration.toFixed(3) + 's',
    '기본 음소거·반복·풀이 음량·배경 정지·효과음 분리·음량 복원',
  )
}
