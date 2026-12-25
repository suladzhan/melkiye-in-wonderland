import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import kitURL from '../assets/paintball/kit.web.glb?url'
import {loader} from '../scenery.js'
import {loadPlayers,familyHead,guestHead} from '../football/players.js'
import {lettering,measure,print,skeleton} from '../skeleton.js'

export const TEAMS=[0x2f80ff,0xff8420], PAINT=[0x1f9bff,0xff7a14]
let kit,rest
export async function loadKit(){
  const [file]=await Promise.all([kit||loader.loadAsync(kitURL),loadPlayers()])
  if(kit)return
  kit=file.scene
  kit.updateMatrixWorld(true)
  rest=measure(kit.getObjectByName('Kid'),'Kid')
  const lens=kit.getObjectByName('GogglesLens').material
  Object.assign(lens,{transparent:true,opacity:.2,depthWrite:false,roughness:.08,vertexColors:false})
  lens.color.set(0xa9e2ff)
}
const V=()=>new T.Vector3()
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t

// One drop of paint: a flat dome with smaller ones around it, sunk into the cloth.
let drop
function dropGeometry(){
  if(drop)return drop
  const list=[],add=(x,y,r,h)=>{const g=new T.SphereGeometry(1,10,6);g.scale(r,r,h);g.translate(x,y,0);list.push(g)}
  add(0,0,.062,.026)
  for(const [a,d,r] of [[.4,.066,.022],[1.5,.075,.03],[2.6,.07,.019],[3.5,.082,.026],[4.4,.066,.03],[5.5,.078,.02]])add(Math.cos(a)*d,Math.sin(a)*d,r,.017)
  return drop=mergeGeometries(list)
}
function tinted(node,color,owned){
  node.material=node.material.clone()
  node.material.color.set(color)
  owned.push(node.material)
}
/** The marker in team colours. Its origin is the right hand, the barrel points along -Z. */
export function markerModel(team,owned){
  const marker=kit.getObjectByName('Marker').clone()
  marker.position.set(0,0,0)
  marker.traverse(n=>{if(n.isMesh&&n.name.startsWith('MarkerTint'))tinted(n,TEAMS[team],owned)})
  return marker
}
export function firstPerson(team){
  const owned=[],root=new T.Group(),arms=kit.getObjectByName('FirstArms').clone(),marker=markerModel(team,owned)
  arms.position.set(0,0,0)
  arms.traverse(n=>{if(n.isMesh&&n.name.startsWith('FirstCloth'))tinted(n,TEAMS[team],owned)})
  root.add(arms,marker)
  root.traverse(n=>{n.frustumCulled=false})
  return {root,dispose(){root.removeFromParent();for(const o of owned)o.dispose()}}
}
export const childScale=p=>p.year?1.13-(p.year-2011)*.0175:1.02

