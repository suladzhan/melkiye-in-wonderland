import {designs,prop} from './props.js'
import * as THREE from 'three'
import {loader,shadowStamp} from './scenery.js'
import {followRoad} from './landscape.js'
import hazardUrl from './assets/hazards.web.glb?url'

const models=new Map()
const cars=['taxi','van','coupe','suv']
const sets={
  dubai:{low:['roadDrum'],mid:['roadGate'],wide:cars},
  istanbul:{wide:cars},
  candy:{low:['berry'],mid:['taffy'],wide:['cake']},
  hogwarts:{low:[],mid:[],wide:[]}
}
export const bounds={
  low:{w:.87,h:1,d:.85},
  mid:{w:2,h:.49,d:.46,yMin:1.55},
  wide:{w:1.7,h:1.5,d:3}
}

function sign(up){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const g=c.getContext('2d')
  g.translate(64,64)
  g.fillStyle='#232244'
  g.strokeStyle='white'
  g.lineWidth=5
  g.beginPath()
  g.arc(0,0,59,0,2*Math.PI)
  g.fill()
  g.stroke()
  if(!up)g.rotate(Math.PI)
  g.lineJoin=g.lineCap='round'
  g.strokeStyle=up?'#ffdf4c':'#64f6ff'
  g.lineWidth=15
  g.beginPath()
  g.moveTo(-31,-1);g.lineTo(0,-30);g.lineTo(31,-1)
  g.moveTo(0,-27);g.lineTo(0,32)
  g.stroke()
  const map=new THREE.CanvasTexture(c)
  map.colorSpace=THREE.SRGBColorSpace
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(.74,.74),new THREE.MeshBasicMaterial({map,alphaTest:.36,toneMapped:false}))
  mesh.position.set(0,up?1.58:2.72,.18)
  mesh.name='Hint'
  return mesh
}

export async function loadHazards(){
  const {scene}=await loader.loadAsync(hazardUrl)
  const arrows={low:sign(true),mid:sign(false)}
  const extras=[]
  const ramp=prop('ramp')
  followRoad(ramp)
  ramp.traverse(o=>o.userData.shared=true)
  models.set('ramp',ramp)
  for(const [theme,kinds] of Object.entries(designs)){
    for(const [kind,names] of Object.entries(kinds)){
      for(const name of names){
        const mesh=prop(name)
        mesh.name=name
        extras.push(mesh)
        sets[theme][kind].push(name)
      }
    }
  }
  for(const model of [...scene.children,...extras]){
    const id=model.name
    const group=new THREE.Group()
    model.position.set(0,0,0)
    group.add(model)
    const type=Object.entries(sets).flatMap(([,v])=>Object.entries(v)).find(([,names])=>names.includes(id))?.[0]
    if(!type)continue
    if(arrows[type])group.add(arrows[type].clone())
    const shade=shadowStamp()
    shade.position.y=.019
    shade.scale.set(type==='low'?1.64:2.82,cars.includes(id)?4.34:type==='wide'?2.74:1.37,1)
    if(!Object.values(designs.hogwarts).flat().includes(id))group.add(shade)
    followRoad(group)
    group.traverse(o=>{o.userData.shared=true})
    models.set(id,group)
  }
}

export function hazard(theme,type,variant,borrow){
  if(type==='ramp')return borrow('ramp')??{key:'ramp',type,mesh:models.get('ramp').clone()}
  const names=sets[theme][type]
  const id=names[variant%names.length]
  const key='hazard-'+id
  const cached=borrow(key)
  if(cached)return cached
  const mesh=models.get(id).clone()
  return {mesh,type,key,mark:mesh.getObjectByName('Hint'),object:mesh.children[0],
    hitbox:type==='wide'&&!cars.includes(id)?{...bounds.wide,d:1.74}:bounds[type]}
}

export function moveHazard(item,advance,time){
  item.mesh.position.z+=advance
  if(item.type==='ramp')return
  if(item.mark){
    item.mark.visible=item.mesh.position.z<.4
    item.mark.position.y=(item.type==='low'?1.58:2.72)+.079*Math.sin(5*time)
  }
  if(['owl','bat','saturn','comet','airship','vortex','cloudburst'].includes(item.object.name)){
    item.object.rotation.y=.13*Math.sin(4*time)
    item.object.position.y=.055+.055*Math.sin(3*time)
  }
}

const stars=new THREE.Group()
const starPath=new THREE.Shape()
for(let i=0;i<10;i++){
  const a=i*Math.PI/5,r=i%2?.088:.189
  const x=r*Math.sin(a),y=r*Math.cos(a)
  if(i)starPath.lineTo(x,y)
  else starPath.moveTo(x,y)
}
starPath.closePath()
const starGeometry=new THREE.ExtrudeGeometry(starPath,{depth:.055,bevelThickness:.016,bevelSize:.016,bevelSegments:1})
for(let i=0;i<8;i++){
  const star=new THREE.Mesh(starGeometry,new THREE.MeshBasicMaterial({color:i%2?0xffce25:0xfff3bf,toneMapped:false}))
  stars.add(star)
}

// Render a short rebound with the simulation and score frozen. No wall-clock
// timeout survives a restart, tab switch or a paused animation.
export function impact(scene,player,camera,hit,car,reduced){
  let time=0
  const duration=reduced?.28:.94
  const start=player.position.clone()
  const cameraStart=camera.position.clone()
  const direction=hit.mesh.position.x>start.x?-1:1
  const origin=hit.mesh.position.clone()
  const lean=player.children[0]
  if(!reduced)scene.add(stars)
  return dt=>{
    time+=dt
    const t=Math.min(1,time/duration)
    if(!reduced){
      const f=Math.max(0,(t-.062)/.938)
      const kick=Math.sin(Math.PI*Math.min(1,f*1.77))
      const ease=1-(1-f)**3
      const ring=Math.min(1,f*1.4)
      player.position.z=start.z+ease*(car?.55:.72)
      player.position.x=start.x+direction*ease*.27
      player.position.y=start.y*(1-ease)+kick*(car?.081:.43)
      lean.rotation.x=(car?.07:.28)*kick-.078*Math.sin(f*13)*(1-f)
      lean.rotation.y=direction*(car?.24:.53)*ease
      lean.rotation.z=direction*(car?.065:.22)*kick
      player.userData.shadow.position.set(player.position.x,.02,player.position.z)
      hit.mesh.rotation.z=-direction*(hit.type==='low'?.73:.089)*kick
      hit.mesh.position.z=origin.z-ease*(hit.type==='mid'?.18:.73)
      if(hit.mark)hit.mark.visible=false
      stars.position.set(start.x,1.45+start.y*.35+.49*ease,0)
      for(let i=0;i<stars.children.length;i++){
        const star=stars.children[i],a=i*Math.PI/4+ease*.64
        star.position.set(Math.cos(a)*(.3+1.31*ring),Math.sin(a)*(.19+.82*ring)+1.21*ring-.65*ring*ring,.38+Math.sin(a*3)*.42)
        star.rotation.z=3*a+5*t
        star.scale.setScalar(Math.sin(Math.PI*t))
      }
      camera.position.copy(cameraStart)
      camera.position.x+=Math.sin(35*f)*.082*(1-f)**3
      camera.position.z+=.56*ease
    }
    if(t<1)return false
    stars.removeFromParent()
    return true
  }
}

