import * as THREE from 'three'
import {batchSolids} from './rendering.js'

const milk=0xfff8d2, honey=0xffb716, amber=0xb74503, violet=0x502497
const path=points=>new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)))
function star(n,r){
  return path(Array.from({length:n*2},(_,i)=>{
    const a=i*Math.PI/n, d=i%2?r:1
    return [Math.sin(a)*d,Math.cos(a)*d]
  }))
}
function heart(){
  const h=new THREE.Shape()
  h.moveTo(0,.47)
  h.bezierCurveTo(-.45,1.16,-1.4,.55,-.78,-.22)
  h.quadraticCurveTo(-.48,-.6,0,-.91)
  h.quadraticCurveTo(.48,-.6,.78,-.22)
  h.bezierCurveTo(1.4,.55,.45,1.16,0,.47)
  return h
}

// Stack bevelled inlays along +Z, facing the chase camera.
function token(id){
  const group=new THREE.Group()
  function add(geometry,color,x,y,z){
    const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color}))
    m.position.set(x,y,z)
    group.add(m)
    return m
  }
  function layer(shape,color,size,z,x=0,y=0){
    const g=new THREE.ExtrudeGeometry(shape,{depth:.12,bevelSize:.043,bevelThickness:.06,bevelSegments:2,curveSegments:8})
    const mesh=add(g,color,x,y,z)
    mesh.scale.set(size,size,size)
    return mesh
  }
  function gem(x,y,z,w,h,d,color){
    const m=add(new THREE.SphereGeometry(1,12,7),color,x,y,z)
    m.scale.set(w,h,d)
    return m
  }
  function enamel(shape,edge,trim,center){
    layer(shape,edge,1,-.17)
    layer(shape,trim,.91,.015)
    layer(shape,center,.71,.18)
  }
  switch(id){
    case 'muhammad':
      enamel(star(5,.56),amber,milk,honey)
      gem(0,0,.32,.25,.25,.095,0xff6308)
      layer(star(4,.31),milk,.14,.42)
      break
    case 'aklima':
      for(const s of [-1,1]){
        const wrap=path([[s*.35,0],[s*.99,.45],[s*.91,0],[s*.99,-.45]])
        layer(wrap,violet,1,-.15)
        layer(wrap,0x11e6ec,.78,.05,s*.12)
        gem(s*.51,0,.12,.079,.23,.13,honey)
      }
      gem(0,0,0,.57,.57,.36,0xa50a60)
      gem(0,0,.1,.51,.51,.34,milk)
      for(let i=0;i<5;i++){
        const stripe=new THREE.Shape()
        stripe.moveTo(0,0)
        stripe.quadraticCurveTo(.25,.28,.48,0)
        stripe.absarc(0,0,.48,0,Math.PI/5,false)
        stripe.quadraticCurveTo(.02,.39,0,0)
        layer(stripe,0xff1965,.92,.405).rotation.z=i*2*Math.PI/5
      }
      gem(0,0,.41,.46,.46,.035,milk)
      break
    case 'anisa':
      enamel(heart(),0xaa1362,milk,0xff2168)
      layer(heart(),0xff689b,.48,.312)
      gem(-.32,.31,.42,.078,.14,.035,0xffffff).rotation.z=-.65
      break
    case 'osman':
      for(const s of [-1,1]){
        for(let i=0;i<3;i++){
          const x=s*(.72-.105*i),y=.17-.186*i
          gem(x,y,0,.406-.055*i,.108,.102,honey).rotation.z=s*.5
          gem(x,y+.025,.066,.36-.055*i,.072,.057,milk).rotation.z=s*.5
        }
      }
      enamel(path([[0,.97],[.53,.18],[0,-.96],[-.53,.18]]),violet,0x95faff,0x1673fb)
      layer(star(4,.28),0xf4ffff,.34,.32).scale.x=.19
      break
    case 'arslan_abdulla':
      enamel(path([[.05,1],[.65,1],[.13,.23],[.6,.23],[-.45,-1],[-.17,-.09],[-.62,-.09]]),0xab3207,0xff8711,0xffef26)
      layer(star(4,.26),milk,.135,.33,.14,.62)
      break
    default: throw Error('Unknown collectible '+id)
  }
  batchSolids(group)
  const mesh=group.children[0]
  mesh.material.roughness=.31
  mesh.material.toneMapped=false
  mesh.geometry.scale(.415,.415,.415)
  mesh.userData.shared=true
  return group
}

// Reuse the game renderer and the exact same geometry for each score icon.
export function prepareCollectibles(renderer,characters){
  const scene=new THREE.Scene()
  const camera=new THREE.OrthographicCamera(-.51,.51,.51,-.51,.1,6)
  camera.position.z=3
  const key=new THREE.DirectionalLight(0xfffaf2,2.25)
  key.position.set(-3,5,5)
  scene.add(key,new THREE.AmbientLight(0xffffff,1.79))
  renderer.setSize(86,86,false)
  for(const c of characters){
    const model=token(c.id)
    scene.add(model)
    renderer.render(scene,camera)
    c.collect.icon=renderer.domElement.toDataURL()
    c.collect.model=model
    scene.remove(model)
  }
  renderer.setSize(innerWidth,innerHeight)
}

// Reuse one draw call across overlapping bursts, including a full five-item row.
export function createPickupSparks(scene){
  const slots=Array.from({length:64},()=>({origin:new THREE.Vector3(),velocity:new THREE.Vector3(),life:0}))
  const mesh=new THREE.InstancedMesh(
    new THREE.ShapeGeometry(star(4,.32)),
    new THREE.MeshBasicMaterial({toneMapped:false}),
    slots.length
  )
  mesh.userData.shared=true
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.count=0
  mesh.visible=false
  scene.add(mesh)
  const spark=new THREE.Object3D()
  const color=new THREE.Color()
  let next=0
  return {
    emit(position,tint){
      mesh.visible=true
      for(let i=0;i<7;i++){
        const p=slots[next]
        next=(next+1)%slots.length
        const angle=i*2*Math.PI/7+Math.random()*.6
        p.origin.copy(position)
        p.velocity.set(Math.cos(angle)*3.1,3.1+Math.sin(angle)*2,Math.random()*2)
        p.color=i%3===0?milk:tint
        p.life=p.duration=.4+Math.random()*.2
      }
    },
    update(dt){
      if(!mesh.visible)return
      mesh.count=0
      for(const p of slots){
        if(p.life<=0)continue
        p.life=Math.max(0,p.life-dt)
        if(!p.life)continue
        const age=p.duration-p.life
        spark.position.copy(p.origin).addScaledVector(p.velocity,age)
        spark.position.y-=4*age*age
        spark.rotation.set(-.32,0,age*5)
        spark.scale.setScalar(.145*Math.sin(Math.PI*age/p.duration))
        spark.updateMatrix()
        mesh.setMatrixAt(mesh.count,spark.matrix)
        mesh.setColorAt(mesh.count,color.setHex(p.color))
        mesh.count++
      }
      mesh.visible=mesh.count>0
      if(mesh.visible){
        mesh.instanceMatrix.needsUpdate=true
        mesh.instanceColor.needsUpdate=true
      }
    },
    clear(){
      mesh.visible=false
      mesh.count=0
      for(const p of slots)p.life=0
    }
  }
}
