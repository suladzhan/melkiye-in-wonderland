import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('checks/formula',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader',...process.platform==='win32'?['--use-angle=d3d11']:[]]})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(45000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  // Freeze requestAnimationFrame only in this dev module. Drive the real HUD, input and fixed steps.
  await page.route('**/formula/app.js*',async route=>{
    const res=await route.fetch()
    const body=(await res.text()).replace('function frame(dt,still){',
      'function frame(dt,still,manual=false){if(!manual)return;')
      .replace('return {open,pause,frame}',`
      window.testGP={
        get race(){return race},
        draw(t){frame(t,false,true)},
        finish(){
          frame(0,false,true)
          while(race.player.s<race.track.length*LAPS-1&&race.time<400)step(race,{gas:true})
          frame(.15,false,true)
        },
        info(){return {geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,
          draws:renderer.info.render.calls,triangles:renderer.info.render.triangles}}
      }
      return {open,pause,frame}`)
    await route.fulfill({response:res,body})
  })
  const tap=selector=>page.tap(selector)
  const shot=name=>page.screenshot({path:'checks/formula/'+name+'.jpg',quality:90})
  const draw=t=>page.evaluate(t=>window.testGP.draw(t),t)
  const read=()=>page.evaluate(()=>{
    const {time,player,level,track}=window.testGP.race
    return {time,speed:player.speed,offset:player.offset,level,track:track.config.id}
  })
  await page.goto('http://127.0.0.1:5173/')
  await tap('#btn-start')
  await tap('#mode-formula')
  await page.waitForSelector('#gp-drivers button')
  assert.equal(await page.locator('#gp-drivers button').count(),7)
  assert.equal(await page.locator('#gp-tracks button').count(),10)
  assert.equal(await page.locator('#gp-levels button').count(),4)
  await tap('#gp-drivers button:last-child')
  assert.equal(await page.innerText('#gp-name'),'Фатима · 2011')
  await tap('#gp-levels button:first-child')
  await shot('phone-setup')
  await tap('#gp-start')
  await page.waitForSelector('#gp-pause')
  await draw(0)
  await shot('phone-start')
  await page.setViewportSize({width:844,height:390})
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function point(action,id){
    const rect=await page.locator('[data-drive='+action+']').boundingBox()
    return {id,x:rect.x+rect.width/2,y:rect.y+rect.height/2}
  }
  const gas=await point('gas',1),right=await point('right',2)
  await touch('touchStart',[gas])
  await page.evaluate(()=>{window.testGP.race.countdown=0})
  for(let i=0;i<7;i++)await draw(.25)
  const run=await read()
  assert.equal(run.level,0)
  assert.ok(run.speed>18)
  await touch('touchStart',[gas,right])
  await draw(.25)
  assert.ok((await read()).offset>run.offset)
  await shot('phone-race')
  await touch('touchCancel',[])
  await draw(.25)
  assert.equal(await page.locator('#gp-pedals .held').count(),0)
  await tap('#gp-camera')
  await draw(.1)
  await shot('phone-camera')
  await tap('#gp-pause')
  const paused=await read()
  await draw(.25)
  assert.deepEqual(await read(),paused)
  await tap('#gp-mute')
  await tap('#gp-resume')
  await draw(0)
  await page.keyboard.down('KeyS')
  await draw(.25)
  await page.keyboard.up('KeyS')
  assert.ok((await read()).speed<paused.speed)
  await page.keyboard.press('Escape')
  await tap('#gp-restart')
  assert.equal((await read()).time,0)
  await page.evaluate(()=>window.testGP.finish())
  assert.match(await page.innerText('#gp-dialog p'),/Новый рекорд/)
  assert.equal(await page.innerText('#gp-lap'),'Круг 3 / 3')
  assert.ok((await page.innerText('#gp-dialog p')).includes(await page.innerText('#gp-clock')))
  await shot('phone-finish')
  await tap('#gp-change')
  assert.match(await page.innerText('#gp-record'),/\d:\d\d\.\d\d\d/)
  const stats=[]
  for(let i=1;i<=10;i++){
    await tap('#gp-tracks button:nth-child('+i+')')
    await tap('#gp-levels button:nth-child('+(1+i%4)+')')
    await tap('#gp-drivers button:nth-child('+(1+i%7)+')')
    await tap('#gp-start')
    await page.waitForSelector('#gp-pause')
    await draw(0)
    const selected=await read()
    assert.equal(selected.level,i%4)
    assert.equal(selected.track,i-1)
    await page.evaluate(()=>{
      const {race,draw}=window.testGP
      race.player.s=race.track.length*.32
      draw(.1)
    })
    stats.push(await page.evaluate(()=>window.testGP.info()))
    await shot('course-'+i)
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await tap(i===10?'#gp-leave':'#gp-change')
  }
  await tap('#mode-runner')
  await page.waitForSelector('#character-screen:not(.hidden)')
  assert.deepEqual(errors,[])
  console.log('Formula 1: touch, camera, cancellation, pause, brake, restart, finish, records and all circuits passed',stats)
}finally{await browser.close()}
