import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

mkdirSync('checks/boxing',{recursive:true})
// A real GPU on Windows, a software renderer elsewhere.
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader',...process.platform==='win32'?['--use-angle=d3d11']:[]]})
// Only the dev module is patched. No test hook ships in the build.
const HOOK=`window.testBoxing={
  get m(){return m},get ring(){return ring},renderer,
  // Every step runs the full game frame. Only the last one is drawn.
  blind(work){const real=renderer.render;renderer.render=()=>{};try{work()}finally{renderer.render=real}frame(0,false,true)},
  run(s=0){this.blind(()=>{for(let i=Math.round(s*60);i>0;i--)frame(1/60,false,true)})},
  until(phase,limit=3600){this.blind(()=>{while(m.phase!==phase&&limit--)frame(1/60,false,true)});return m.phase},
  reduced(){for(let i=0;i<30;i++)frame(1/60,true,true)},
  calm(on=true){this.quiet=on}
};
return {frame,pause:`
async function open(options,label){
  const page=await (await browser.newContext(options)).newPage()
  page.setDefaultTimeout(30000)
  page.errors=[]
  page.on('pageerror',e=>page.errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')page.errors.push(e.text())})
  await page.addInitScript(()=>localStorage.setItem('mukashik_muted','1'))
  await page.route('**/boxing/app.js*',async route=>{
    const res=await route.fetch()
    const body=(await res.text())
      .replace('function frame(dt,still){','function frame(dt,still,manual=false){if(ring&&!manual)return;if(ring&&window.testBoxing.quiet)Object.assign(m.ai,{gap:99,act:null,hold:0,plan:[]});')
      .replace('return {frame,pause:',HOOK)
    await route.fulfill({response:res,body})
  })
  page.run=s=>page.evaluate(s=>window.testBoxing.run(s),s)
  page.until=phase=>page.evaluate(p=>window.testBoxing.until(p),phase)
  page.get=f=>page.evaluate(f)
  page.snap=name=>page.screenshot({path:'checks/boxing/'+label+'-'+name+'.jpg',type:'jpeg',quality:88})
  await page.goto('http://127.0.0.1:5173/')
  await page.click('#btn-start:enabled')
  return page
}
const hidden=(page,id)=>page.$eval(id,n=>n.classList.contains('hidden'))
const boxes=(page,selector)=>page.$$eval(selector,list=>list.map(n=>{const r=n.getBoundingClientRect();return {id:n.id||n.dataset.act,x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height}}))
const inside=(list,size)=>list.forEach(b=>assert.ok(b.x>=-1&&b.y>=-1&&b.r<=size.width+1&&b.b<=size.height+1,JSON.stringify([b,size])))
const apart=list=>list.forEach((a,i)=>list.slice(i+1).forEach(b=>assert.ok(a.r<=b.x+1||b.r<=a.x+1||a.b<=b.y+1||b.b<=a.y+1,JSON.stringify([a,b]))))

async function phone(){
  const page=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true},'phone')
  for(const size of [{width:320,height:568},{width:390,height:844},{width:568,height:320},{width:844,height:390}]){
    await page.setViewportSize(size)
    const cards=await boxes(page,'.mode-choices button')
    assert.equal(cards.length,3);inside(cards,size);apart(cards)
  }
  await page.setViewportSize({width:390,height:844})
  await page.tap('#mode-boxing')
  await page.waitForSelector('#bx-rotate:not(.hidden)')
  await page.setViewportSize({width:844,height:390})
  await page.waitForSelector('#bx-rotate',{state:'hidden'})
  assert.equal(await page.locator('#bx-levels-list button').count(),4)
  await page.tap('#bx-levels-list button:nth-child(4)')
  assert.deepEqual(await page.locator('#bx-squad span').allTextContents(),['Мухаммад','Осман','Арслан','Абдулла'])
  await page.tap('#bx-squad button:nth-child(3)')
  await page.tap('#bx-turn')
  await page.tap('#bx-next')
  assert.deepEqual(await page.locator('#bx-foes span').allTextContents(),['Мухаммед Али','Майк Тайсон','Бадр Хари','Буакав Банчамек'])
  await page.tap('#bx-foes button:nth-child(2)')
  await page.waitForTimeout(300)
  await page.snap('rivals')
  await page.tap('#bx-start')
  await page.run(.1)
  // The opponent is introduced first.
  assert.equal(await page.innerText('#bx-intro strong'),'Майк Тайсон')
  await page.until('present')
  await page.evaluate(()=>{const t=window.testBoxing;while(t.m.who===1)t.run(.1)})
  assert.equal(await page.innerText('#bx-intro strong'),'Арслан')
  await page.tap('#bx-skip');await page.run()
  await page.tap('#bx-skip');await page.run()
  assert.equal(await page.get(()=>window.testBoxing.m.phase),'bell')
  await page.evaluate(()=>window.testBoxing.calm())
  await page.until('fight');await page.run(.05)
  assert.equal(await page.get(()=>window.testBoxing.renderer.shadowMap.enabled),true)

  for(const size of [{width:568,height:320},{width:667,height:375},{width:932,height:430},{width:844,height:390}]){
    await page.setViewportSize(size);await page.run()
    const list=await boxes(page,'#bx-actions button,#bx-stick,.bx-side,.bx-time,#bx-pause')
    assert.equal(list.length,8);inside(list,size);apart(list)
    list.filter(b=>b.id).forEach(b=>assert.ok(b.w>=44&&b.h>=44,JSON.stringify(b)))
  }
  // Two thumbs at once: walk forward and punch, then walk and guard.
  const client=await page.context().newCDPSession(page)
  const touch=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  const at=async(id,n)=>{const b=(await boxes(page,id))[0];return {x:b.x+b.w/2,y:b.y+b.h/2,id:n}}
  const stick=await at('#bx-stick',1),hand=await at('[data-act=hand]',2),block=await at('[data-act=block]',3)
  const gap=()=>page.get(()=>{const [a,b]=window.testBoxing.m.fighters;return Math.hypot(a.x-b.x,a.z-b.z)})
  const before=await gap()
  await touch('touchStart',[stick])
  // The rival stands up and to the right on the screen, so the thumb points there.
  const toward={...stick,x:stick.x+34,y:stick.y-34}
  await touch('touchMove',[toward])
  await page.run(.4)
  assert.ok(await gap()<before-.1)
  await touch('touchStart',[toward,hand]);await page.run(.05)
  assert.equal(await page.get(()=>window.testBoxing.m.fighters[0].move?.id),'jab')
  await touch('touchEnd',[toward]);await page.run(.5)
  await touch('touchStart',[toward,block]);await page.run(.15)
  assert.equal(await page.get(()=>window.testBoxing.m.fighters[0].guarding),true)
  await page.snap('guard')
  await touch('touchEnd',[]);await page.run(.15)
  assert.equal(await page.get(()=>window.testBoxing.m.fighters[0].guarding),false)
  assert.equal(await page.locator('#bx-actions button').count(),3)
  // One button gives a whole series.
  await page.run(1.5)
  const series=[]
  for(const id of ['hand','hand','hand','hand','leg','leg']){
    await page.evaluate(()=>{const {m}=window.testBoxing,[a,b]=m.fighters;a.stamina=100;b.hp=100;a.x=-.48;b.x=.48;a.z=b.z=0})
    await page.tap(`[data-act=${id}]`);await page.run(.05)
    series.push(await page.get(()=>window.testBoxing.m.fighters[0].move?.id))
    await page.run(.8)
  }
  assert.deepEqual(series,['jab','cross','hook','upper','low','high'])
  // Wherever they fight, both heads are in the picture, apart, and clear of the controls.
  const views=await page.evaluate(()=>{
    const {m,ring}=window.testBoxing,out=[],[a,b]=m.fighters
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/4,corner=i<8?0:1.5,cx=Math.cos(i*2.4)*corner,cz=Math.sin(i*2.4)*corner
      for(let k=0;k<3;k++){
        Object.assign(a,{x:cx-Math.cos(angle)*.6,z:cz-Math.sin(angle)*.6});Object.assign(b,{x:cx+Math.cos(angle)*.6,z:cz+Math.sin(angle)*.6})
        window.testBoxing.run(.5)
      }
      out.push([a,b].map(f=>{const p=ring.camera.position.clone().set(f.x,1.55,f.z).project(ring.camera);return [(p.x+1)/2,(1-p.y)/2,p.z]}))
    }
    return out
  })
  for(const [h,r] of views){
    for(const [x,y,z] of [h,r])assert.ok(z<1&&x>.12&&x<.88&&y>.12&&y<.62,JSON.stringify([h,r]))
    assert.ok(r[0]-h[0]>.05,JSON.stringify([h,r]))
  }
  assert.ok(await page.get(()=>window.testBoxing.m.fighters[1].hp<window.testBoxing.m.fighters[1].maxHp))

  // Turning the phone, hiding the tab and the pause button all stop the clock.
  const ticks=()=>page.get(()=>window.testBoxing.m.ticks)
  let was=await ticks()
  await page.setViewportSize({width:390,height:844})
  await page.waitForSelector('#bx-rotate:not(.hidden)');await page.run(.3)
  assert.equal(await ticks(),was)
  await page.setViewportSize({width:844,height:390})
  await page.waitForSelector('#bx-rotate',{state:'hidden'})
  await page.tap('#bx-pause');await page.run(.3)
  assert.equal(await ticks(),was)
  await page.snap('pause')
  await page.tap('#bx-sound')
  assert.equal(await page.innerText('#bx-sound'),'Выключить звук')
  await page.tap('#bx-sound');await page.tap('#bx-resume');await page.run(.3)
  assert.ok(await ticks()>was)
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))})
  assert.equal(await hidden(page,'#bx-dialog'),false)
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})
  await page.tap('#bx-resume');await page.run()

  // The hero goes down and gets up by tapping.
  await page.evaluate(()=>{const {m}=window.testBoxing,[a,b]=m.fighters;a.x=-.5;b.x=.5;a.z=b.z=0;a.hp=.1;a.safe=0;b.stamina=100;b.next='cross';b.nextT=.4})
  assert.equal(await page.until('down'),'down')
  await page.run(3)
  await page.snap('count')
  // The winner walks with both gloves above his head. Names are part of the clothes.
  const winner=await page.evaluate(()=>{
    const {actors}=window.testBoxing.ring,{places}=actors[1].figure
    return ['HandL','HandR'].map(k=>places[k].y-places.Neck.y)
  })
  assert.ok(winner.every(y=>y>.1),winner.join())
  const prints=await page.evaluate(()=>{
    const out=[]
    for(const f of window.testBoxing.ring.figures)f.root.traverse(o=>{
      if(!o.name.endsWith('Print'))return
      const cloth=o.parent.children.filter(c=>c.isSkinnedMesh&&c!==o&&c.geometry.attributes.position===o.geometry.attributes.position)
      out.push([o.isSkinnedMesh,cloth.length,cloth[0]?.skeleton===o.skeleton,o.geometry.index.count>0])
    })
    return out
  })
  assert.deepEqual(prints,Array(3).fill([true,1,true,true])) // Two belts and one back.
  const rise=await at('#bx-rise',4) // It never stops pulsing, so tap the spot itself.
  for(let i=0;i<22&&await page.get(()=>window.testBoxing.m.phase)==='down';i++){await page.touchscreen.tap(rise.x,rise.y);await page.run(.1)}
  assert.equal(await page.get(()=>window.testBoxing.m.phase),'up')
  await page.until('fight')
  // Round break, then a technical knock-out.
  await page.evaluate(()=>{window.testBoxing.m.ticks=60*120-6})
  await page.until('rest');await page.run(1)
  inside(await boxes(page,'#bx-rest,#bx-continue'),{width:844,height:390})
  await page.snap('rest')
  await page.tap('#bx-continue');await page.run()
  assert.equal(await page.get(()=>window.testBoxing.m.round),2)
  await page.until('fight')
  await page.evaluate(()=>{const {m}=window.testBoxing,[a,b]=m.fighters;a.x=-.5;b.x=.5;a.z=b.z=0;b.hp=.1;b.safe=0;b.downs=2;b.stun=1.5;a.stamina=100;a.next='high';a.nextT=.5})
  assert.equal(await page.until('result'),'result');await page.run(1)
  assert.equal(await page.innerText('#bx-result h2'),'Победа!')
  assert.match(await page.innerText('#bx-result p'),/^Технический нокаут · раунд 2/)
  inside(await boxes(page,'#bx-result,#bx-rematch,#bx-other,#bx-exit'),{width:844,height:390})
  await page.snap('result')
  await page.tap('#bx-rematch');await page.run(.1)
  assert.equal(await page.get(()=>window.testBoxing.m.phase),'walk')
  await page.tap('#bx-pause');await page.tap('#bx-change')
  assert.equal(await page.locator('#bx-foes em').count(),1) // The beaten champion has a star.
  await page.tap('#bx-rivals .fb-back');await page.tap('#bx-locker .fb-back');await page.tap('#bx-levels .fb-back')
  assert.equal(await page.isVisible('#mode-screen'),true)
  assert.equal(await page.get(()=>window.testBoxing.renderer.shadowMap.enabled),false)
  assert.deepEqual(page.errors,[])
  await page.context().close()
  return 'phone'
}

