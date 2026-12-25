import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import bodiesURL from '../assets/boxers.web.glb?url'
import rivalsURL from '../assets/rivals.web.glb?url'
import {loader} from '../scenery.js'
import {portraitHead} from '../cast.js'
import {lettering,measure,print,skeleton} from '../skeleton.js'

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
  let head
  const {nodes,places,frames,mount,apply}=skeleton(model,name,rest)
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
