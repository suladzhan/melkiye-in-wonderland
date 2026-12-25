import * as T from 'three'
import url from '../assets/football.web.glb?url'
import fatimaUrl from '../assets/fatima.web.glb?url'
import {loader} from '../scenery.js'
import {portraitHead} from '../cast.js'

let library,fatima
export async function loadFatima(){
  if(!fatima){
    fatima=(await loader.loadAsync(fatimaUrl)).scene
    fatima.traverse(node=>{
      if(node.name.startsWith('Lenses')){
        Object.assign(node.material,{transparent:true,opacity:.21,side:T.DoubleSide,depthWrite:false})
      }
    })
  }
}
export function familyHead(index,detail=true){
  if(index===7)return fatima.getObjectByName(detail?'FatimaPortrait':'FatimaMatch').clone()
  return detail?portraitHead(index):library.getObjectByName('Head'+index).clone()
}
export function guestHead(look){
  return library.getObjectByName('Rival'+look).clone()
}
export async function loadPlayers(){
  await Promise.all([loadFatima(),library||loader.loadAsync(url).then(g=>{library=g.scene})])
}
export function matchBall(){
  return library.getObjectByName('MatchBall').clone()
}

function printing(p,back){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  c.textAlign='center'
  c.textBaseline='middle'
  function line(text,y,font,color){
    c.font='900 '+font+'px Nunito, sans-serif'
    c.strokeStyle='#0e2147'
    c.lineWidth=font*.066
    c.strokeText(text,256,y,492)
    c.fillStyle=color
    c.fillText(text,256,y,492)
  }
  if(back){
    line(p.name.toUpperCase(),103,98,'#ffffff')
    line(p.year||p.number,291,174,'#ffffff')
    line('★',418,62,'#ffda36')
  }else line(p.number,270,261,'#ffffff')
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  const g=new T.PlaneGeometry(.42,.306,24,4)
  const attr=g.attributes.position
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i)
    attr.setZ(i,.173*Math.sqrt(1-(x/.244)**2))
  }
  const mesh=new T.Mesh(g,mat)
  mesh.position.y=back?.267:.179
  if(!back){mesh.scale.set(.7,.78,1);mesh.rotation.y=Math.PI}
  return mesh
}

// Each figure owns only its shirt lettering. Geometry and vertex paint are shared.
export function footballer(p,detail=false){
  const kit=(p.team||0)+(p.keeper?2:0)
  const root=library.getObjectByName('Kit'+kit).clone()
  const chest=root.getObjectByName('Chest'+kit)
  const head=p.team?guestHead(p.look):familyHead(p.head,detail)
  head.position.set(0,.834,-.015)
  head.scale.multiplyScalar(detail?1.04:1.2)
  const lettering=[printing(p,true),printing(p,false)]
  chest.add(head,...lettering)
  const arms=[],legs=[],knees=[],eyes=[],locks=[]
  for(const side of ['L','R']){
    arms.push(root.getObjectByName('Shoulder'+kit+side))
    legs.push(root.getObjectByName('Hip'+kit+side))
    knees.push(root.getObjectByName('Knee'+kit+side))
  }
  head.traverse(n=>{
    if(n.morphTargetInfluences)eyes.push(n)
    if(/^(Tail|Plait)/.test(n.name))locks.push(n)
  })
  const scale=p.team?1.1+(p.hair-1.5)*.032:1.14-(p.year-2016)*.018
  root.scale.setScalar(detail?1:scale)
  function pose(time,speed,stride,kick=0,dive=0,cheer=0,rest=0){
    const run=Math.min(1,speed/5)
    const step=Math.sin(stride)*run
    const hit=Math.sin(kick/.32*Math.PI)
    const leap=Math.abs(Math.sin(time*5))*cheer
    const breath=Math.sin(time*2.7+(p.number||0))
    chest.rotation.x=-run*.19+.14*hit-.12*rest
    chest.rotation.y=.18*step
    chest.position.y=.802+breath*.009
    head.rotation.x=.12*run+.033*breath
    head.rotation.y=-step*.14+.09*Math.sin(time*1.3)
    for(const eye of eyes)eye.morphTargetInfluences[0]=Math.max(0,1-Math.abs((time%3.4)-2.5)/.096)
    for(const lock of locks)lock.rotation.x=.17*step+.047*breath
    for(let j=0;j<2;j++){
      const s=j===0?-1:1
      const swing=s*step
      arms[j].rotation.x=-.21+swing*.85+.13*breath
      arms[j].rotation.z=s*(.09+.16*run+cheer*(2.24+.28*breath)+1.48*dive+rest*(j?1.65:.45))
      legs[j].rotation.z=s*(.038+.06*cheer)
      legs[j].rotation.x=.09+swing*.71+.23*run+(j?1.18*hit:0)
      knees[j].rotation.x=-.125-run*Math.max(0,.5-.6*Math.cos(stride)*s)-.36*leap
    }
    root.position.y=.034*run*Math.abs(step)+leap*.35+.21*dive
    root.rotation.z=.79*dive
  }
  function dispose(){
    root.removeFromParent()
    for(const mesh of lettering){mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose()}
  }
  return {root,pose,dispose}
}
export function stadiumLights(scene){
  const sun=new T.DirectionalLight(0xffedcf,2.06)
  sun.position.set(-4,9,5)
  const edge=new T.DirectionalLight(0xfff2d1,1.65)
  edge.position.set(4,4,-4)
  scene.add(sun,edge,new T.HemisphereLight(0xe3f5ff,0xffdfd0,1.7))
}