async function desktop(){
  const page=await open({viewport:{width:1280,height:720}},'desktop')
  await page.click('#mode-boxing')
  await page.click('#bx-levels-list button:nth-child(1)')
  await page.click('#bx-next')
  await page.click('#bx-start')
  await page.run(.1)
  await page.keyboard.press('Enter');await page.keyboard.press('Enter');await page.run()
  await page.evaluate(()=>window.testBoxing.calm())
  await page.until('fight')
  const hero=f=>page.get(f)
  for(const [key,id] of [['KeyJ','jab'],['KeyJ','cross'],['KeyK','low'],['KeyK','high']]){
    await page.evaluate(()=>{window.testBoxing.m.fighters[0].stamina=100})
    await page.keyboard.press(key);await page.run(.05)
    assert.equal(await hero(()=>window.testBoxing.m.fighters[0].move?.id),id)
    await page.run(1)
  }
  await page.run(1)
  await page.mouse.click(500,360);await page.run(.05)
  assert.equal(await hero(()=>window.testBoxing.m.fighters[0].move?.id),'jab');await page.run(.8)
  await page.mouse.click(500,360,{button:'right'});await page.run(.05)
  assert.equal(await hero(()=>window.testBoxing.m.fighters[0].move?.id),'low');await page.run(.9)
  await page.keyboard.down('Space');await page.run(.15)
  assert.equal(await hero(()=>window.testBoxing.m.fighters[0].guarding),true)
  await page.keyboard.up('Space');await page.run(.1)
  const place=()=>hero(()=>{const [a,b]=window.testBoxing.m.fighters;return Math.hypot(a.x-b.x,a.z-b.z)})
  const from=await place()
  await page.keyboard.down('KeyS');await page.run(.6);await page.keyboard.up('KeyS')
  assert.ok(await place()>from+.2)
  await page.evaluate(()=>window.testBoxing.reduced())
  await page.keyboard.press('KeyP');await page.run()
  assert.equal(await hidden(page,'#bx-dialog'),false)
  await page.keyboard.press('KeyP')
  // Leaving and re-entering must not leak GPU memory.
  const memory=()=>hero(()=>{const {geometries,textures}=window.testBoxing.renderer.info.memory;return [geometries,textures]})
  const seen=[]
  for(let i=0;i<3;i++){
    await page.keyboard.press('Escape');await page.click('#bx-change')
    await page.waitForTimeout(150)
    seen.push(await memory())
    await page.click('#bx-start');await page.run(.2)
  }
  assert.deepEqual(seen[2],seen[1],JSON.stringify(seen))
  const {calls,triangles}=await hero(()=>window.testBoxing.renderer.info.render)
  assert.ok(calls<260&&triangles<420000,calls+' calls, '+triangles+' triangles')
  // The other modes still work after boxing.
  await page.keyboard.press('Escape');await page.click('#bx-leave')
  await page.click('#mode-football');await page.click('#football .fb-back:visible')
  await page.click('#mode-runner');await page.waitForSelector('.char-card')
  assert.deepEqual(page.errors,[])
  await page.context().close()
  return `desktop (${calls} draw calls, ${triangles} triangles, GPU objects ${seen[2]})`
}

try{
  const done=await Promise.allSettled([phone(),desktop()])
  for(const d of done){
    if(d.status==='fulfilled')console.log('Kickboxing passed:',d.value)
    else{console.error(d.reason);process.exitCode=1}
  }
}finally{await browser.close()}
