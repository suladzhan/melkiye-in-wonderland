import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

mkdirSync('checks/blocks',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader',...process.platform==='win32'?['--use-angle=d3d11']:[]]})
// Only the dev module is patched. No test hook ships in the build.
const HOOK=`window.testBlocks={
  get game(){return game},view,get drag(){return drag&&{cell:drag.cell,lines:drag.lines,slot:drag.slot}},
  set(rows,shapes){
    game.board.fill(0)
    rows.forEach((row,y)=>[...row].forEach((c,x)=>{game.board[y*8+x]=c==='.'?0:Number(c)}))
    game.hand=shapes.map(s=>s===null?null:({shape:SHAPES[s],color:4}))
    view.clear();refresh()
  },
  shape:(family,w,h)=>SHAPES.find(s=>s.family===family&&(!w||s.w===w&&s.h===h)).id
}
return {open,frame,pause:`
async function open(size,touch){
  const page=await (await browser.newContext({viewport:size,isMobile:touch,hasTouch:touch})).newPage()
  page.setDefaultTimeout(30000)
  page.errors=[]
  page.on('pageerror',e=>page.errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')page.errors.push(e.text())})
  await page.addInitScript(()=>localStorage.getItem('mukashik_muted')||localStorage.setItem('mukashik_muted','1'))
  await page.route('**/blocks/app.js*',async route=>{
    const res=await route.fetch()
    await route.fulfill({response:res,body:(await res.text()).replace('import {N,newGame','import {SHAPES,N,newGame').replace('return {open,frame,pause:',HOOK)})
  })
  page.enter=async()=>{
    await page.goto('http://127.0.0.1:5173/')
    await page.click('#btn-start:enabled')
    await page.click('#mode-blocks')
    await page.waitForSelector('#blocks:not(.hidden)')
    await page.waitForTimeout(450)
  }
  page.read=()=>page.evaluate(()=>{const {game:g}=window.testBlocks;return {score:g.score,combo:g.combo,over:g.over,filled:[...g.board].filter(Boolean).length,hand:g.hand.map(p=>p&&p.shape.id),moves:g.moves}})
  page.snap=name=>page.screenshot({path:'checks/blocks/'+name+'.jpg',quality:90})
  // Where the pointer must be for a shape to land on a cell.
  page.aim=(slot,x,y,finger)=>page.evaluate(([slot,x,y,finger])=>{
    const {view,game}=window.testBlocks,L=view.L,s=game.hand[slot].shape,[left,top]=view.at(x,y),from=L.hand[slot],g=finger?1.18:1
    const px=left+s.w*L.cell/2,py=finger?top+s.h*L.cell+L.cell*(L.wide?.55:1.15):top+s.h*L.cell/2
    return {from:[from.x,from.y],to:[(px+from.x*(g-1))/g,(py+from.y*(g-1))/g]}
  },[slot,x,y,finger])
  await page.enter()
  return page
}

async function phone(){
  const page=await open({width:390,height:844},true)
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id=1])=>({x,y,id}))})
  const shape=(...a)=>page.evaluate(a=>window.testBlocks.shape(...a),a)
  const set=(rows,shapes)=>page.evaluate(([r,s])=>window.testBlocks.set(r,s),[rows,shapes])
  async function drag(slot,x,y,stop){
    const {from,to}=await page.aim(slot,x,y,true)
    await touch('touchStart',from)
    for(let i=1;i<=6;i++)await touch('touchMove',[from[0]+(to[0]-from[0])*i/6,from[1]+(to[1]-from[1])*i/6])
    await page.waitForTimeout(90)
    if(stop)return
    await touch('touchEnd');await page.waitForTimeout(40)
  }
  const [line4,dot,square,three]=[await shape('line4',4,1),await shape('dot'),await shape('square3'),await shape('line3',3,1)]
  // The hand has three shapes. A tap or a drop outside changes nothing.
  assert.equal((await page.read()).hand.filter(h=>h!==null).length,3)
  await set(['1111....','........','........'],[line4,dot,square])
  const {from}=await page.aim(0,0,0,true)
  await touch('touchStart',from);await touch('touchEnd');await page.waitForTimeout(60)
  assert.equal((await page.read()).moves,0)
  // Hold over the gap: the finished row is announced before the finger leaves.
  await drag(0,4,0,true)
  assert.deepEqual(await page.evaluate(()=>window.testBlocks.drag),{cell:[4,0],lines:{rows:[0],cols:[]},slot:0})
  await page.snap('phone-hold')
  // A second finger does not steal or drop the piece.
  const held=(await page.aim(0,4,0,true)).to,second=(await page.aim(1,0,0,true)).from
  await touch('touchStart',[...held,1],[...second,2]);await touch('touchMove',[...held,1])
  assert.equal((await page.evaluate(()=>window.testBlocks.drag)).slot,0)
  await touch('touchEnd');await page.waitForTimeout(110)
  await page.snap('phone-clear')
  let s=await page.read()
  assert.deepEqual([s.filled,s.moves,s.score],[0,1,4+10+300])
  // A cancelled touch returns the piece.
  await drag(2,2,2,true);await touch('touchCancel');await page.waitForTimeout(60)
  assert.equal((await page.read()).moves,1)
  // Three lines at once with a running combo.
  await set(['22222.33','55555.66','11111.44','.....7..','.....7..','.....7..','.....7..','.....7..'],[await shape('line3',1,3),dot,dot])
  await drag(0,5,0);await page.waitForTimeout(120)
  await page.snap('phone-combo')
  s=await page.read()
  assert.equal(s.combo,2)
  assert.equal(s.score,314+3+100*2+300)
  // Leaving and returning keeps the round. Reloading keeps it too.
  await set(['12345...','........','.777....'],[three,null,dot])
  await drag(0,0,5)
  s=await page.read()
  await page.tap('#bk-pause');await page.snap('phone-pause')
  assert.equal(await page.innerText('#bk-final'),String(s.score))
  await page.tap('#bk-leave')
  await page.waitForSelector('#mode-screen:not(.hidden)')
  await page.tap('#mode-blocks');await page.waitForTimeout(300)
  assert.deepEqual(await page.read(),s)
  await page.enter()
  assert.deepEqual(await page.read(),s)
  // Losing pauses for the flood, then shows the total. The first round ever is a record.
  const check=Array.from({length:8},(_,y)=>Array.from({length:8},(_,x)=>(x+y)%2?String(1+x%7):'.').join(''))
  await set(check,[dot,square,line4])
  await page.waitForTimeout(100);await page.snap('phone-crowded')
  await drag(0,0,0)
  assert.equal((await page.read()).over,true)
  await page.waitForTimeout(420);await page.snap('phone-flood')
  await page.waitForSelector('#bk-dialog:not(.hidden)')
  await page.waitForTimeout(350);await page.snap('phone-over')
  assert.equal(await page.innerText('#bk-dialog h2'),'Новый рекорд!')
  const record=Number(await page.innerText('#bk-final-best'))
  assert.equal(record,s.score+1)
  assert.equal(await page.isVisible('#bk-resume'),false)
  await page.tap('#bk-restart')
  assert.deepEqual([(await page.read()).score,(await page.read()).filled],[0,0])
  assert.equal(await page.innerText('#bk-best'),String(record))
  // Beating the record mid-round is celebrated once and survives a reload.
  await page.evaluate(r=>{window.testBlocks.game.score=r-2},record)
  await set(['1111....','2.......'],[line4,dot,dot])
  await drag(0,4,0);await page.waitForTimeout(260);await page.snap('phone-record')
  assert.equal(await page.innerText('#bk-best'),String((await page.read()).score))
  // Rotation keeps the round and every shape stays on the screen.
  for(const size of [{width:844,height:390},{width:568,height:320},{width:320,height:568},{width:820,height:1180},{width:390,height:844}]){
    await page.setViewportSize(size);await page.waitForTimeout(120)
    const fit=await page.evaluate(()=>{const {L}=window.testBlocks.view;return [L.x>=0,L.y>=0,L.x+L.S<=innerWidth,L.y+L.S<=innerHeight,
      ...L.hand.map(h=>h.x-h.w/2>=-1&&h.x+h.w/2<=innerWidth+1&&h.y+h.h/2<=innerHeight+1&&h.y-h.h/2>=0)]})
    assert.ok(fit.every(Boolean),JSON.stringify([size,fit]))
    await page.snap('size-'+size.width)
  }
  assert.deepEqual(page.errors,[])
}

