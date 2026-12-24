import {chromium,firefox,webkit} from 'playwright'
import {preview} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('checks',{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:4189,strictPort:true}})
try{
for(const engine of [chromium,firefox,webkit]){
 const b=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}:engine===firefox?{firefoxUserPrefs:{'webgl.force-enabled':true}}:{})
 try{
  const p=await b.newPage({viewport:{width:740,height:550}})
  p.setDefaultTimeout(60000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
  await p.goto('http://127.0.0.1:4189/')
  const webgl=await p.evaluate(()=>Boolean(document.createElement('canvas').getContext('webgl2')))
  console.log(engine.name(),'WebGL2',webgl)
  await p.waitForSelector('#btn-start:enabled')
  assert.equal((await p.innerText('#btn-start')).trim(),'Играть')
  await p.click('#btn-start')
  await p.click('#mode-football')
  await p.click('#fb-levels button:nth-child(2)')
  assert.equal(await p.locator('#squad button').count(),6)
  await p.click('#squad button:nth-child(5)')
  await p.click('#turn-player')
  await p.click('#kickoff')
  await p.keyboard.press('KeyJ')
  await p.waitForFunction(()=>document.querySelector('#fb-score time').textContent!=='00:00')
  assert.equal(await p.innerText('#fb-tag'),'Мухаммад')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#fb-dialog')
  await p.click('#fb-leave')
  await p.click('#mode-runner')
  await p.click('.hero-choice:nth-child(3) .view-model')
  await p.waitForSelector('#viewer[open]')
  assert.equal((await p.innerText('#viewer .launch')).trim(),'Играть')
  assert.equal(await p.getByRole('button',{name:'Повернуть вправо'}).count(),1)
  await p.locator('#viewer input').evaluate(r=>{r.value=2;r.dispatchEvent(new Event('input'))})
  await p.screenshot({path:'checks/'+engine.name()+'-portrait.jpg',quality:90})
  await p.click('#viewer .right')
  await p.click('#viewer .launch')
  await p.waitForFunction(()=>Number(document.querySelector('#hud-distance').textContent)>3)
  await p.keyboard.press('Escape')
  await p.waitForSelector('#pause-panel')
  await p.click('#btn-resume')
  await p.waitForSelector('#gameover-screen')
  assert.equal((await p.innerText('#result')).trim(),'Игра окончена')
  await p.click('#btn-restart')
  await p.waitForSelector('#hud')
  assert.equal(errors.length,0)
  console.log(engine.name(),'passed')
 }catch(e){console.error(engine.name(),e.message);process.exitCode=1}
 finally{await b.close()}
}
}finally{server.httpServer.close()}
