import {preview} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4188,strictPort:true}})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const p=await context.newPage()
 p.setDefaultTimeout(20000)
 p.on('pageerror',console.error)
 const failed=[]
 p.on('requestfailed',r=>failed.push(r.url()))
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 await p.goto('http://127.0.0.1:4188/')
 await p.waitForSelector('#btn-start:enabled')
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
 const sizes=await p.evaluate(async()=>{
   const manifest=await (await fetch(document.querySelector('link[rel=manifest]').href)).json()
   return Promise.all(manifest.icons.map(async icon=>{
     const img=new Image()
     img.src=icon.src
     await img.decode()
     return img.width
   }))
 })
 assert.deepEqual(sizes,[192,512,512])
 await context.setOffline(true)
 await p.reload()
 await p.waitForSelector('#btn-start:enabled')
 await p.tap('#btn-start')
 await p.tap('#mode-runner')
 await p.waitForSelector('.char-card')
 assert.equal(await p.locator('.char-card').count(),5)
 await p.tap('#btn-character-back')
 await p.tap('#mode-back')
 await p.tap('#btn-settings')
 await p.tap('#mute-checkbox')
 await p.tap('#btn-close-settings')
 await p.tap('#btn-start')
 await p.tap('#mode-runner')
 const heart=await p.locator('[data-id=anisa] .collect-icon').evaluate(img=>img.naturalWidth>0&&img.src)
 assert.ok(heart)
 await p.tap('[data-id=anisa]')
 await p.waitForFunction(()=>document.querySelector('#hud-oranges').textContent==='5')
 await p.tap('#btn-pause')
 await p.waitForSelector('#pause-panel')
 assert.equal(await p.locator('#pause-panel .collect-icon').getAttribute('src'),heart)
 assert.equal(await p.innerText('#pause-count'),'5')
 assert.deepEqual(failed,[])
 console.log('Manifest, icons, offline game and five pickups passed')
}finally{
 await browser.close()
 server.httpServer.close()
}

