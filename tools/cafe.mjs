import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

mkdirSync('checks/cafe',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader',...process.platform==='win32'?['--use-angle=d3d11']:[]]})
// Only the dev module is patched. No test hook ships in the build.
const HOOK='window.testCafe={get g(){return g},get view(){return view},get hint(){return hintAt},step,tap,advice,startDay,drain,renderer};return {frame,pause:'
async function open(size,touch){
  const context=await browser.newContext({viewport:size,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1}),page=await context.newPage()
  page.setDefaultTimeout(30000)
  page.errors=[]
  page.on('pageerror',e=>page.errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')page.errors.push(e.text())})
  await page.addInitScript(()=>localStorage.getItem('mukashik_muted')||localStorage.setItem('mukashik_muted','1'))
  await page.route('**/cafe/app.js*',async route=>{
    const res=await route.fetch(),body=await res.text()
    assert(body.includes('return {frame,pause:'))
    await route.fulfill({response:res,body:body.replace('return {frame,pause:',HOOK)})
  })
  page.enter=async()=>{
    await page.goto('http://127.0.0.1:5173/')
    await page.click('#btn-start:enabled')
    await page.click('#mode-cafe')
    await page.waitForSelector('#cf-kitchens:not(.hidden)')
  }
  page.start=async(kitchen,kid=1)=>{
    await page.click(`#cf-kitchens-list button:nth-child(${kitchen+1})`)
    await page.click(`#cf-kids button:nth-child(${kid})`)
    await page.click('#cf-next')
    await page.waitForSelector('#cf-day:not(.hidden)')
  }
  page.snap=name=>page.screenshot({path:'checks/cafe/'+name+'.jpg',quality:88})
  // A real finger on the picture, where the food is drawn.
  page.touchAt=async what=>{
    const r=await page.evaluate(w=>{const r=window.testCafe.view.rect(w);return {x:r.x,y:r.y}},what)
    if(touch)await page.touchscreen.tap(r.x,r.y);else await page.mouse.click(r.x,r.y)
  }
  // Plays on in fast motion with the advice of the game.
  page.rush=(seconds,pause=.9)=>page.evaluate(([seconds,pause])=>{
    const {g,step,tap,advice,drain}=window.testCafe
    let wait=0
    for(let t=0;t<seconds&&g.phase==='day';t+=1/30){step(g);if((wait-=1/30)<0){wait=pause;const a=advice(g);if(a)tap(g,a)}drain()}
    return g.phase
  },[seconds,pause])
  // Opens a later day at once.
  page.jump=day=>page.evaluate(day=>{const {g,startDay,drain}=window.testCafe;while(g.day<day){g.phase='evening';g.guests.length=0;startDay(g)}g.events.splice(0,g.events.length-1);drain()},day)
  return {page,context}
}
const visible=page=>page.evaluate(()=>{
  const box=n=>{const r=n.getBoundingClientRect();return {x:r.left,y:r.top,r:r.right,b:r.bottom}},shown=n=>!n.classList.contains('hidden')
  const {view,g}=window.testCafe
  return {
    bubbles:[...document.querySelectorAll('.cf-bubble')].filter(shown).map(box),
    hud:['cf-hearts','cf-coins','cf-today','cf-pause'].map(id=>box(document.getElementById(id))),
    heads:g.guests.filter(q=>q.state==='wait').map(q=>view.head(q.spot)),
    targets:view.targets.filter(t=>t.what.kind!=='guest'&&t.what.kind!=='coins').map(t=>({what:t.what,...t.rect,picked:view.pick(t.rect.x,t.rect.y)}))
  }
})
const cross=(a,b,gap=0)=>a.x<b.r-gap&&b.x<a.r-gap&&a.y<b.b-gap&&b.y<a.b-gap
async function layout(page,name){
  const {width,height}=page.viewportSize(),v=await visible(page)
  v.bubbles.forEach((b,i)=>{
    assert(b.x>=0&&b.y>=0&&b.r<=width&&b.b<=height,`${name}: an order leaves the screen ${JSON.stringify(b)}`)
    v.bubbles.forEach((c,j)=>assert(j<=i||!cross(b,c,1),name+': orders overlap'))
    v.hud.forEach((c,j)=>assert(!cross(b,c,1),`${name}: an order covers the panel ${j} ${JSON.stringify([b,c])}`))
  })
  for(const t of v.targets){
    assert(t.w>=44&&t.h>=30,`${name}: ${JSON.stringify(t.what)} is too small, ${Math.round(t.w)}×${Math.round(t.h)}`)
    assert(t.x-t.w/2>=-t.w*.12&&t.x+t.w/2<=width+t.w*.12&&t.y<height-14,`${name}: ${JSON.stringify(t.what)} leaves the screen`)
    assert.deepEqual(t.picked,t.what,`${name}: a tap on ${JSON.stringify(t.what)} hits ${JSON.stringify(t.picked)}`)
  }
  return v
}
async function phone(){
  const {page,context}=await open({width:844,height:390},true)
  await page.enter()
  assert.equal(await page.locator('#cf-kitchens-list button').count(),5)
  assert.equal(await page.locator('#cf-kitchens-list em').count(),0)
  await page.start(4,2)
  assert.equal(await page.locator('#cf-kids button').count(),7)
  assert(!(await page.textContent('#cf-kids')).includes('Амина'))
  assert.equal(await page.locator('#cf-news li').count(),2)
  await page.snap('first-day')
  assert.equal(await page.evaluate(()=>window.testCafe.g.time),0,'The day waits for the card')
  await page.tap('#cf-cook')
  // The first guest and the hand that shows what to do.
  await page.waitForSelector('#cf-hint:not(.hidden)',{state:'attached'});await page.waitForTimeout(250);await page.snap('hint')
  await layout(page,'first day')
  // A small child only follows the hand and feeds the first two guests.
  const until=Date.now()+45000
  while(Date.now()<until){
    const s=await page.evaluate(()=>({hint:window.testCafe.hint,served:window.testCafe.g.served,lost:window.testCafe.g.lost}))
    if(s.served>=2)break
    if(s.hint)await page.touchAt(s.hint)
    await page.waitForTimeout(60)
  }
  assert(await page.evaluate(()=>window.testCafe.g.served>=2&&!window.testCafe.g.lost&&window.testCafe.g.hearts===5),'The hand teaches the game')
  await page.snap('served')
  await page.waitForFunction(()=>window.testCafe.g.coins>0)
  // A closed tray explains itself and changes nothing.
  await page.touchAt({kind:'front',id:'cheese'});await page.waitForSelector('#cf-tip:not(.hidden)')
  assert.match(await page.textContent('#cf-tip'),/Откроется/)
  // Pause stops the clock.
  await page.tap('#cf-pause');await page.waitForTimeout(80)
  const frozen=await page.evaluate(()=>window.testCafe.g.time)
  await page.waitForTimeout(250);await page.snap('pause')
  assert.equal(await page.evaluate(()=>window.testCafe.g.time),frozen)
  await page.tap('#cf-resume')
  await page.setViewportSize({width:390,height:844});await page.waitForSelector('#cf-rotate:not(.hidden)');await page.snap('rotate')
  await page.setViewportSize({width:844,height:390});await page.waitForSelector('#cf-rotate',{state:'hidden'})
  // The evening: a purchase, then the next day with something new.
  assert.equal(await page.rush(240),'evening')
  await page.waitForSelector('#cf-evening:not(.hidden)');await page.snap('evening')
  assert.equal(await page.locator('#cf-offers button').count(),3)
  const before=await page.evaluate(()=>({coins:window.testCafe.g.coins,cost:+document.querySelector('#cf-offers em').textContent}))
  assert(before.coins>=before.cost,'The first evening buys something')
  await page.tap('#cf-offers button:not(:disabled)')
  assert.equal(await page.evaluate(()=>window.testCafe.g.coins),before.coins-before.cost)
  assert.equal(+await page.textContent('#cf-wallet b'),before.coins-before.cost)
  await page.tap('#cf-tomorrow');await page.waitForSelector('#cf-day:not(.hidden)')
  assert.equal(await page.textContent('#cf-day h2'),'День 2')
  await page.tap('#cf-cook')
  // Tapping the guest brings the drink that is ready for them.
  await page.evaluate(()=>{const {g}=window.testCafe;g.guests=g.guests.filter(q=>q.state!=='wait');g.left=1;g.next=0})
  await page.waitForFunction(()=>window.testCafe.g.guests.some(q=>q.state==='wait'))
  const spot=await page.evaluate(()=>{const q=window.testCafe.g.guests.find(q=>q.state==='wait'),k=window.testCafe.g.k;q.items=[{dish:Object.keys(k.dishes).find(d=>k.dishes[d].stock),parts:[],done:false}];return q.spot})
  await page.waitForTimeout(120)
  const served=await page.evaluate(()=>window.testCafe.g.served)
  await page.locator('.cf-bubble').nth(spot).tap()
  assert.equal(await page.evaluate(()=>window.testCafe.g.served),served+1,'A tap on the order serves it')
  // Lost hearts end the run, the record stays on the card of the kitchen.
  const earned=await page.evaluate(()=>{const {g}=window.testCafe;g.hearts=1;g.left=3;g.next=0;return g.earned})
  await page.waitForFunction(()=>window.testCafe.g.guests.some(q=>q.state==='wait'))
  await page.evaluate(()=>{for(const q of window.testCafe.g.guests)if(q.state==='wait')q.patience=.4})
  await page.waitForFunction(()=>window.testCafe.g.phase==='over');await page.waitForTimeout(350);await page.snap('angry')
  await page.waitForSelector('#cf-result:not(.hidden)');await page.waitForTimeout(250);await page.snap('result')
  const total=+await page.textContent('#cf-score b');assert(total>=earned&&total>0)
  assert.equal(await page.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('melkiye.v1')).values.cafe_best).america.coins),total)
  await page.tap('#cf-again');await page.waitForSelector('#cf-day:not(.hidden)')
  assert.deepEqual(await page.evaluate(()=>[window.testCafe.g.day,window.testCafe.g.coins,window.testCafe.g.hearts]),[1,0,5])
  await page.tap('#cf-cook');await page.tap('#cf-pause');await page.tap('#cf-change')
  await page.waitForSelector('#cf-kitchens em');await page.snap('kitchens')
  assert.match(await page.textContent('#cf-kitchens em'),new RegExp('^'+total))
  await page.tap('#cf-kitchens .fb-back');await page.waitForSelector('#mode-screen:not(.hidden)')
  assert.deepEqual(page.errors,[])
  await context.close()
  console.log('Café passed: phone')
}
// Every kitchen on a busy day, on the smallest phone, a tablet or a computer.
async function busy(name,size,touch,list){
  const {page,context}=await open(size,touch),seen=[]
  await page.enter();await page.waitForTimeout(250);await page.snap(name+'-kitchens')
  for(const kitchen of list){
    await page.start(kitchen,1+(kitchen*3+size.width)%7)
    // A later day with something new, then a busy one.
    await page.click('#cf-cook');await page.jump(3);await page.waitForTimeout(300)
    assert.equal(await page.textContent('#cf-day h2'),'День 3');await page.snap(`${name}-${kitchen}-news`)
    await page.click('#cf-cook');await page.jump(9);await page.waitForTimeout(60)
    // Let the counter fill, then look at it.
    let full=0
    for(let i=0;i<60&&full<4;i++){await page.rush(1.2,2.6);full=await page.evaluate(()=>window.testCafe.g.guests.filter(q=>q.state==='wait').length)}
    assert(full>=3,'The counter fills')
    // The widest orders that can happen.
    await page.evaluate(()=>{const {g}=window.testCafe,all=Object.keys(g.k.dishes);for(const q of g.guests)if(q.state==='wait'){q.id+=1000;q.patience=q.max*.8;while(q.items.length<3){const d=all.find(d=>!q.items.some(i=>i.dish===d));q.items.push({dish:d,parts:g.k.dishes[d].sets?.at(-1)||[],done:false})}}})
    await page.waitForTimeout(700)
    await page.evaluate(()=>document.querySelector('#cf-notice').classList.add('hidden'))
    await layout(page,`${name}, ${kitchen}`)
    const r=await page.evaluate(()=>{const i=window.testCafe.renderer.info.render;return {calls:i.calls,triangles:i.triangles}})
    seen.push(r);assert(r.calls<260&&r.triangles<420000,JSON.stringify(r))
    await page.snap(`${name}-${kitchen}`)
    await page.click('#cf-pause');await page.click('#cf-change');await page.waitForSelector('#cf-kitchens:not(.hidden)')
  }
  // The same evening with the same guests, three times: from the second visit on nothing may be left over.
  const left=[]
  for(let visit=0;visit<3;visit++){
    await page.evaluate(()=>{let s=77;Math.random=()=>(s=s*16807%2147483647)/2147483647})
    await page.start(list.at(-1),3);await page.click('#cf-cook');await page.jump(8)
    // A day of twelve guests brings every face to the counter once.
    for(let i=0;i<45&&await page.rush(1.6)==='day';i++)await page.waitForTimeout(45)
    assert(await page.evaluate(()=>window.testCafe.g.id>=12),'All guests were drawn')
    await page.evaluate(()=>document.querySelector('#cf-change').click());await page.waitForSelector('#cf-kitchens:not(.hidden)')
    left.push(await page.evaluate(()=>{const i=window.testCafe.renderer.info.memory;return [i.geometries,i.textures]}))
  }
  const [,old,m]=left
  assert(m[0]<=old[0]+2&&m[1]<=old[1]+1,`Memory grows: ${left.join(' | ')}`)
  assert.deepEqual(page.errors,[])
  await context.close()
  console.log('Café passed:',name,seen.map(r=>`${r.calls} calls ${Math.round(r.triangles/1000)}k`).join(', '),'objects',left.join(' | '))
}
const parts={phone,small:()=>busy('small',{width:667,height:375},true,[0,1,2,3,4]),tablet:()=>busy('tablet',{width:1180,height:820},true,[1,3,0]),desktop:()=>busy('desktop',{width:1280,height:720},false,[2,4])}
try{await Promise.all((process.argv.slice(2).length?process.argv.slice(2):Object.keys(parts)).map(n=>parts[n]()))}finally{await browser.close()}
