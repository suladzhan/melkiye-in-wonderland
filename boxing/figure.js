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
// A curved label follows an elliptical torso. Front or back.
function label(map,w,h,rx,rz,front){
  const g=new T.PlaneGeometry(w,h,18,3),a=g.attributes.position
  for(let i=0;i<a.count;i++){
    const angle=a.getX(i)/rx
    a.setXYZ(i,Math.sin(angle)*rx,a.getY(i),Math.cos(angle)*rz)
  }
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map,transparent:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2}))
  if(front)mesh.rotation.y=Math.PI
  return mesh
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
  if(!referee){
    const kid=name==='Kid'
    const wide={Kid:.9,Lean:.93,Strong:1.08,Heavy:1.18}[name]
    const band=label(lettering(data.name.split(' ').at(-1),'','#ffffff'),.27*wide,.052,.186*wide,(name==='Heavy'?.2:.15)*wide,true)
    band.position.set(0,rest.bones.Spine.p.y-rest.bones.Hips.p.y-(kid?.018:.028),name==='Heavy'?-.02:-.004)
    mount('Hips').add(band)
    owned.push(band.material.map,band.material,band.geometry)
    if(kid){
      const back=label(lettering(data.name,String(data.year),'#ffffff'),.29,.18,.2,.176,false)
      back.position.set(0,.062,.006)
      mount('Chest').add(back)
      owned.push(back.material.map,back.material,back.geometry)
    }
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
  /** The first-person view uses slimmer gloves, so that the opponent stays visible. */
  const glove=gloves[0]?.scale.x
  function slim(on){for(const g of gloves)g.scale.setScalar(glove*(on?.76:1))}
  return {root,head,gloves,slim,apply,blink,dispose,places,frames,rest,size:rest.bones.Hips.p.y/.95,data}
}
export const REFEREE={name:'Судья',build:'Referee',skin:0xe8b08d,look:16}
