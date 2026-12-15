import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'

export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0 },
  plugins: [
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
