// Two thumbs on a phone must never magnify the page: the player has no way back.
// node tools/zoom.mjs [mode ...]
import {createServer} from 'vite'
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:4187,strictPort:true}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader',...process.platform==='win32'?['--use-angle=d3d11']:[]]})
const zoomed=[],checked=[]
const modes={
 async home(p,over){
  await over('start screen','#start-screen')
  await p.tap('#btn-settings')
  await over('settings','.overlay:not(.hidden) h2')
  await p.tap('#btn-close-settings')
  await p.tap('#btn-start')
  await over('mode table','#mode-screen h2')
 },
 async football(p,over){
  await over('football levels','#fb-levels')
  await p.tap('#fb-levels button:first-child')
  await p.tap('#squad button:last-child')
  await p.tap('#kickoff')
  await over('football score','#fb-score')
  await over('football stick','#fb-stick')
  await p.tap('#fb-pause')
  await over('football pause','#fb-dialog')
 },
 async boxing(p,over){
  await over('boxing levels','#bx-levels')
  await p.tap('#bx-levels-list button:first-child')
  await p.tap('#bx-squad button:last-child')
  await p.tap('#bx-next')
  await p.tap('#bx-foes button:last-child')
  await p.tap('#bx-start')
  await p.tap('#bx-skip')
  await p.tap('#bx-skip',{timeout:1500}).catch(()=>{})
  await p.waitForFunction(()=>/^0:5\d$/.test(document.querySelector('#bx-clock').textContent))
  await over('boxing clock','#bx-clock')
  await p.tap('#bx-pause')
  await over('boxing pause','#bx-dialog')
 },
 async formula(p,over){
  await over('formula garage','#gp-drivers')
  await p.tap('#gp-start')
  await p.waitForSelector('#gp-pause')
  await over('formula board','#gp-board')
  await p.tap('#gp-pause')
  await over('formula pause','#gp-dialog')
 },
 async paintball(p,over){
  await over('paintball levels','#pb-levels')
  await p.tap('#pb-levels-list button:first-child')
  await p.tap('#pb-next')
  await p.tap('#pb-maps-list button:first-child')
  await p.waitForSelector('#pb-play:not(.hidden)')
  await over('paintball clock','#pb-clock')
  await p.tap('#pb-pause')
  await over('paintball pause','#pb-dialog')
 },
 async cafe(p,over){
  await over('cafe kitchens','#cf-kitchens')
  await p.tap('#cf-kitchens-list button:first-child')
  await p.tap('#cf-next')
  await p.tap('#cf-cook')
  await over('cafe guests','#cf-left')
 },
 async blocks(p,over){
  await p.waitForSelector('#blocks:not(.hidden)')
  await over('blocks score','#bk-score')
 },
 async runner(p,over,touch){
  // One finger still scrolls the heroes when they do not fit.
  await p.waitForSelector('.char-card')
  await p.setViewportSize({width:320,height:480})
  const room=await p.evaluate(()=>{const n=document.querySelector('#character-screen');return n.scrollHeight-n.clientHeight})
  assert.ok(room>20,'The heroes fit, nothing to scroll')
  await touch('touchStart',[160,400])
  for(let y=380;y>=100;y-=20){await touch('touchMove',[160,y]);await p.waitForTimeout(16)}
  await touch('touchEnd')
  await p.waitForFunction(()=>document.querySelector('#character-screen').scrollTop>15)
  await p.setViewportSize({width:844,height:390})
  await p.waitForTimeout(500)
  await over('hero cards','.char-card')
  await p.tap('.hero-choice:first-child .view-model')
  await p.waitForSelector('#viewer[open]')
  await over('hero viewer','#viewer h2')
  await p.tap('#viewer .launch')
  await p.waitForSelector('#hud:not(.hidden)')
  await over('runner counter','.hud-pill')
 }
}
async function safari(){
 const engine=await webkit.launch()
 try{
  const p=await engine.newPage({viewport:{width:844,height:390}})
  await p.goto('http://127.0.0.1:4187/',{waitUntil:'load'})
  const report=await p.evaluate(()=>{
   const nodes=[...document.body.querySelectorAll('*:not(input)'),document.body,document.documentElement]
   const gesture=new Event('gesturestart',{bubbles:true,cancelable:true})
   document.querySelector('#start-screen').dispatchEvent(gesture)
   return {
    loose:nodes.filter(n=>!['none','pan-x pan-y'].includes(getComputedStyle(n).touchAction)).map(n=>n.id||n.tagName),
    selectable:nodes.filter(n=>document.body.contains(n)&&getComputedStyle(n).webkitUserSelect!=='none').map(n=>n.id||n.tagName),
    stopped:gesture.defaultPrevented
   }
  })
  assert.deepEqual(report,{loose:[],selectable:[],stopped:true})
  console.log('Safari engine: every element refuses zoom and text selection')
 }finally{await engine.close()}
}
async function check(name){
 const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
 const p=await context.newPage()
 p.setDefaultTimeout(12000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const cdp=await context.newCDPSession(p)
 const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 async function over(where,selector){
  const target=p.locator(selector).first()
  await target.waitFor()
  const box=await target.boundingBox()
  const x=box.x+box.width/2,y=box.y+box.height/2
  // Both fingers land on the element itself, then move apart.
  const gap=Math.min(12,box.width/4)
  await touch('touchStart',[x-gap,y],[x+gap,y])
  for(let d=20;d<=160;d+=20){await touch('touchMove',[Math.max(2,x-d),y],[Math.min(842,x+d),y]);await p.waitForTimeout(16)}
  await touch('touchEnd')
  // Chrome drops a tap that lands while the last gesture is still coasting.
  await p.waitForTimeout(500)
  const scale=await p.evaluate(()=>visualViewport.scale)
  checked.push(where)
  if(scale>1.01){zoomed.push(where+' ×'+scale.toFixed(1));await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1})}
 }
 // iPhones ignore these limits, so the page has to hold without them.
 await p.route('http://127.0.0.1:4187/',async route=>{
  const res=await route.fetch()
  await route.fulfill({response:res,body:(await res.text()).replace(',maximum-scale=1,user-scalable=no','')})
 })
 try{
  await p.goto('http://127.0.0.1:4187/')
  await p.waitForSelector('#btn-start:enabled',{timeout:30000})
  if(name!=='home'){await p.tap('#btn-start');await p.tap('#mode-'+name)}
  await modes[name](p,over,touch)
  assert.deepEqual(errors,[])
 }catch(e){e.message=name+': '+e.message;throw e}
 finally{await context.close()}
}
try{
 const queue=process.argv.length>2?process.argv.slice(2):Object.keys(modes)
 const failures=[]
 // Three pages at a time keep the graphics card responsive.
 await safari().catch(e=>failures.push('safari: '+e.message))
 await Promise.all([1,2,3].map(async()=>{while(queue.length)await check(queue.shift()).catch(e=>failures.push(e.message))}))
 console.log('Checked:',checked.join(', '))
 if(zoomed.length)console.log('Magnified:',zoomed.join(', '))
 assert.deepEqual(failures,[])
 assert.deepEqual(zoomed,[],'The page was magnified')
 console.log('No screen can be magnified with two fingers')
}finally{
 await browser.close()
 await server.close()
}