async function desktop(){
  const page=await open({width:1280,height:760},false)
  const set=(rows,shapes)=>page.evaluate(([r,s])=>window.testBlocks.set(r,s),[rows,shapes])
  const [line4,dot,square]=await page.evaluate(()=>['line4','dot','square3'].map((f,i)=>window.testBlocks.shape(f,...[[4,1],[],[]][i])))
  await set(['1111....','3333....'],[line4,line4,square])
  // Mouse
  const {from,to}=await page.aim(0,4,0,false)
  await page.mouse.move(...from);await page.mouse.down();await page.mouse.move(...to,{steps:6});await page.waitForTimeout(80)
  await page.snap('desktop-hold');await page.mouse.up();await page.waitForTimeout(60)
  assert.equal((await page.read()).score,14)
  // Keyboard: take the second shape, walk it to the gap and place it.
  await page.keyboard.press('Digit2')
  for(let i=0;i<8;i++)await page.keyboard.press('ArrowRight')
  for(let i=0;i<8;i++)await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  let s=await page.read()
  assert.deepEqual([s.score,s.combo],[14+4+20+300,2])
  await page.keyboard.press('Digit3');await page.keyboard.press('Escape')
  assert.equal(await page.isVisible('#bk-dialog'),false)
  await page.keyboard.press('Escape')
  assert.equal(await page.isVisible('#bk-dialog'),true)
  await page.keyboard.press('Digit3')
  assert.equal(await page.evaluate(()=>window.testBlocks.drag),null)
  await page.keyboard.press('KeyP')
  assert.equal(await page.isVisible('#bk-dialog'),false)
  // An idle board costs nothing: no canvas work without motion.
  await page.waitForTimeout(1600)
  const idle=await page.evaluate(async()=>{
    const c=CanvasRenderingContext2D.prototype,real=c.clearRect;let n=0
    c.clearRect=function(...a){n++;return real.apply(this,a)}
    await new Promise(r=>setTimeout(r,500));c.clearRect=real
    return n
  })
  assert.equal(idle,0)
  // Hiding the tab pauses.
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  assert.equal(await page.isVisible('#bk-dialog'),true)
  await page.click('#bk-leave')
  // The older modes still open from the shared table.
  for(const [mode,ready] of [['runner','#character-screen'],['football','#difficulty'],['boxing','#bx-levels'],['formula','#gp-setup']]){
    await page.click('#mode-'+mode)
    await page.waitForSelector(ready+':not(.hidden)')
    await page.click({runner:'#btn-character-back',football:'#difficulty .fb-back',boxing:'#bx-levels .fb-back',formula:'#gp-back'}[mode])
    await page.waitForSelector('#mode-screen:not(.hidden)')
  }
  assert.deepEqual(page.errors,[])
}
try{
  await Promise.all([phone(),desktop()])
  console.log('Blocks: touch, second finger, cancel, mouse, keyboard, combo, resume, record, rotation and idle passed')
}finally{await browser.close()}
