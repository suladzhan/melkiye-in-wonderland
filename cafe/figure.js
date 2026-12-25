import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import chefURL from '../assets/cafe/chef.web.glb?url'
import facesURL from '../assets/cafe/faces.web.glb?url'
import {loader} from '../scenery.js'
import {loadPlayers,familyHead} from '../football/players.js'
import {lettering,measure,print,skeleton} from '../skeleton.js'
import {childScale} from '../paintball/figure.js'

let bodies,faces
const rests=new Map()
export async function loadPeople(){
  const [a,b]=await Promise.all([bodies||loader.loadAsync(chefURL),faces||loader.loadAsync(facesURL),loadPlayers()])
  if(bodies)return
  bodies=a.scene;faces=b.scene
  bodies.updateMatrixWorld(true)
  for(const name of ['Chef','Boy','Girl','Man','Lady'])rests.set(name,measure(bodies.getObjectByName(name),name))
}
const V=()=>new T.Vector3()
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, ease=(dt,k)=>1-Math.exp(-dt*k)

// The order of faces matches tools/cafe_people.py.
export const LOOKS=[
  {body:'Boy',skin:0xf3c09d,top:0xffc23e,trim:0xff8a3e,bottom:0x3f6fd0,scale:1.02},
  {body:'Girl',skin:0xf0b893,top:0xff8fb4,trim:0xffffff,bottom:0xff8fb4,scale:1},
  {body:'Man',skin:0xe5a883,top:0x4f93e0,trim:0xffffff,bottom:0xc9a878,scale:1.06},
  {body:'Lady',skin:0xeab38f,top:0xf2b63a,trim:0xfff6df,bottom:0x35508f,scale:1.03},
  {body:'Man',skin:0xeab596,top:0x7f9f7a,trim:0xf4ead2,bottom:0x6a5a4a,scale:1},
  {body:'Lady',skin:0xefbf9f,top:0xb494dc,trim:0xffffff,bottom:0x6f4f8f,scale:.96},
  {body:'Lady',skin:0xd99a70,top:0xe0474f,trim:0xffd9a0,bottom:0x39324a,scale:1.05},
  {body:'Man',skin:0xa86c49,top:0xf08a3c,trim:0xfff0d8,bottom:0x3d4660,scale:1.07},
  {body:'Girl',skin:0xf6c7a8,top:0x6fc47f,trim:0xffffff,bottom:0x6fc47f,scale:.97},
  {body:'Boy',skin:0xc98a62,top:0xef5a4a,trim:0x2f7fe0,bottom:0x4a5470,scale:.98},
  {body:'Lady',skin:0xe3ab85,top:0x5fb8b2,trim:0xdff3ef,bottom:0x2f6f78,scale:1.03},
  {body:'Man',skin:0x7c4a33,top:0x8f6fe0,trim:0xffffff,bottom:0x47506a,scale:1.09}
]
const SKIN=[0xf6b993,0xf3bb97,0xf3bb97,0xe8ac85,0xe5a37d,0xf5b894,0xf3bb97,0xf0bb9a]

function build(name,tints){
  const root=new T.Group(),owned=[],model=clone(bodies.getObjectByName(name)),rest=rests.get(name)
  model.position.set(0,0,0)
  root.add(model)
  model.traverse(n=>{
    if(!n.isMesh)return
    n.frustumCulled=false
    for(const part in tints)if(n.name.startsWith(name+part)){n.material=n.material.clone();n.material.color.set(tints[part]);owned.push(n.material)}
  })
  const rig=skeleton(model,name,rest)
  return {root,model,owned,rest,...rig,P:new Float32Array(49),K:.95/rest.bones.Hips.p.y,
    dispose(){root.removeFromParent();for(const o of owned)o.dispose();model.traverse(o=>o.skeleton?.dispose())}}
}
const hand=(P,i,K,p,px,py,pz,tilt=0)=>{const o=15+i*8;P[o]=p.x*K;P[o+1]=p.y*K;P[o+2]=p.z*K;P[o+3]=px;P[o+4]=py;P[o+5]=pz;P[o+7]=tilt}
function feet(P,K,phase,go,reach){
  for(let i=0;i<2;i++){
    const o=31+i*9,side=i?1:-1,a=phase+i*Math.PI,sw=Math.cos(a),lift=Math.max(0,Math.sin(a))
    P[o]=side*.095*K;P[o+1]=lift*.07*go*K;P[o+2]=(-.02-reach*sw*go)*K
    P[o+3]=side*-.16*(1-go*.6);P[o+4]=-go*Math.max(0,Math.sin(a+.9))*.5;P[o+6]=side*.12
  }
}
const blink=(time,seed)=>Math.max(0,1-Math.abs((time+seed)%3.7-2.4)/.09)

