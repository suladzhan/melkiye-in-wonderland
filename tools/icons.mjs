import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'
// Draws the icons of the site from the logo. First: python tools/logo.py, then: node tools/icons.mjs
const browser=await chromium.launch()
for(const [name,size,file] of [['icon',512,'icon-512'],['icon',192,'icon-192'],['icon',180,'icon-180'],['icon-maskable',512,'icon-maskable-512'],['icon-tab',32,'icon-32']]){
  const page=await browser.newPage({viewport:{width:size,height:size}})
  await page.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${await readFile(`assets/${name}.svg`,'utf8')}`)
  await page.screenshot({path:`public/${file}.png`})
  await page.close()
}
await browser.close()
