import { plus, lively } from './plus.mjs'
import { playful } from './playful.mjs'
import { mapBack } from './map-back.mjs'
import { student } from './student.mjs'
import { music } from './music.mjs'
import { journey } from './journey.mjs'
import { tour, extension, headers } from './worlds.mjs'
import { interaction, teaching } from './upgrade.mjs'
import { devices, keyboard, recovery, fallback, interrupted } from './edge.mjs'
import { chromium, webkit } from 'playwright'
import { serve } from '../scripts/preview.mjs'
import { mainPath, campaign } from './game.mjs'
import { errors } from './support.mjs'
const { server, url } = await serve(0, process.env.TEST_BASE || '/sudari-' + Date.now() + '/')
console.log('검증 주소', url)
const browser = await chromium.launch()
console.log('Chromium', browser.version())
try {
  for (const task of [
    music,
    devices,
    student,
    mapBack,
    playful,
    plus,
    lively,
    keyboard,
    recovery,
    fallback,
    interrupted,
    interaction,
    teaching,
    mainPath,
    campaign,
    extension,
    journey,
    tour,
    headers,
  ].filter((task) => process.argv.length < 3 || process.argv.includes(task.name))) {
    try {
      await task(browser, url)
    } catch (e) {
      console.error(task.name, e)
      process.exitCode = 1
    }
  }
  if (process.argv.length < 3 || process.argv.includes('webkit')) {
    const wb = await webkit.launch()
    console.log('WebKit', wb.version())
    try {
      await music(wb, url, 'webkit')
      await devices(wb, url, 'webkit')
      await student(wb, url, 'webkit')
      await mapBack(wb, url, 'webkit')
      await playful(wb, url, 'webkit')
      await plus(wb, url, 'webkit')
      await extension(wb, url, 'webkit')
      await journey(wb, url, 'webkit')
    } finally {
      await wb.close()
    }
  }
} finally {
  if (errors.length) {
    console.error(errors)
    process.exitCode = 1
  } else if (!process.exitCode) console.log('PASS 브라우저 오류·외부 자산 요청 및 화면·접근성 검사 위반 0건')
  await browser.close()
  server.close()
}
