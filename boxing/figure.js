import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import bodiesURL from '../assets/boxers.web.glb?url'
import rivalsURL from '../assets/rivals.web.glb?url'
import {loader} from '../scenery.js'
import {portraitHead} from '../cast.js'

// Skinned bodies are posed procedurally. Every bone has a canonical frame whose
// limb hangs down along -Y and whose front is -Z, so one solver serves all builds.
let bodies,rivals
const rests=new Map()
export async function loadFigures(){
  if(bodies)return
  const [a,b]=await Promise.all([loader.loadAsync(bodiesURL),loader.loadAsync(rivalsURL)])
  bodies=a.scene
  rivals=b.scene
  bodies.updateMatrixWorld(true)
  for(const name of ['Kid','Lean','Strong','Heavy','Referee'])rests.set(name,measure(bodies.getObjectByName(name),name))
}
const CHAIN=[['Hips',null,'Spine'],['Spine','Hips','Chest'],['Chest','Spine','Neck'],['Neck','Chest','Head'],['Head','Neck',null]]
for(const t of 'LR')CHAIN.push(['UpperArm'+t,'Chest','Forearm'+t],['Forearm'+t,'UpperArm'+t,'Hand'+t],['Hand'+t,'Forearm'+t,null],
  ['Thigh'+t,'Hips','Shin'+t],['Shin'+t,'Thigh'+t,'Foot'+t],['Foot'+t,'Shin'+t,null])
const DOWN=new T.Vector3(0,-1,0)
function measure(root,name){
  const inverse=root.matrixWorld.clone().invert()
  const bones={}
  for(const [id] of CHAIN){
    const node=root.getObjectByName(name+'_'+id)
    const m=new T.Matrix4().multiplyMatrices(inverse,node.matrixWorld)
    const p=new T.Vector3(),q=new T.Quaternion()
    m.decompose(p,q,new T.Vector3())
    bones[id]={p,q}
  }
  for(const [id,parent,end] of CHAIN){
    const b=bones[id]
    b.frame=new T.Quaternion()
    if(/Arm|arm/.test(id))b.frame.setFromUnitVectors(DOWN,bones[end].p.clone().sub(b.p).normalize())
    if(id.startsWith('Hand'))b.frame.copy(bones['Forearm'+id.at(-1)].frame)
    b.offset=b.frame.clone().invert().multiply(b.q)
    b.local=parent?b.p.clone().sub(bones[parent].p).applyQuaternion(bones[parent].frame.clone().invert()):b.p.clone()
  }
  const length=(a,b)=>bones[a].p.distanceTo(bones[b].p)
  return {bones,upper:length('UpperArmL','ForearmL'),fore:length('ForearmL','HandL'),thigh:length('ThighL','ShinL'),shin:length('ShinL','FootL')}
}

function lettering(text,sub,color){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=sub?320:112
  const c=canvas.getContext('2d')
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
  const line=(t,y,size)=>{
    c.font='900 '+size+'px Nunito, sans-serif'
    c.lineWidth=size*.13;c.strokeStyle='#0c1530';c.strokeText(t,256,y,490)
    c.fillStyle=color;c.fillText(t,256,y,490)
  }
  line(text.toUpperCase(),sub?92:58,sub?104:80)
  if(sub)line(sub,226,132)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
// A label is cut out of the garment itself, so it bends with the cloth. y is the height
// of its centre in the rest pose, rx and rz are the radii of the torso there.
const prints=new Map()
function print(mesh,id,{y,w,h,rx,rz,front}){
  if(prints.has(id))return prints.get(id)
  const from=mesh.geometry,n=from.attributes.position.count,p=new T.Vector3()
  const uv=new Float32Array(n*2),side=new Int8Array(n),index=[]
  for(let i=0;i<n;i++){
    mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld)
    p.x-=mesh.parent.getWorldPosition(line).x
    const s=front?-1:1
    side[i]=p.z*s>.02?1:0
    uv[i*2]=.5+s*Math.atan2(p.x/rx,p.z*s/rz)*rx/w
    uv[i*2+1]=.5+(p.y-y)/h
  }
  const of=from.index?i=>from.index.getX(i):i=>i
  for(let i=0;i<(from.index?from.index.count:n);i+=3){
    const t=[of(i),of(i+1),of(i+2)]
    if(!t.every(k=>side[k]))continue
    const u=t.map(k=>uv[k*2]),v=t.map(k=>uv[k*2+1])
    if(Math.max(...u)>0&&Math.min(...u)<1&&Math.max(...v)>0&&Math.min(...v)<1)index.push(...t)
  }
  const g=new T.BufferGeometry()
  for(const k of ['position','normal','skinIndex','skinWeight'])g.setAttribute(k,from.attributes[k])
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setIndex(index)
  prints.set(id,g)
  return g
}

