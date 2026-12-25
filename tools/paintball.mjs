import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

mkdirSync('checks/paintball',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader',...process.platform==='win32'?['--use-angle=d3d11']:[]]})
// Only the dev module is patched. No test hook ships in the build.
const HOOK='window.testPaint={get m(){return m},get view(){return view},input,renderer};return {frame,pause:'
async function open(size,touch){
  const context=await browser.newContext({viewport:size,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1}),page=await context.newPage()
  page.setDefaultTimeout(30000)
  page.errors=[]
  page.on('pageerror',e=>page.errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')page.errors.push(e.text())})
  await page.addInitScript(()=>localStorage.getItem('mukashik_muted')||localStorage.setItem('mukashik_muted','1'))
  await page.route('**/paintball/app.js*',async route=>{
    const res=await route.fetch(),body=await res.text()
    assert(body.includes('return {frame,pause:'))
    await route.fulfill({response:res,body:body.replace('return {frame,pause:',HOOK)})
  })
  page.enter=async()=>{
    await page.goto('http://127.0.0.1:5173/')
    await page.click('#btn-start:enabled')
    await page.click('#mode-paintball')
    await page.waitForSelector('#pb-levels:not(.hidden)')
  }
  page.start=async(map,level=1,kid=1)=>{
    if(await page.isVisible('#pb-levels')){
      await page.click(`#pb-levels-list button:nth-child(${level})`)
      await page.click(`#pb-kids button:nth-child(${kid})`)
      await page.click('#pb-next')
    }
    await page.click(`#pb-maps-list button:nth-child(${map+1})`)
    await page.waitForSelector('#pb-play:not(.hidden)')
  }
  page.play=()=>page.waitForFunction(()=>window.testPaint.m.phase==='play')
  page.hero=()=>page.evaluate(()=>{const {m,input}=window.testPaint,p=m.players[0];return {x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:p.pitch,low:p.low,duck:p.duck,ground:p.grounded,out:p.out,shots:p.stats.shots,ammo:p.ammo,look:input.state.yaw}})
  page.snap=name=>page.screenshot({path:'checks/paintball/'+name+'.jpg',quality:88})
  // Marks a whole team, one honest ball after another.
  page.mark=ids=>page.evaluate(ids=>{const {m}=window.testPaint;for(const i of ids){const q=m.players[i],by=m.players[i<4?5:1];q.shield=1;q.guard=0;m.balls.push({x:q.x,y:q.y+.7,z:q.z-.2,vx:0,vy:0,vz:44,by:by.i,team:by.team,t:0})}},ids)
  return {page,context}
}
async function phone(){
  const {page,context}=await open({width:844,height:390},true)
  await page.enter()
  const text=await page.textContent('#pb-kids').catch(()=>'')
  assert(!text.includes('Амина'))
  await page.start(0,2,4)
  assert.equal(await page.locator('#pb-kids button').count(),7)
  assert.equal(await page.locator('.pb-team i').count(),8)
  await page.play()
  const cdp=await context.newCDPSession(page),touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))})
  const middle=async sel=>{const b=await page.locator(sel).boundingBox();return [b.x+b.width/2,b.y+b.height/2]}
  // Three big buttons, large enough for a small thumb and free of each other.
  const boxes=await Promise.all(['fire','jump','duck'].map(a=>page.locator(`#pb-actions [data-act=${a}]`).boundingBox()))
  assert.equal(await page.locator('#pb-actions button').count(),3)
  for(const b of boxes)assert(b.width>=64&&b.x>0&&b.x+b.width<=844&&b.y+b.height<=390)
  const gap=(a,b)=>Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)-(a.width+b.width)/2
  assert(gap(boxes[0],boxes[1])>-9&&gap(boxes[0],boxes[2])>-9&&gap(boxes[1],boxes[2])>0,'Buttons overlap')
  // One thumb runs, the other one looks around and paints at the same time.
  const before=await page.hero(),[sx,sy]=await middle('#pb-stick'),[fx,fy]=await middle('#pb-actions .fire')
  await touch('touchStart',[[sx,sy,1]]);await touch('touchMove',[[sx,sy-45,1]])
  await touch('touchStart',[[sx,sy-45,1],[fx,fy,2]])
  await page.waitForTimeout(700)
  // A busy computer needs longer for the same three shots.
  await page.waitForFunction(()=>window.testPaint.m.players[0].stats.shots>=3)
  await touch('touchMove',[[sx,sy-45,1],[fx-70,fy,2]])
  await page.waitForTimeout(250)
  const run=await page.hero()
  await page.snap('phone')
  await touch('touchEnd',[])
  assert(Math.hypot(run.x-before.x,run.z-before.z)>1.5,'The stick moves the child')
  assert(run.shots>=3&&run.ammo<40,'The button paints')
  assert(Math.abs(run.look-before.look)>.25,'Dragging on the button turns the view')
  await page.waitForTimeout(200)
  const rest=await page.hero()
  await page.waitForTimeout(300)
  assert.equal((await page.hero()).shots,rest.shots,'The button is released')
  // Look with a free finger, jump and crouch.
  await touch('touchStart',[[560,150,3]]);await touch('touchMove',[[480,170,3]]);await touch('touchEnd',[])
  await page.waitForTimeout(80)
  assert((await page.hero()).look>rest.look+.3,'Dragging left turns left')
  await page.tap('#pb-actions .jump')
  await page.waitForFunction(()=>window.testPaint.m.players[0].y>.4)
  await page.waitForFunction(()=>window.testPaint.m.players[0].grounded)
  await page.tap('#pb-actions .duck')
  await page.waitForFunction(()=>window.testPaint.m.players[0].low>.95)
  await page.snap('crouch')
  await page.tap('#pb-actions .jump') // Standing up comes first.
  await page.waitForFunction(()=>window.testPaint.m.players[0].low<.05)
  // First and third person, also from the pause.
  await page.tap('#pb-camera');await page.waitForTimeout(350)
  assert(await page.evaluate(()=>window.testPaint.view.first&&!window.testPaint.view.kids[0].f.root.visible))
  await page.snap('first-person')
  await page.tap('#pb-pause')
  const frozen=await page.evaluate(()=>window.testPaint.m.ticks)
  await page.waitForTimeout(250)
  assert.equal(await page.evaluate(()=>window.testPaint.m.ticks),frozen)
  await page.snap('pause')
  await page.tap('#pb-look');await page.tap('#pb-resume')
  assert(await page.evaluate(()=>!window.testPaint.view.first&&JSON.parse(localStorage.getItem('melkiye.v1')).values.paintball_view==='third'))
  // Turning the phone hides the match and stops the clock.
  await page.setViewportSize({width:390,height:844});await page.waitForSelector('#pb-rotate:not(.hidden)')
  await page.snap('rotate')
  await page.setViewportSize({width:844,height:390});await page.waitForSelector('#pb-rotate',{state:'hidden'})
  // Marked: watch a team mate, then return in the next round.
  await page.mark([0]);await page.waitForFunction(()=>window.testPaint.m.players[0].out>0)
  await page.waitForSelector('#pb-watch:not(.hidden)');await page.snap('watching')
  assert(!await page.isVisible('#pb-actions'))
  await page.tap('#pb-fast')
  await page.mark([4,5,6,7]);await page.waitForFunction(()=>window.testPaint.m.phase==='round')
  assert.deepEqual(await page.evaluate(()=>window.testPaint.m.score),[1,0])
  await page.waitForTimeout(400);await page.snap('round-won')
  await page.waitForFunction(()=>window.testPaint.m.round===2&&!window.testPaint.m.players[0].out)
  // The rest of the match goes faster: lost, drawn, won, won.
  for(const plan of ['lost','drawn','won','won']){
    await page.play()
    if(plan==='drawn')await page.evaluate(()=>{window.testPaint.m.ticks=149.8*60})
    else await page.mark(plan==='won'?[4,5,6,7]:[0,1,2,3])
    await page.waitForFunction(()=>window.testPaint.m.phase==='round')
    if(plan==='drawn'){await page.waitForTimeout(300);await page.snap('draw')}
    await page.evaluate(()=>{window.testPaint.m.wait=10})
    await page.waitForFunction(()=>window.testPaint.m.phase!=='round')
  }
  await page.waitForSelector('#pb-result:not(.hidden)');await page.waitForTimeout(200);await page.snap('result')
  assert.equal(await page.textContent('#pb-result h2'),'Победа!')
  assert.equal(await page.textContent('#pb-final strong'),'3 : 1')
  assert.equal(await page.locator('#pb-path i').count(),5)
  assert.equal(await page.locator('#pb-tables tr').count(),10)
  assert(await page.evaluate(()=>{const n=document.querySelector('#pb-result');return n.scrollHeight<=n.clientHeight+1}),'The table fits')
  await page.tap('#pb-other');await page.waitForSelector('#pb-maps em')
  await page.snap('fields')
  await page.tap('#pb-maps .fb-back');await page.tap('#pb-squad .fb-back');await page.tap('#pb-levels .fb-back')
  await page.waitForSelector('#mode-screen:not(.hidden)')
  assert.deepEqual(page.errors,[])
  await context.close()
  console.log('Paintball passed: phone')
}
async function desktop(){
  const {page,context}=await open({width:1280,height:720},false)
  await page.enter()
  await page.start(1,3,7);await page.play()
  const a=await page.hero()
  await page.keyboard.down('w');await page.keyboard.down('ArrowLeft');await page.keyboard.down('f');await page.waitForTimeout(600)
  await page.keyboard.up('ArrowLeft');await page.keyboard.up('w');await page.keyboard.up('f')
  const b=await page.hero()
  assert(Math.hypot(a.x-b.x,a.z-b.z)>1&&b.look>a.look+.5&&b.shots>=2,'Keyboard')
  await page.keyboard.press('c');await page.waitForFunction(()=>window.testPaint.m.players[0].low>.9)
  await page.keyboard.press('c');await page.waitForFunction(()=>window.testPaint.m.players[0].low<.1)
  await page.keyboard.press('Space');await page.waitForFunction(()=>window.testPaint.m.players[0].y>.4)
  await page.keyboard.press('v');await page.waitForTimeout(300)
  assert(await page.evaluate(()=>window.testPaint.view.first))
  // The mouse paints and turns, with or without the pointer lock.
  const shots=(await page.hero()).shots,look=(await page.hero()).look
  await page.mouse.move(640,360);await page.mouse.down();await page.waitForTimeout(150);await page.mouse.move(720,360,{steps:5});await page.waitForTimeout(350);await page.mouse.up()
  const c=await page.hero()
  assert(c.shots>shots&&c.look<look,'Mouse')
  await page.snap('desktop')
  await page.keyboard.press('p');await page.waitForSelector('#pb-dialog:not(.hidden)')
  assert(await page.evaluate(()=>!document.pointerLockElement))
  await page.click('#pb-leave');await page.waitForSelector('#mode-screen:not(.hidden)')
  assert.deepEqual(page.errors,[])
  await context.close()
  console.log('Paintball passed: desktop')
}
async function fields(){
  const {page,context}=await open({width:1000,height:560},false)
  await page.enter()
  const seen=[]
  let memory
  // Every field opens, stays within budget and gives its memory back.
  for(const map of [0,1,2,3,4,0,3]){
    await page.start(map,2,1+map);await page.play();await page.waitForTimeout(400)
    const r=await page.evaluate(()=>{const {renderer:r,m}=window.testPaint;return {calls:r.info.render.calls,triangles:r.info.render.triangles,name:m.map,g:r.info.memory.geometries,t:r.info.memory.textures}})
    seen.push(r)
    assert(r.calls<200&&r.triangles<400000,JSON.stringify(r))
    await page.snap('field-'+map)
    await page.click('#pb-pause');await page.click('#pb-change');await page.waitForSelector('#pb-maps:not(.hidden)')
    const left=await page.evaluate(()=>{const i=window.testPaint.renderer.info.memory;return [i.geometries,i.textures]})
    // Models of a set stay cached, so only the second visit has to be free.
    if(seen.length===5)memory=left
    if(seen.length>5)assert(left[0]<=memory[0]+6&&left[1]<=memory[1],`Memory grows: ${memory} to ${left}`)
  }
  assert.deepEqual(page.errors,[])
  await context.close()
  console.log('Paintball passed: five fields',seen.map(r=>`${r.calls} calls ${Math.round(r.triangles/1000)}k`).join(', '),'objects',String(memory))
}
try{await Promise.all([phone(),desktop(),fields()])}finally{await browser.close()}
