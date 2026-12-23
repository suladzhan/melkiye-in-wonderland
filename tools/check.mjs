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
await snap('select')
await p.setViewportSize({width:390,height:844})
await snap('mobile-select')
await click('btn-character-back')
await snap('mobile')
await click('btn-start')
for (const id of ['muhammad','aklima','anisa','osman','arslan_abdulla']){
 if(id==='aklima')await p.setViewportSize({width:1000,height:620})
 await p.locator('[data-id="'+id+'"]').click({timeout:15000})
 await p.waitForFunction(()=>Number(document.querySelector('#hud-distance').textContent)>8)
 await snap(id)
 console.log(await p.evaluate(()=>document.body.innerText.slice(0,150)))
 console.log(id,await p.locator('#bg-music').evaluate(el=>[el.currentSrc,el.readyState]))
 await p.keyboard.press('Escape')
 await p.waitForSelector('#pause-panel',{timeout:15000})
 await click('btn-settings')
 await p.keyboard.press('Escape')
 await click('btn-resume')
 await p.keyboard.press('ArrowUp')
 await p.waitForTimeout(200)
 await p.keyboard.press('Escape')
 await click('btn-pause-restart')
 if(id==='aklima'){
   await p.waitForSelector('#gameover-screen',{timeout:30000})
   await snap('result')
   await click('btn-restart')
 }
 await click('btn-pause')
 await p.waitForTimeout(330);await snap('pause')
 await click('btn-pause-menu')
 await click('btn-start')
}
assert.equal(errors.length,0)
}finally{await b.close()}

