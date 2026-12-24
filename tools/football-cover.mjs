import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 await p.goto('http://127.0.0.1:5173/ASSETS.md')
 const data=await p.evaluate(async()=>{
 const source=await (await fetch('/football/players.js')).text()
 const {loadCast}=await import(source.match(/['"](\/cast\.js[^'"]*)/)[1])
 const {loadPlayers,footballer,matchBall,stadiumLights}=await import('/football/players.js')
 const {FAMILY}=await import('/football/match.js')
 const T=await import('/node_modules/three/build/three.module.js')
 await loadCast();await loadPlayers()
 const scene=new T.Scene();stadiumLights(scene)
 const r=new T.WebGLRenderer({antialias:true,alpha:true})
 r.setSize(900,640)
 r.toneMapping=T.ACESFilmicToneMapping
 const cam=new T.OrthographicCamera(-1.66,1.66,1.18,-1.18,.1,12);cam.position.set(0,1.24,5);cam.lookAt(0,1.02,0)
 for(const [i,u] of [[3,-1],[0,0],[4,1]]){
 const f=footballer(FAMILY[i],true);scene.add(f.root)
 f.root.rotation.y=Math.PI-u*.43
 f.pose(.05,2,u,.0,0,u?0:.1)
 f.root.position.set(u*.812,.015,Math.abs(u)*-.42)
 f.root.scale.setScalar(u?.936:1.03)
 }
 const ball=matchBall();ball.scale.setScalar(.34);ball.position.set(.4,.28,.65);ball.rotation.x=.55;scene.add(ball)
 r.render(scene,cam)
 return r.domElement.toDataURL()
 })
 writeFileSync('assets/team.png',Buffer.from(data.split(',')[1],'base64'))
}finally{await b.close()}
