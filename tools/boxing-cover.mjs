// Renders assets/boxing.png from the game models. Needs the dev server on port 5173.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 p.setDefaultTimeout(30000)
 await p.goto('http://127.0.0.1:5173/ASSETS.md')
 const data=await p.evaluate(async()=>{
 const source=await (await fetch('/boxing/figure.js')).text()
 const {loadCast}=await import(source.match(/['"](\/cast\.js[^'"]*)/)[1])
 const {loadFigures,boxerFigure}=await import('/boxing/figure.js')
 const {actor}=await import('/boxing/poses.js')
 const {FIGHTERS}=await import('/boxing/roster.js')
 const {stadiumLights}=await import('/football/players.js')
 const T=await import('/node_modules/three/build/three.module.js')
 await Promise.all([loadCast(),loadFigures()])
 const scene=new T.Scene();stadiumLights(scene)
 const r=new T.WebGLRenderer({antialias:true,alpha:true})
 r.setSize(900,640)
 r.toneMapping=T.ACESFilmicToneMapping
 const cam=new T.OrthographicCamera(-1.66,1.66,1.18,-1.18,.1,12);cam.position.set(0,1.3,5);cam.lookAt(0,1.06,0)
 for(const [i,u] of [[3,-1],[0,0],[1,1]]){
 const f=boxerFigure(FIGHTERS[i]);scene.add(f.root)
 const a=actor(f,u?1.08:1.2)
 // Fists below the chin keep every face in view.
 a.update(.016,{x:u*.76,z:Math.abs(u)*-.5,fx:-u*.34,fz:1,pose:'stance',snap:true,
  move:u?null:{id:'jab',t:.95},adjust:P=>{P[16]-=u?.26:.2;P[24]-=.3;P[15]-=.05;P[23]+=.06}})
 }
 r.render(scene,cam)
 return r.domElement.toDataURL()
 })
 writeFileSync('assets/boxing.png',Buffer.from(data.split(',')[1],'base64'))
}finally{await b.close()}
