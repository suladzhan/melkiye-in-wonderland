import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage()
  p.on('pageerror',console.error)
  p.on('console',msg=>console.log(msg.text().slice(0,220)))
  await p.goto('http://127.0.0.1:5173/ASSETS.md')
  const data=await p.evaluate(async()=>{
    const {paintCar,loadCourse,reflection}=await import('/formula/models.js')
    const T=await import('/node_modules/three/build/three.module.js')
    const assets=await loadCourse({terrain:'park',sky:'cloud'},()=>{})
    const scene=new T.Scene(),r=new T.WebGLRenderer({antialias:true,alpha:true})
    scene.environment=reflection(assets.cloud)
    const light=new T.DirectionalLight(0xfff0d7,2.4)
    light.position.set(-4,7,3)
    scene.add(light,new T.HemisphereLight(0xfffaff,0x999bab,1.15))
    const {car}=paintCar(assets.player,{color:'#e30720'})
    scene.add(car)
    r.toneMapping=T.ACESFilmicToneMapping
    r.setSize(900,640)
    const cam=new T.PerspectiveCamera(27,900/640,.1,30)
    cam.position.set(5.3,3.4,6.35)
    cam.lookAt(0,.31,.28)
    r.render(scene,cam)
    console.log(JSON.stringify(r.info.render))
    return r.domElement.toDataURL('image/webp',.96)
  })
  writeFileSync('assets/formula-cover.webp',Buffer.from(data.split(',')[1],'base64'))
}finally{await browser.close()}