/** The young cook. The front of the body looks along -Z, as everywhere in the game. */
export function cook(data,color,detail=false){
  const f=build('Chef',{Skin:SKIN[data.head]??0xf3bb97,Apron:color}),{root,owned,rest,mount,apply,P,K}=f
  const head=familyHead(data.head,detail)
  head.position.set(0,.262,-.008)
  head.scale.multiplyScalar(detail?1.02:1.177)
  const hat=bodies.getObjectByName('Toque').clone()
  hat.position.set(0,detail?.35:.345,.004);hat.rotation.set(.1,0,-.05);hat.scale.setScalar(detail?1.05:1.13)
  hat.traverse(n=>{if(n.isMesh&&n.name.startsWith('ToqueTint')){n.material=n.material.clone();n.material.color.set(color);owned.push(n.material)}})
  mount('Head').add(head,hat)
  const eyes=[],locks=[]
  head.traverse(n=>{if(n.morphTargetInfluences)eyes.push(n);if(/^(Tail|Plait)/.test(n.name))locks.push(n)})
  // The name is part of the apron and of the back of the jacket.
  const label=(from,id,spec,text,sub,ink)=>{
    const cloth=f.model.getObjectByName(from),map=lettering(text,sub,ink)
    const m=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
    const mesh=new T.SkinnedMesh(print(bodies.getObjectByName(from),id,spec),m)
    mesh.position.copy(cloth.position);mesh.quaternion.copy(cloth.quaternion);mesh.scale.copy(cloth.scale)
    mesh.bind(cloth.skeleton,cloth.bindMatrix);mesh.frustumCulled=false
    cloth.parent.add(mesh);owned.push(map,m)
  }
  const y=rest.bones.Chest.p.y
  label('ChefApron','cafe-front',{y:y+.066,w:.3,h:.069,rx:.226,rz:.174,front:true},data.name,'','#ffffff')
  label('ChefCloth','cafe-back',{y:y+.045,w:.34,h:.212,rx:.215,rz:.165,front:false},data.name,String(data.year),new T.Color(color).lerp(new T.Color(0xffffff),.35).getStyle())
  const scale=childScale(data)
  root.scale.setScalar(scale)

  const s={time:Math.random()*9,phase:0,go:0,joy:0,sad:0,serve:0,lean:0,look:0,jobs:[],side:1}
  const l=V(),r=V(),to=V()
  /** The nearer hand goes to a point of the world and comes back. */
  function reach(point,time=.34){
    if(s.jobs.length>2)s.jobs.shift()
    root.updateMatrixWorld(true)
    to.copy(point);root.worldToLocal(to)
    s.side=to.x<-.03?0:to.x>.03?1:s.side
    s.jobs.push({point:point.clone(),t:0,time,side:s.side})
  }
  /** v: speed sideways, joy 0..1, sad 0..1, serve 0..1 with stretched arms. */
  function update(dt,v,still=false){
    s.time+=dt
    s.joy+=((v.joy||0)-s.joy)*ease(dt,9);s.sad+=((v.sad||0)-s.sad)*ease(dt,7);s.serve+=((v.serve||0)-s.serve)*ease(dt,14)
    s.go+=(clamp(Math.abs(v.speed||0)/1.2)-s.go)*ease(dt,12)
    s.phase+=dt*9*clamp(Math.abs(v.speed||0)/2,.0,1.6)
    const quiet=still?0:1,breath=Math.sin(s.time*2.2)*.006*quiet,hop=Math.abs(Math.sin(s.time*6.4))*.075*s.joy*quiet
    const busy=quiet*(1-s.joy)*(1-s.serve)
    P.fill(0)
    const hy=.725+breath+hop+.012*Math.abs(Math.sin(s.phase))*s.go
    // Both hands rest at the edge of the table and are never quite still.
    l.set(-.185+.012*Math.sin(s.time*1.7)*busy,.9+.012*Math.sin(s.time*2.6)*busy,-.27)
    r.set(.185+.012*Math.sin(s.time*1.5+1)*busy,.9+.012*Math.sin(s.time*2.3+2)*busy,-.27)
    let turn=0,lean=.05
    const job=s.jobs[0]
    if(job){
      job.t+=dt
      const q=Math.sin(Math.PI*clamp(job.t/job.time))
      to.copy(job.point);root.worldToLocal(to)
      // No further than the arm can go.
      to.x=clamp(to.x,-.5,.5);to.y=clamp(to.y,.86,1.3);to.z=clamp(to.z,-.56,-.24)
      const h=job.side?r:l;h.lerp(to,q);h.y+=.03*q
      turn=-clamp(to.x,-.4,.4)*.5*q;lean+=.1*q
      s.look+=(clamp(to.x*1.2,-.5,.5)-s.look)*ease(dt,14)
      if(job.t>=job.time)s.jobs.shift()
    }else s.look+=(.16*Math.sin(s.time*.55)*quiet-s.look)*ease(dt,3)
    if(s.serve>.01){to.set(-.13,1.0,-.44);l.lerp(to,s.serve);to.set(.13,1.0,-.44);r.lerp(to,s.serve);lean=mix(lean,.12,s.serve)}
    if(s.joy>.01){const w=.05*Math.sin(s.time*9)*quiet;to.set(-.3+w,1.5+hop,-.09);l.lerp(to,s.joy);to.set(.3+w,1.5+hop,-.09);r.lerp(to,s.joy)}
    if(s.sad>.01){to.set(-.07,1.27,-.2);l.lerp(to,s.sad);to.set(.07,1.27,-.2);r.lerp(to,s.sad)}
    s.lean+=(lean-s.lean)*ease(dt,16)
    P[1]=hy*K;P[2]=.01*K
    P[3]=-s.lean*.6;P[4]=turn*.3;P[5]=.03*Math.sin(s.phase)*s.go
    P[6]=-s.lean*.3;P[7]=turn*.4;P[9]=-s.lean*.3+.06*s.joy;P[10]=turn*.4
    P[12]=-.1*(1-s.joy)-.16*s.sad+.1*s.joy;P[13]=-s.look+.16*Math.sin(s.time*5)*s.sad*quiet;P[14]=.07*Math.sin(s.time*6.4)*s.joy*quiet
    hand(P,0,K,l,-1,-.55-.3*s.serve,.35,s.sad*.3);hand(P,1,K,r,1,-.55-.3*s.serve,.35,s.sad*.3)
    feet(P,K,s.phase,s.go,.1)
    for(const o of [32,41])P[o]+=hop*K
    apply(P)
    const shut=still?0:Math.max(blink(s.time,data.name.length),s.sad*.35)
    for(const e of eyes)e.morphTargetInfluences[0]=shut
    for(const t of locks)t.rotation.x=.05*Math.sin(s.time*2)+.12*Math.sin(s.phase)*s.go
  }
  return {...f,head,hat,update,reach,scale,get busy(){return s.jobs.length>0}}
}

