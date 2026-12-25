import * as T from 'three'
import {clamp} from './tracks.js'
import {carModel,drawing,reflection} from './models.js'
import {buildCourse} from './course.js'

export function raceView(renderer,race,assets){
  const {track}=race,{sky}=track.config
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.075,700)
  const owned=new Set(),ratio=renderer.getPixelRatio()
  const own=value=>{owned.add(value);return value}
  for(const name of ['field','asphalt',sky])own(assets[name])
  renderer.setPixelRatio(Math.min(1.35,ratio))
  const dawn=sky==='dawn'
  scene.fog=new T.FogExp2(dawn?0xffdfcc:0xd2e1ee,.0039)
  scene.environment=own(reflection(assets[sky]))
  const dome=new T.Mesh(own(new T.SphereGeometry(600,48,28)),own(new T.MeshBasicMaterial({
    map:assets[sky],side:T.BackSide,fog:false,toneMapped:false,depthWrite:false
  })))
  dome.rotation.y=track.config.id*1.7
  dome.renderOrder=-5
  const sun=new T.DirectionalLight(dawn?0xffbd88:0xfff2dc,dawn?2.08:2.52)
  sun.position.set(-7,dawn?3:9,-6)
  scene.add(dome,sun,new T.HemisphereLight(dawn?0xffeee2:0xdce8ff,0x989599,1.04))
  const updateCourse=buildCourse(scene,track,assets,own)
  const mask=own(drawing(128,256,(ctx,w,h)=>{
    ctx.filter='blur(5px)'
    ctx.fillStyle='black'
    ctx.fillRect(21,48,86,172)
    for(const i of [0,1])for(const j of [0,1])ctx.fillRect(9+89*i,27+j*167,24,36)
    ctx.fillRect(12,12,104,25)
  }))
  const shade=new T.Mesh(own(new T.PlaneGeometry(2.7,5.95)),own(new T.MeshBasicMaterial({
    map:mask,transparent:true,depthWrite:false,opacity:.74,polygonOffset:true,polygonOffsetFactor:-1
  })))
  shade.position.set(-.09,0,.02);shade.rotation.x=-Math.PI/2
  const fleet=race.cars.map(c=>{
    const player=c===race.player
    const view=carModel(player?assets.player:assets.rival,c.driver,player,shade)
    scene.add(view.car)
    return view
  })
  const here={},ahead={},eye=new T.Vector3(),look=new T.Vector3(),target=new T.Vector3()
  let lastCamera,frames=0,elapsed=0,heading=0
  function render(state,dt,still,onboard){
    const {player:p,cars}=state
    for(let i=0;i<cars.length;i++){
      const c=cars[i]
      fleet[i].car.visible=!c.finish||c===p
      fleet[i].place(c,track.sample(c.s,c.offset,here))
    }
    const aspect=innerWidth/innerHeight
    const fov=(onboard?77:aspect<1?70:55)+(still?0:p.speed*.071)
    if(camera.aspect!==aspect||Math.abs(camera.fov-fov)>.15){
      camera.fov=fov;camera.aspect=aspect;camera.updateProjectionMatrix()
    }
    const dist=onboard?.79:aspect<1?8.3:7.45
    track.sample(p.s,p.offset,here)
    track.sample(p.s+(onboard?10:14),p.offset,ahead)
    const snap=lastCamera!==onboard||still||onboard||!dt
    heading+=(p.heading-heading)*(snap?1:1-Math.exp(-12*dt))
    const yaw=Math.atan2(here.fx,here.fz)-heading*(onboard?1:.61)
    const dx=Math.sin(yaw),dz=Math.cos(yaw)
    eye.set(here.x-dx*dist,here.y+(onboard?1.14:2.62)-dist*here.grade,here.z-dz*dist)
    target.set(here.x+dx*11,here.y+(onboard?.14:.55)+11*here.grade,here.z+dz*11)
    if(!onboard)target.lerp(look.set(ahead.x,ahead.y+.65,ahead.z),.36)
    camera.position.copy(eye)
    if(!snap)camera.position.y+=Math.sin(p.spin*2)*.002*p.speed/60
    camera.lookAt(target)
    updateCourse(state,camera)
    dome.position.copy(camera.position)
    lastCamera=onboard
    renderer.render(scene,camera)
    if(dt>0){
      elapsed+=dt
      if(++frames>=75){
        const current=renderer.getPixelRatio()
        const next=clamp(current+(elapsed/frames>.036?-.18:elapsed/frames<.018?.09:0),.72,Math.min(1.35,ratio))
        if(Math.abs(next-current)>.04)renderer.setPixelRatio(next)
        frames=elapsed=0
      }
    }
  }
  return {render,dispose(){
    fleet.forEach(view=>view.dispose())
    owned.forEach(item=>item.dispose())
    scene.clear()
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth,innerHeight)
  }}
}