export function paintballer(data,team,detail=false){
  const root=new T.Group(),owned=[]
  const model=clone(kit.getObjectByName('Kid'))
  model.position.set(0,0,0)
  root.add(model)
  model.traverse(n=>{
    if(!n.isMesh)return
    n.frustumCulled=false
    if(n.name==='KidCloth')tinted(n,TEAMS[team],owned)
  })
  const {mount,apply,places}=skeleton(model,'Kid',rest)
  const head=data.year?familyHead(data.head,detail):guestHead(data.look)
  head.position.set(0,.262,-.008)
  head.scale.multiplyScalar(detail?1.02:1.177)
  const goggles=kit.getObjectByName('Goggles').clone()
  goggles.position.set(0,.262,-.008)
  mount('Head').add(head,goggles)
  const eyes=[],locks=[]
  head.traverse(n=>{
    if(n.morphTargetInfluences)eyes.push(n)
    if(/^(Tail|Plait)/.test(n.name))locks.push(n)
  })
  // The name is printed on the vest itself and bends with the back.
  const cloth=model.getObjectByName('KidCloth'),map=lettering(data.name,String(data.year||data.number),'#ffffff')
  const ink=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  const back=new T.SkinnedMesh(print(kit.getObjectByName('KidCloth'),'pb-back',{y:rest.bones.Chest.p.y+.045,w:.255,h:.17,rx:.206,rz:.172,front:false,turn:.36}),ink)
  back.position.copy(cloth.position);back.quaternion.copy(cloth.quaternion);back.scale.copy(cloth.scale)
  back.bind(cloth.skeleton,cloth.bindMatrix)
  back.frustumCulled=false
  cloth.parent.add(back)
  owned.push(map,ink)
  const marker=markerModel(team,owned)
  root.add(marker)
  const scale=childScale(data)
  root.scale.setScalar(scale)

  const P=new Float32Array(49),K=1/rest.bones.Hips.p.y*.95
  const s={phase:0,run:0,vx:0,vz:0,low:0,air:0,up:0,flinch:0,recoil:0,time:Math.random()*9,lead:0}
  const aim=V(),grip=V(),fore=V(),free=V(),q=new T.Quaternion(),qa=new T.Quaternion(),e=new T.Euler()
  /**
   * v: {vx,vz} world velocity, yaw, pitch, low 0..1, air, up 0..1 raised arms, jump for joy.
   * Angles follow the player exactly, everything else is smoothed.
   */
  function update(dt,v,still=false){
    const k=1-Math.exp(-dt*14)
    s.time+=dt
    const c=Math.cos(v.yaw),n=Math.sin(v.yaw)
    // Local velocity: x to the right, z backwards.
    s.vx+=((v.vx*c-v.vz*n)-s.vx)*k;s.vz+=((v.vx*n+v.vz*c)-s.vz)*k
    s.low+=(v.low-s.low)*(1-Math.exp(-dt*20))
    s.air+=((v.air?1:0)-s.air)*(1-Math.exp(-dt*18))
    s.up+=((v.up||0)-s.up)*(1-Math.exp(-dt*9))
    s.flinch*=Math.exp(-dt*6);s.recoil*=Math.exp(-dt*22)
    const speed=Math.hypot(s.vx,s.vz)/scale,run=clamp(speed/4.6),go=clamp(speed/.7)
    const dx=speed>.05?s.vx/scale/speed:0,dz=speed>.05?s.vz/scale/speed:-1
    const reach=Math.min(mix(.33,.2,s.low),.09+.062*speed)
    s.phase+=dt*Math.PI*speed/(2*reach)*.86
    // Hips turn towards the way of running, the chest keeps the aim.
    const lead=dz>.25?Math.atan2(dx,Math.abs(dz)):-Math.atan2(dx,Math.max(.25,-dz))
    s.lead+=(clamp(lead,-.75,.75)*go-s.lead)*k
    const breath=still?0:Math.sin(s.time*2.3)*.006
    const joy=v.joy&&!still?Math.abs(Math.sin(s.time*6.2)):0
    const bounce=Math.abs(Math.sin(s.phase))*.032*run
    P.fill(0)
    const hy=mix(.725,.3,s.low)+bounce+breath-.05*run*(1-s.low)-.03*s.air+joy*.2
    const lean=mix(.1+.13*run*Math.max(0,-dz),.42,s.low)+.16*s.flinch
    P[0]=0;P[1]=hy*K;P[2]=(.02+.04*s.low)*K
    P[3]=-lean*.45;P[4]=s.lead*.8-.08;P[5]=-dx*.05*run
    P[6]=-lean*.3;P[7]=-s.lead*.35-.1
    P[9]=-lean*.25+v.pitch*.12;P[10]=-s.lead*.45-.22*(1-s.up*.8);P[11]=.05*Math.sin(s.phase)*run
    P[12]=v.pitch*.75-.03+.25*s.flinch;P[13]=.12*Math.sin(s.time*.9)*(1-go)*s.up;P[14]=.09*s.up*Math.sin(s.time*4)
    // The marker turns around the shoulder with the look.
    const chest=hy+.405*Math.cos(lean),front=-.32*Math.sin(lean)
    aim.set(.055,-.075,-.205+s.recoil*.035)
    e.set(v.pitch,0,0);q.setFromEuler(e)
    aim.applyQuaternion(q);aim.y+=chest;aim.z+=front
    aim.x+=.008*Math.sin(s.phase)*run;aim.y+=.012*Math.sin(s.phase*2)*run
    free.set(.27,chest+.35,-.06)
    grip.copy(aim).lerp(free,s.up)
    e.set(.95,-.75,.2);qa.setFromEuler(e);q.slerp(qa,s.up)
    marker.position.copy(grip);marker.quaternion.copy(q)
    fore.set(0,-.02,-.2).applyQuaternion(q).add(grip)
    const wave=still?0:Math.sin(s.time*9)*.07
    free.set(-.29+wave,chest+.36,-.04)
    fore.lerp(free,s.up)
    P[15]=fore.x*K;P[16]=fore.y*K;P[17]=fore.z*K;P[18]=-.6;P[19]=-1;P[20]=.15
    P[23]=grip.x*K;P[24]=grip.y*K;P[25]=grip.z*K;P[26]=.8;P[27]=-1;P[28]=.35
    for(let i=0;i<2;i++){
      const o=31+i*9,side=i?1:-1,a=s.phase+i*Math.PI,sw=Math.cos(a),lift=Math.max(0,Math.sin(a))
      // Standing: feet apart, the left one ahead. Crouching: the right knee goes down.
      let x=side*mix(.1,.125,s.low),z=mix(i?.1:-.08,i?.2:-.15,s.low)*(1-go*.8),y=0,pitch=i?-.85*s.low*(1-go*.5):0
      x+=dx*reach*sw*go;z+=dz*reach*sw*go
      y+=lift*(.05+.12*run)*go*(1-.5*s.low)
      pitch-=go*(1-s.low)*Math.max(0,Math.sin(a+.9))*.75*run
      y=mix(y,.14+(i?.05:.17),s.air)+joy*.2
      z=mix(z,i?.17:-.1,s.air);pitch=mix(pitch,i?-.9:-.25,s.air)
      P[o]=x*K;P[o+1]=y*K;P[o+2]=z*K
      P[o+3]=s.lead*.8+side*-.14;P[o+4]=pitch
      P[o+6]=side*mix(.12,.32,s.low);P[o+7]=mix(0,i?-.5:.4,s.low);P[o+8]=0
    }
    apply(P)
    const shut=still?0:Math.max(s.flinch>.5?1:0,Math.max(0,1-Math.abs((s.time+data.name.length)%3.7-2.4)/.09))
    for(const eye of eyes)eye.morphTargetInfluences[0]=shut
    for(const lock of locks)lock.rotation.x=.14*Math.sin(s.phase)*run+.04*Math.sin(s.time*2)+.2*s.air
  }
  // ------------------------------------------------------------ paint marks
  const drops=[],at=V(),look=V()
  function mark(point,color){
    root.updateMatrixWorld(true)
    const upper=point.y-root.position.y>.62*(1-.45*s.low)*scale,m=mount(upper?'Chest':'Hips')
    at.copy(point);m.worldToLocal(at)
    // Move the point to the surface of the clothes.
    const a=Math.atan2(at.x/.2,at.z/.168)
    at.set(Math.sin(a)*(upper?.203:.178),clamp(at.y,upper?-.09:-.1,upper?.13:.02),Math.cos(a)*(upper?.17:.15))
    const d=new T.Mesh(dropGeometry(),new T.MeshStandardMaterial({color,roughness:.28}))
    d.position.copy(at)
    d.quaternion.setFromUnitVectors(look.set(0,0,1),at.clone().set(at.x/.04,0,at.z/.029).normalize())
    d.rotateZ(Math.random()*6);d.scale.setScalar(.95+Math.random()*.35)
    m.add(d);drops.push(d)
    if(drops.length>7)wipe(1)
  }
  function wipe(n=drops.length){for(const d of drops.splice(0,n)){d.removeFromParent();d.material.dispose()}}
  function dispose(){
    wipe()
    root.removeFromParent()
    for(const o of owned)o.dispose()
    model.traverse(o=>o.skeleton?.dispose())
  }
  return {root,marker,head,update,mark,wipe,dispose,places,scale,
    kick(){s.recoil=1},flinch(){s.flinch=1}}
}