/** A guest. mood: wait, happy, cross. */
export function visitor(look){
  const o=LOOKS[look],f=build(o.body,{Skin:o.skin,Top:o.top,Trim:o.trim,Bottom:o.bottom}),{root,mount,apply,P,K,rest}=f
  const head=faces.getObjectByName('Rival'+look).clone()
  const child=o.body==='Boy'||o.body==='Girl',u=rest.bones.Hips.p.y/.735
  head.position.set(0,child?.0:.004,0)
  head.scale.setScalar(child?1.24:1.2)
  mount('Head').add(head)
  const eyes=[],moods=[]
  head.traverse(n=>{if(!n.morphTargetInfluences)return;(/^Eyes/.test(n.name)?eyes:moods).push(n)})
  const at=name=>moods[0]?.morphTargetDictionary?.[name]??['Happy','Sad','Cross'].indexOf(name)
  const HAPPY=at('Happy'),SAD=at('Sad'),CROSS=at('Cross')
  root.scale.setScalar(o.scale)
  const s={time:look*1.37,phase:0,go:0,happy:0,sad:0,cross:0,look:0}
  const l=V(),r=V(),to=V()
  /** v: speed, happy 0..1, sad 0..1, cross 0..1, look: turn of the head. */
  function update(dt,v,still=false){
    s.time+=dt
    for(const k of ['happy','sad','cross'])s[k]+=((v[k]||0)-s[k])*ease(dt,8)
    s.go+=(clamp((v.speed||0)/1.2)-s.go)*ease(dt,10);s.look+=((v.look||0)-s.look)*ease(dt,5)
    s.phase+=dt*(v.speed||0)*4.6
    const q=still?0:1,hop=Math.abs(Math.sin(s.time*6))*.05*s.happy*(1-s.go)*q,sway=Math.sin(s.time*1.3)*q
    P.fill(0)
    const swing=Math.sin(s.phase)*.13*s.go
    l.set(-.25,.72,-.04+swing).multiplyScalar(u);r.set(.25,.72,-.04-swing).multiplyScalar(u)
    if(s.sad>.01){
      // Fingers drum on the counter.
      const t=Math.max(0,Math.sin(s.time*9))*.03*q
      to.set(.17*u,1.03+t,-.3);r.lerp(to,s.sad*(1-s.go))
    }
    if(s.cross>.01){to.set(-.2,.8,-.02).multiplyScalar(u);l.lerp(to,s.cross*(1-s.go));to.set(.2,.8,-.02).multiplyScalar(u);r.lerp(to,s.cross*(1-s.go))}
    if(s.happy>.01){const w=.05*Math.sin(s.time*10)*q,h=s.go>.5?.25:1;to.set(-.31+w,1.42,-.1).multiplyScalar(u);l.lerp(to,s.happy*h*(1-s.go));to.set(.31+w,1.42,-.1).multiplyScalar(u);r.lerp(to,s.happy)}
    P[1]=(.725*u+hop+.014*Math.abs(Math.sin(s.phase))*s.go+.004*Math.sin(s.time*2.1)*q)*K
    P[3]=-.05*s.go-.09*s.cross;P[5]=.02*sway*(1-s.go);P[8]=-.02*sway;P[10]=.1*Math.sin(s.phase)*s.go
    P[12]=-.06*s.sad-.02;P[13]=s.look+.12*Math.sin(s.time*.7)*q*(1-s.cross)*(1-s.go)+.14*Math.sin(s.time*7)*s.cross*q*(1-s.go);P[14]=.05*Math.sin(s.time*6)*s.happy*q
    hand(P,0,K,l,-1,-.4,.5);hand(P,1,K,r,1,-.4,.5)
    feet(P,K,s.phase,s.go,.16)
    for(const o of [32,41])P[o]+=hop*K
    apply(P)
    const shut=still?0:blink(s.time,look)
    for(const e of eyes)e.morphTargetInfluences[0]=shut
    for(const m of moods){m.morphTargetInfluences[HAPPY]=Math.max(.25*(1-s.sad)*(1-s.cross),s.happy);m.morphTargetInfluences[SAD]=s.sad*(1-s.cross)*(1-s.happy);m.morphTargetInfluences[CROSS]=s.cross*(1-s.happy)}
  }
  return {...f,head,update,scale:o.scale,child}
}
