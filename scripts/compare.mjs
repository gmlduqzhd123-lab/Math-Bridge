import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch()
try{
 const page=await browser.newPage({viewport:{width:1600,height:950}})
 await page.goto(new URL('../evidence/index.html',import.meta.url).href)
 const missing=await page.evaluate(()=>Array.from(document.images).filter(img=>!img.naturalWidth).map(img=>img.src))
 assert.deepEqual(missing,[])
 await page.locator('#pair').screenshot({path:'evidence/comparison.png'})
 console.log('PASS 갤러리 이미지',await page.locator('img').count())
}finally{await browser.close()}
