import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { cueNames, wave } from './src/sounds.ts'

export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0 },
  plugins: [
    {
      // Some media-only browsers require an HTTP URL even for tiny PCM sounds.
      name: 'effect-files',
      configureServer(server) {
        server.middlewares.use('/sounds', (req, res, next) => {
          const cue = cueNames.find((name) => req.url === '/' + name + '.wav')
          if (!cue) return next()
          res.setHeader('Content-Type', 'audio/wav')
          res.end(new Uint8Array(wave(cue)))
        })
      },
      generateBundle() {
        for (const name of cueNames)
          this.emitFile({
            type: 'asset',
            fileName: `sounds/${name}.wav`,
            source: new Uint8Array(wave(name)),
          })
      },
    },
    {
      name: 'font-licenses',
      generateBundle() {
        for (const family of ['jua', 'nunito']) {
          this.emitFile({
            type: 'asset',
            fileName: `licenses/${family}.txt`,
            source: readFileSync(`node_modules/@fontsource/${family}/LICENSE`),
          })
        }
      },
    },
  ],
})
