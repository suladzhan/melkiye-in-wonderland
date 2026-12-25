// Draws the cover of the mode and the five field pictures with the game's own renderer.
// Needs the dev server: npm start, then node tools/paintball_art.mjs
import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=d3d11']})
const page=await browser.newPage({viewport:{width:900,height:600}})
page.on('pageerror',e=>{throw e})
await page.route('**/__art.js',r=>r.fulfill({contentType:'text/javascript',body:"export * from '/node_modules/.vite/deps/three.js'"}))
await page.goto(process.env.GAME_URL||'http://127.0.0.1:5173/')
const {cover,maps}=await page.evaluate(async()=>{
  const F=await import('/paintball/figure.js'),V=await import('/paintball/view.js'),{FAMILY}=await import('/football/match.js'),{MAPS}=await import('/paintball/maps.js')
  // The page already uses this copy of the engine, so the models stay compatible.
  const source=await (await fetch('/paintball/figure.js')).text(),T=await import(source.match(/from "([^"]*three\.js[^"]*)"/)[1])
  await F.loadKit();await document.fonts.ready
  const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
  r.setPixelRatio(1);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05
  const shrink=(w,h,type,quality)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(r.domElement,0,0,w,h);return c.toDataURL(type,quality)}
  const maps={}
  const spots={forest:{from:[-32.5,6.2,3.5],to:[-14,.9,-6],fov:60},arena:{from:[-32,6.4,15],to:[-13,0,0],fov:56},castle:{from:[-33,7,16],to:[-9,.6,-3],fov:54},port:{from:[-31,6.6,20.5],to:[-11,.4,-2],fov:56},snow:{from:[-31,5.8,12],to:[-13,.8,-6],fov:58}}
  for(let i=0;i<MAPS.length;i++){await V.snapshot(r,i,1280,720,spots[MAPS[i].id]);maps[MAPS[i].id]=shrink(480,270,'image/webp',.82)}
  // Three children, a splash behind them.
  const s=new T.Scene(),key=new T.DirectionalLight(0xfff0dc,2.7),rim=new T.DirectionalLight(0xffe0a0,2)
  key.position.set(-3,5,6);rim.position.set(4,4,-4);s.add(key,rim,new T.HemisphereLight(0xeaf4ff,0xb9a58c,1.55))
  const cam=new T.OrthographicCamera(-1.62,1.62,1.233,-1.233,.1,30);cam.position.set(0,1.4,9);cam.lookAt(0,1.02,0)
  const kids=[[FAMILY[6],1,-1.02,-.25,Math.PI-.5,{up:0}],[FAMILY[1],0,.03,.35,Math.PI+.12,{low:1}],[FAMILY[4],0,1.02,-.2,Math.PI+.35,{up:1}]]
  const bead=new T.SphereGeometry(1,20,14),blot=(x,y,z,q,c)=>{const m=new T.Mesh(bead,new T.MeshStandardMaterial({color:c,roughness:.28}));m.position.set(x,y,z);m.scale.set(q,q,q*.13);s.add(m)}
  let seed=12;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(const [cx,cy,c] of [[-.62,1.1,0x1f9bff],[.55,1.15,0xff7a14]]){blot(cx,cy,-1.4,.52,c);for(let k=0;k<17;k++){const a=k/17*6.28+rnd()*.2,d=.5+rnd()*.42;blot(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.95,-1.4,.05+rnd()*.13,c)}}
  for(const [p,team,x,z,yaw,v] of kids){const f=F.paintballer(p,team,true);f.root.position.set(x,0,z);f.root.rotation.y=yaw;for(let q=0;q<50;q++)f.update(.02,{vx:0,vz:0,yaw,pitch:0,low:0,up:0,...v},true);s.add(f.root)
    if(v.low){for(const [a,b,c] of [[.1,.62,.3]])f.mark(new T.Vector3(x+a,b,z+c),0xff7a14)}}
  r.setClearColor(0,0);r.setSize(1240,944);r.shadowMap.enabled=false;r.render(s,cam)
  return {cover:shrink(620,472,'image/webp',.9),maps}
})
const write=(file,url)=>{fs.writeFileSync(file,Buffer.from(url.split(',')[1],'base64'));console.log(file,fs.statSync(file).size)}
write('assets/paintball-cover.webp',cover)
for(const [id,url] of Object.entries(maps))write(`assets/paintball/${id}.webp`,url)
await browser.close()
