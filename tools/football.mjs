import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {HALF,BREAK,HZ} from '../football/match.js'

mkdirSync('checks/football',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(45000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.addInitScript(()=>localStorage.setItem('mukashik_muted','1'))
  // Intercept only the dev module. No match controls or test API ship in the build.
  await page.route('**/football/app.js*',async route=>{
    const res=await route.fetch()
    const body=(await res.text()).replace('function frame(dt,still){',
      'function frame(dt,still,manual=false){if(pitch&&!manual)return;')
      .replace('return {frame,pause:',`
      window.testFootball={
        get match(){return m},
        draw(seconds=0){frame(seconds,false,true)},
        read(){return {x:m.players[0].x,z:m.players[0].z,ticks:m.ticks,phase:m.phase,
          passes:m.passes,shots:m.shots,half:m.half,score:m.score,choice:m.choice,level:m.level}}
      }
      return {frame,pause:`)
    await route.fulfill({response:res,body})
  })
  const tap=selector=>page.tap(selector)
  const draw=seconds=>page.evaluate(t=>window.testFootball.draw(t),seconds)
  const state=()=>page.evaluate(()=>window.testFootball.read())
  const snap=name=>page.screenshot({path:'checks/football/'+name+'.png'})
  await page.goto('http://127.0.0.1:5173/')
  await tap('#btn-start')
  await tap('#mode-football')
  await page.waitForSelector('#fb-rotate:not(.hidden)')
  await page.setViewportSize({width:844,height:390})
  await tap('#fb-levels button:nth-child(3)')
  assert.deepEqual(await page.locator('#squad small').allTextContents(),['2016','2018','2017','2020','2021','2023','2011'])
  await tap('#squad button:nth-child(4)')
  await tap('#turn-player')
  await page.waitForTimeout(500)
  await snap('locker')
  await tap('#kickoff')
  await draw()
  const initial=await state()
  assert.equal(initial.choice,3)
  assert.equal(initial.level,2)
  const personal=page.locator('#fb-tag'),carrier=page.locator('#fb-carrier')
  assert.equal(await personal.innerText(),'Аклима')
  assert.equal(await carrier.isVisible(),false)
  const client=await page.context().newCDPSession(page)
  const stick=await page.locator('#fb-stick').boundingBox()
  const button=await page.locator('#fb-pass').boundingBox()
  const thumb={x:stick.x+.7*stick.width,y:stick.y+.28*stick.height,id:1}
  const pass={x:button.x+button.width*.5,y:button.y+button.height*.5,id:2}
  const touch=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  await touch('touchStart',[thumb])
  await draw(.18)
  const moving=await state()
  assert.ok(moving.x>initial.x&&moving.z<initial.z)
  await touch('touchStart',[thumb,pass])
  await draw(.075)
  await touch('touchEnd',[])
  assert.equal((await state()).passes,1)
  await snap('touch-pass')
  assert.equal(await carrier.isVisible(),false) // Ball in flight.
  const received=await page.evaluate(()=>{
    const {match,draw}=window.testFootball
    for(let i=0;i<25&&!match.ball.owner;i++)draw(.05)
    return {name:match.ball.owner?.name,team:match.ball.owner?.team}
  })
  assert.equal(received.team,0)
  assert.equal(await carrier.isVisible(),true)
  assert.equal(await carrier.innerText(),received.name)
  assert.equal(await personal.innerText(),'Аклима')
  assert.equal(await carrier.evaluate(el=>el.classList.contains('rival')),false)
  await snap('received')
  const rival=await page.evaluate(()=>{
    const {match,draw}=window.testFootball
    const p=match.players[6]
    Object.assign(match.ball,{owner:null,x:p.x,z:p.z,y:.25,vx:0,vz:0,vy:0})
    draw(.02)
    return p.name
  })
  assert.equal(await carrier.innerText(),rival)
  assert.equal(await carrier.evaluate(el=>el.classList.contains('rival')),true)
  const a=await personal.boundingBox(),b=await carrier.boundingBox()
  assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y)
  await snap('rival')
  await page.setViewportSize({width:390,height:844})
  await page.waitForSelector('#fb-rotate:not(.hidden)')
  const tick=(await state()).ticks
  await draw(.8)
  assert.equal((await state()).ticks,tick)
  await page.setViewportSize({width:844,height:390})
  await page.waitForSelector('#fb-rotate.hidden',{state:'attached'})
  await tap('#fb-pause')
  await draw(.5)
  assert.equal((await state()).ticks,tick)
  await tap('#fb-restart')
  await draw()
  await page.keyboard.press('KeyK')
  await draw(.06)
  assert.equal((await state()).shots,1)
  await page.evaluate(n=>{window.testFootball.match.ticks=n-1},HALF)
  await draw(.02)
  assert.equal((await state()).phase,'break')
  assert.equal(await carrier.isVisible(),false)
  assert.equal(await personal.isVisible(),false)
  await page.evaluate(n=>{window.testFootball.match.wait=n},BREAK-7*HZ)
  await draw(.2)
  await snap('interval')
  await page.evaluate(()=>{window.testFootball.match.wait=1})
  await draw(.05)
  assert.equal((await state()).half,2)
  await page.evaluate(n=>{window.testFootball.match.ticks=n-1},HALF)
  await draw(.1)
  assert.equal(await page.innerText('#fb-dialog h2'),'Ничья')
  await tap('#fb-restart')
  await page.evaluate(()=>{
    const m=window.testFootball.match
    m.score[0]=4
    Object.assign(m.ball,{owner:null,x:20.2,z:0,vx:20,vz:0,y:.3})
  })
  await page.keyboard.down('ArrowRight')
  await draw()
  await draw(.04)
  await page.keyboard.up('ArrowRight')
  assert.equal(await page.innerText('#fb-dialog h2'),'Победа!')
  assert.deepEqual((await state()).score,[5,0])
  await snap('victory')
  await tap('#fb-change')
  await tap('#squad button:last-child')
  await page.waitForTimeout(350)
  await snap('fatima')
  await tap('#turn-player')
  await page.waitForTimeout(600)
  await snap('fatima-back')
  await tap('#kickoff')
  await draw()
  assert.equal((await state()).choice,6)
  assert.equal(await personal.innerText(),'Фатима')
  await page.mouse.move(640,148)
  await page.mouse.down()
  await draw(.18)
  await page.mouse.up()
  assert.ok((await state()).z<0)
  await page.keyboard.press('Escape')
  await tap('#fb-leave')
  await tap('#mode-runner')
  await page.waitForSelector('#character-screen:not(.hidden)')
  assert.deepEqual(errors,[])
  console.log('Football UI: touch + pass, teammate and rival names, mouse, shot, rotation, pause, interval, draw, fifth goal, rematch and runner passed')
}finally{await browser.close()}
