import {chromium} from 'playwright'
import {writeFile,mkdir} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
// Draws the card of the mode and the pictures of the five kitchens with the models of the game.
// Needs the dev server: npm start, then node tools/cafe_art.mjs
const base=process.argv[2]||'http://127.0.0.1:5173/'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader',...process.platform==='win32'?['--use-angle=d3d11']:[]]})
await mkdir('checks',{recursive:true})
const save=async(name,url,out,size)=>{
  const raw=`checks/${name}.png`
  await writeFile(raw,Buffer.from(url.split(',')[1],'base64'))
  execFileSync('python',['-c',`import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert('RGB').resize((${size}),Image.LANCZOS).save(sys.argv[2],quality=84,method=6)`,raw,out])
}
await Promise.all(['japan','italy','russia','turkey','america'].map(async(id,n)=>{
  const page=await browser.newPage({viewport:{width:640,height:360}})
  await page.goto(base);await page.waitForTimeout(1200)
  const shots=await page.evaluate(async({id,n})=>{
    const url=performance.getEntriesByType('resource').map(r=>r.name).find(u=>/deps\/three\.js/.test(u))
    const T=await import(url),R=await import('/cafe/rules.js'),W=await import('/cafe/view.js')
    await document.fonts.load('900 80px Nunito')
    const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.toneMapping=T.ACESFilmicToneMapping;r.setPixelRatio(1);r.setSize(1280,720)
    let seed=5+n*3;const rng=()=>(seed=(seed*16807)%2147483647)/2147483647
    const g=R.createShift(id,[3,1,6,0,4][n],rng)
    for(let d=1;d<8;d++){g.phase='evening';R.startDay(g)}
    g.events.length=0
    const v=await W.createView(r,g);v.resize(1280,720)
    let t=0,next=0
    // Play until the counter is full of guests and food.
    while(t<60){
      R.step(g,1/30);t+=1/30
      if(t>next){const a=R.advice(g);if(a){next=t+1.5;R.tap(g,a)}}
      for(const e of g.events)v.event(e);g.events.length=0;v.draw(1/30)
      const w=g.guests.filter(q=>q.state==='wait')
      if(t>14&&w.length>=3&&w.some(q=>q.items.some(i=>i.done))&&g.plates.filter(Boolean).length)break
    }
    for(let i=0;i<26;i++)v.draw(1/30)
    const wide=r.domElement.toDataURL()
    let cover
    if(id==='italy'){
      // The card of the mode: the cook with guests, seen a little closer.
      r.setSize(960,960);v.camera.aspect=1;v.camera.fov=30;v.camera.position.set(.25,2.35,4.9);v.camera.lookAt(.05,1.12,-.6);v.camera.updateProjectionMatrix()
      for(let i=0;i<50;i++)v.draw(1/30)
      cover=r.domElement.toDataURL()
    }
    return {wide,cover}
  },{id,n})
  await save('cafe-'+id,shots.wide,`assets/cafe/${id}.webp`,'640,360')
  if(shots.cover)await save('cafe-cover',shots.cover,'assets/cafe-cover.webp','560,560')
  console.log('drawn',id)
}))
await browser.close()
