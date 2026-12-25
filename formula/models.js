import * as T from 'three'
import {loader} from '../scenery.js'

const urls=import.meta.glob('../assets/formula/*',{eager:true,query:'?url',import:'default'})
const models=new Map()
const textures=new T.TextureLoader()
export function model(name){
  if(!models.has(name)){
    const url=urls['../assets/formula/'+name+'.glb']
    models.set(name,loader.loadAsync(url).then(g=>g.scene).catch(e=>{models.delete(name);throw e}))
  }
  return models.get(name)
}
async function texture(name){
  const tex=await textures.loadAsync(urls['../assets/formula/'+name+'.webp'])
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=4
  return tex
}
export async function loadCourse(config,status){
  const trees={park:['scots-pine','olive-tree'],sand:['rock-outcrop'],city:['office-tower'],
    ridge:['norway-spruce','rock-outcrop']}[config.terrain]
  const names=['player','rival','grandstand','pit-garage','start-gantry','track-footbridge','marshal-post','floodlight-mast',...trees]
  const resources={trees},images=['asphalt','field',config.sky]
  let count=0
  const results=await Promise.allSettled([...names,...images].map(async name=>{
    resources[name]=await (images.includes(name)?texture(name):model(name))
    status(++count,names.length+images.length)
  }))
  const failure=results.find(r=>r.status==='rejected')
  if(failure){
    for(const key of images)resources[key]?.dispose()
    throw failure.reason
  }
  return resources
}

export function paintCar(source,driver){
  const car=source.clone()
  const finishes=new Map()
  car.traverse(o=>{
    if(!o.isMesh)return
    const mat=o.material
    if(!/^(paint_primary|paint_accent|helmet|suit)/.test(mat.name))return
    if(!finishes.has(mat)){
      const paint=mat.clone()
      paint.color.set(driver.color)
      if(mat.name.startsWith('paint_accent'))paint.color.lerp(new T.Color(0xffffff),.39)
      finishes.set(mat,paint)
    }
    o.material=finishes.get(mat)
  })
  return {car,dispose:()=>finishes.forEach(mat=>mat.dispose())}
}

// The distant cars use one vertex-painted body and four independently rolling wheels.
// Bake their quantized GLB node transforms once, leaving the wheel pivots intact.
function bake(group){
  const pos=[],normal=[],color=[],v=new T.Vector3(),rgb=new T.Color()
  group.updateWorldMatrix(true,true)
  const inverse=group.matrixWorld.clone().invert()
  group.traverse(o=>{
    if(!o.isMesh)return
    const m=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)
    const n=new T.Matrix3().getNormalMatrix(m)
    const {index,attributes:a}=o.geometry
    rgb.copy(o.material.color)
    if(o.material.map)rgb.set(0x262b32)
    for(let i=0;i<(index?.count??a.position.count);i++){
      const j=index?index.getX(i):i
      v.fromBufferAttribute(a.position,j).applyMatrix4(m)
      pos.push(v.x,v.y,v.z)
      v.fromBufferAttribute(a.normal,j).applyNormalMatrix(n)
      normal.push(v.x,v.y,v.z)
      color.push(rgb.r,rgb.g,rgb.b)
    }
  })
  const g=new T.BufferGeometry()
  for(const [name,values] of Object.entries({position:pos,normal,color}))g.setAttribute(name,new T.Float32BufferAttribute(values,3))
  return g
}

export function carModel(source,driver,player,shadow){
  const {car,dispose}=paintCar(source,driver)
  const wheels=['FL','FR','RL','RR'].map(k=>car.getObjectByName('wheel_'+k))
  const owned=[]
  if(!player){
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48})
    owned.push(mat)
    for(const w of wheels){
      const g=bake(w)
      owned.push(g)
      w.clear().add(new T.Mesh(g,mat))
      w.removeFromParent()
    }
    const g=bake(car)
    owned.push(g)
    car.clear().add(new T.Mesh(g,mat),...wheels)
  }
  car.add(shadow.clone())
  function place(c,p){
    car.position.set(p.x,p.y+.037,p.z)
    car.rotation.set(-Math.atan(p.grade),Math.atan2(p.fx,p.fz)-c.heading,0,'YXZ')
    for(let i=0;i<wheels.length;i++){
      wheels[i].rotation.set(i%2?-c.spin:c.spin,(i%2?Math.PI:0)-(i<2?c.steer*.28:0),0,'YXZ')
    }
  }
  return {car,place,dispose(){dispose();for(const item of owned)item.dispose()}}
}

export function drawing(width,height,paint){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  paint(canvas.getContext('2d'),width,height)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function reflection(sky){
  const map=drawing(512,256,(ctx,w,h)=>ctx.drawImage(sky.image,0,0,w,h))
  map.mapping=T.EquirectangularReflectionMapping
  return map
}
