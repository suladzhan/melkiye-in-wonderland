import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('checks',{recursive:true})
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1000,height:620}})
const errors=[]
p.on('pageerror',e=>{console.log(e);errors.push(e)})
p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
const snap=name=>p.screenshot({path:'checks/'+name+'.jpg',quality:82})
const click=id=>p.locator('#'+id).click({timeout:15000})
try{
await p.goto(process.argv[2]||'http://127.0.0.1:5173/')
await p.waitForSelector('#btn-start:enabled',{timeout:20000})
await p.evaluate(()=>document.fonts.ready)
await snap('home')
await click('btn-start')
await click('mode-runner')
await snap('select')
for(const [width,height] of [[320,568],[568,320],[390,844]]){
 await p.setViewportSize({width,height})
 const back=await p.locator('#btn-character-back').boundingBox()
 assert.ok(back.y+back.height<=height,'Back button clipped at '+width)
}
await snap('mobile-select')
await click('btn-character-back')
await click('mode-back')
await snap('mobile')
await click('btn-start')
await click('mode-runner')
const icons=new Set()
const collectibles={
 muhammad:'Солнечная звезда',aklima:'Конфета',anisa:'Сердечко',
 osman:'Крылатый кристалл',arslan_abdulla:'Молния'
}
for (const [id,name] of Object.entries(collectibles)){
 if(id==='aklima')await p.setViewportSize({width:1000,height:620})
 const card=p.locator('[data-id="'+id+'"]')
 const icon=await card.locator('.collect-icon').evaluate(img=>img.naturalWidth>0&&img.src)
 assert.ok(icon)
 assert.equal(await card.locator('.collect-icon').getAttribute('alt'),name)
 icons.add(icon)
 await card.click({timeout:15000})
 // Capture the opening row before collection, then pause as soon as it is complete.
 await p.waitForFunction(()=>Number(document.querySelector('#hud-distance').textContent)>=4)
 await snap(id)
 await p.waitForFunction(()=>document.querySelector('#hud-oranges').textContent==='5')
 await p.keyboard.press('Escape')
 await p.waitForSelector('#pause-panel',{timeout:15000})
 assert.equal(await p.locator('#hud .collect-icon').getAttribute('src'),icon)
 assert.equal(await p.locator('#hud .collect-icon').getAttribute('alt'),name)
 assert.equal(await p.locator('#pause-panel .collect-icon').getAttribute('src'),icon)
 assert.equal(await p.innerText('#pause-count'),'5')
 console.log(id,name,await p.innerText('#pause-score'),await p.locator('#bg-music').evaluate(el=>el.readyState))
 await click('btn-settings')
 await p.keyboard.press('Escape')
 await click('btn-resume')
 await p.keyboard.press('ArrowUp')
 await p.waitForTimeout(200)
 await p.keyboard.press('Escape')
 await click('btn-pause-restart')
 if(id==='aklima'){
   await p.waitForSelector('#gameover-screen',{timeout:30000})
   assert.equal(await p.locator('#gameover-screen .collect-icon').getAttribute('src'),icon)
   assert.equal(await p.innerText('#final-score'),'5')
   assert.equal(await p.innerText('#best-score-end'),'5')
   await snap('result')
   await click('btn-restart')
 }
 await click('btn-pause')
 await p.waitForTimeout(330);await snap('pause')
 await click('btn-pause-menu')
 await click('btn-start')
 await click('mode-runner')
 assert.equal(await card.locator('strong span').innerText(),id==='aklima'?'5':'0')
}
assert.equal(icons.size,5)
assert.equal(errors.length,0)
}finally{await b.close()}