const V=()=>new T.Vector3(),Q=()=>new T.Quaternion()
const m4=new T.Matrix4(),e1=new T.Euler(),x=V(),y=V(),z=V(),line=V(),bend=V(),t1=V(),t2=V(),q1=Q()

export function boxerFigure(data,{referee=false}={}){
  const name=data.build,rest=rests.get(name)
  const root=new T.Group()
  const model=clone(bodies.getObjectByName(name))
  model.position.set(0,0,0)
  root.add(model)
  const owned=[]
  const dye=(node,color,rough)=>{
    node.material=node.material.clone()
    node.material.color.set(color)
    if(rough)node.material.roughness=rough
    owned.push(node.material)
  }
  const tints={Skin:data.skin,Shorts:data.shorts,Trim:data.trim,Vest:data.vest,Piping:data.trim}
  model.traverse(n=>{
    if(!n.isMesh)return
    n.castShadow=n.receiveShadow=true
    n.frustumCulled=false
    const part=n.name.slice(name.length)
    if(part in tints&&!(referee&&part!=='Skin'))dye(n,tints[part],part==='Skin'?.5:0)
  })
  const nodes={},frames={},places={},mounts={}
  for(const [id] of CHAIN){
    nodes[id]=model.getObjectByName(name+'_'+id)
    frames[id]=Q();places[id]=V()
  }
  const mount=id=>{
    if(mounts[id])return mounts[id]
    const g=new T.Group()
    g.quaternion.copy(rest.bones[id].offset).invert()
    nodes[id].add(g)
    return mounts[id]=g
  }
  let head
  if(data.head!==undefined){
    head=portraitHead(data.head)
    head.position.set(0,.262,-.008)
    head.scale.multiplyScalar(1.02)
  }else{
    head=rivals.getObjectByName('Rival'+data.look).clone()
    head.position.set(0,0,0)
  }
  head.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=false}})
  mount('Head').add(head)
  const eyes=[]
  head.traverse(n=>{if(n.morphTargetInfluences)eyes.push(n)})
  const gloves=[]
  if(!referee)for(const t of 'LR'){
    const g=bodies.getObjectByName('Glove'+t).clone()
    g.position.set(0,.012,0)
    g.scale.setScalar(name==='Kid'?.96:1.08)
    g.traverse(n=>{
      if(!n.isMesh)return
      n.castShadow=true
      if(n.name.startsWith('Leather'))dye(n,data.gloves,.34)
    })
    mount('Hand'+t).add(g)
    gloves.push(g)
  }
  // Names on the belt and on the back of the young fighters' tops.
  const wear=(part,texture,spec)=>{
    const cloth=model.getObjectByName(name+part)
    const material=new T.MeshStandardMaterial({map:texture,transparent:true,depthWrite:false,roughness:.75,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
    const mesh=new T.SkinnedMesh(print(bodies.getObjectByName(name+part),name+part,spec),material)
    mesh.name=name+'Print'
    mesh.position.copy(cloth.position);mesh.quaternion.copy(cloth.quaternion);mesh.scale.copy(cloth.scale)
    mesh.bind(cloth.skeleton,cloth.bindMatrix)
    mesh.frustumCulled=false;mesh.receiveShadow=true
    cloth.parent.add(mesh)
    owned.push(texture,material)
  }
  if(!referee){
    const kid=name==='Kid',{Spine,Chest}=rest.bones
    const wide={Kid:.9,Lean:.93,Strong:1.08,Heavy:1.18}[name]
    wear('Trim',lettering(data.name.split(' ').at(-1),'','#ffffff'),
      {y:Spine.p.y-(kid?.018:.028),w:.27*wide,h:.056,rx:.186*wide,rz:(name==='Heavy'?.2:.15)*wide,front:true})
    if(kid)wear('Vest',lettering(data.name,String(data.year),'#ffffff'),{y:Chest.p.y+.062,w:.3,h:.19,rx:.2,rz:.176,front:false})
  }

  // ---------------------------------------------------------------- solver
  const set=(id,parent,q)=>{
    // Position from the parent frame, then the bone's own local rotation.
    if(parent)places[id].copy(rest.bones[id].local).applyQuaternion(frames[parent]).add(places[parent])
    frames[id].copy(q)
    const node=nodes[id]
    q1.copy(q).multiply(rest.bones[id].offset)
    if(parent){
      q2.copy(frames[parent]).multiply(rest.bones[parent].offset).invert()
      node.quaternion.copy(q2).multiply(q1)
    }else{
      node.quaternion.copy(q1)
      node.position.copy(places[id])
    }
  }
  const q2=Q(),q3=Q(),a1=Q(),a2=Q()
  function basis(out,down,hinge){
    y.copy(down).negate()
    x.copy(hinge).addScaledVector(y,-hinge.dot(y)).normalize()
    z.crossVectors(x,y)
    return out.setFromRotationMatrix(m4.makeBasis(x,y,z))
  }
  // Two-bone inverse kinematics. The pole tells an elbow or a knee where to point.
  function limb(a,b,c,parent,target,pole,l1,l2,knee,twist,tipFrame){
    places[a].copy(rest.bones[a].local).applyQuaternion(frames[parent]).add(places[parent])
    line.copy(target).sub(places[a])
    let d=line.length()
    line.divideScalar(d||1)
    d=Math.min(d,(l1+l2)*.9985)
    const cos=T.MathUtils.clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)
    bend.copy(pole).addScaledVector(line,-pole.dot(line))
    if(bend.lengthSq()<1e-5)bend.set(0,-1,0).addScaledVector(line,line.y)
    bend.normalize()
    t1.copy(line).multiplyScalar(cos).addScaledVector(bend,Math.sqrt(1-cos*cos)).normalize()
    t2.copy(line).multiplyScalar(d).addScaledVector(t1,-l1).normalize()
    const hinge=knee?V1.crossVectors(line,bend):V1.crossVectors(bend,line)
    basis(a1,t1,hinge)
    set(a,parent,a1)
    basis(a2,t2,hinge)
    if(twist)a2.multiply(q3.setFromAxisAngle(DOWN,twist))
    set(b,a,a2)
    set(c,b,tipFrame||a2)
  }
  const V1=V()
  const hand=V(),pole=V(),foot=V(),tip=Q()
  const euler=(out,P,at)=>out.setFromEuler(e1.set(P[at],P[at+1],P[at+2],'YXZ'))
  const h=Q(),s=Q(),c=Q(),n=Q(),k=Q()

  /** P is a flat pose, normalised to an adult with hips at .95 m. See poses.js. */
  function apply(P){
    const size=rest.bones.Hips.p.y/.95
    places.Hips.set(P[0],P[1],P[2]).multiplyScalar(size)
    euler(h,P,3)
    set('Hips',null,h)
    s.copy(h).multiply(euler(q3,P,6));set('Spine','Hips',s)
    c.copy(s).multiply(euler(q3,P,9));set('Chest','Spine',c)
    // The head keeps its own aim in root space, regardless of the torso twist.
    euler(k,P,12)
    n.copy(c).slerp(k,.5);set('Neck','Chest',n)
    set('Head','Neck',k)
    for(const [i,t] of ['L','R'].entries()){
      const H=15+i*8,F=31+i*9
      hand.set(P[H],P[H+1],P[H+2]).multiplyScalar(size)
      pole.set(P[H+3],P[H+4],P[H+5])
      limb('UpperArm'+t,'Forearm'+t,'Hand'+t,'Chest',hand,pole,rest.upper,rest.fore,false,P[H+6],null)
      if(P[H+7]){
        tip.copy(frames['Hand'+t]).multiply(q3.setFromAxisAngle(t1.set(1,0,0),P[H+7]))
        set('Hand'+t,'Forearm'+t,tip)
      }
      // Foot height is its sole. The ball stays down when the heel lifts.
      const yaw=P[F+3],pitch=P[F+4],pivot=pitch<0?-.12:.05
      e1.set(pitch,yaw,P[F+5],'YXZ');tip.setFromEuler(e1)
      foot.set(0,rest.bones.FootL.p.y,-pivot*size).applyQuaternion(tip)
      foot.x+=P[F]*size+Math.sin(yaw)*pivot*size
      foot.y+=P[F+1]*size
      foot.z+=P[F+2]*size+Math.cos(yaw)*pivot*size
      pole.set(P[F+6]-Math.sin(yaw)*.7,P[F+7],P[F+8]-Math.cos(yaw)*.7)
      limb('Thigh'+t,'Shin'+t,'Foot'+t,'Hips',foot,pole,rest.thigh,rest.shin,true,0,tip)
    }
  }
  function blink(time,shut=0){
    const v=Math.max(shut,Math.max(0,1-Math.abs((time+data.name.length)%3.7-2.4)/.09))
    for(const e of eyes)e.morphTargetInfluences[0]=v
  }
  function dispose(){
    root.removeFromParent()
    for(const o of owned)o.dispose()
    model.traverse(o=>o.skeleton?.dispose())
  }
  return {root,head,gloves,apply,blink,dispose,places,frames,rest,size:rest.bones.Hips.p.y/.95,data}
}
export const REFEREE={name:'Судья',build:'Referee',skin:0xe8b08d,look:16}
