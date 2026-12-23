import {bindBody,releaseBody} from './skinning.js'
import {batchSolids} from './rendering.js'
import * as THREE from 'three'
import { loader } from './scenery.js'
import castURL from './assets/cast.web.glb?url'

const cast = new Map()
export async function loadCast() {
  const {scene} = await loader.loadAsync(castURL)
  for (const model of scene.children) {
    model.position.set(0,0,0)
    model.traverse(o=>{
      if(o.material?.map){
        o.material.map.anisotropy=4
        if(o.name.startsWith('Portrait')){
          o.material=new THREE.MeshBasicMaterial({map:o.material.map,toneMapped:false})
        }
      }
    })
    const groups=[]
    model.traverse(node=>{if(!node.isMesh)groups.push(node)})
    for(const group of groups)batchSolids(group)
    cast.set(model.name,model)
  }
}
export function rider(id) {
  return bindBody(cast.get(id).clone())
}

// Render the actual playable models from the front for the selection screen.
export function portraits(renderer, ids) {
  const stage = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34,1,.1,30)
  const key = new THREE.DirectionalLight(0xfff3da,2.3)
  key.position.set(-4,6,4)
  const rim = new THREE.DirectionalLight(0xffedbe,3)
  rim.position.set(2,4,-3)
  stage.add(key,rim,new THREE.HemisphereLight(0xffffff,0xffdec9,1.85))
  renderer.setSize(320,320,false)
  const images = ids.map(id=>{
    const model = rider(id)
    model.rotation.y = Math.PI - (id==='osman'?.46:.21)
    const head = model.getObjectByName('Head'+ids.indexOf(id))
    if(head)head.rotation.y = Math.PI-model.rotation.y
    stage.add(model)
    camera.position.set(0,1.65,id==='arslan_abdulla'?5.05:4.23)
    camera.lookAt(0,1.10,0)
    renderer.render(stage,camera)
    const src = renderer.domElement.toDataURL()
    stage.remove(model)
    releaseBody(model)
    return src
  })
  renderer.setSize(innerWidth,innerHeight)
  return images
}

export function rig(model) {
  const parts = []
  model.traverse(o=>{
    if (/^(Head|Torso|Arm|Paw|Wheel|Scarf)/.test(o.name)) parts.push(o)
  })
  const driving = model.name==='arslan_abdulla'
  const running = model.name==='muhammad'
  return ({time,distance,lean,duck,lift,pitch,land})=>{
    const stride = distance*1.22
    const wave = Math.sin(time*3.8)
    model.rotation.z = -lean*(driving?.07:.24)
    model.rotation.y = -lean*.29
    model.rotation.x = pitch*.14 - land*.07
    model.position.y = driving ? .012*wave :
      (running ? .057*Math.abs(Math.sin(stride)) : .12+.085*wave)*(1-duck) - .09*land
    for(const part of parts) {
      const r=part.rotation
      if(part.name.startsWith('Torso')){
        r.x = -1.22*duck - .26*land - .09*lift + wave*.035
        r.z = -.15*lean
      } else if(part.name.startsWith('Head')){
        r.x = .21*duck + .07*wave + .13*land
        r.y = -.32*lean + .06*Math.sin(time*2)
      } else if(part.name.startsWith('Arm')){
        r.x = .16*Math.sin(stride)*Number(running) + lift*.78 - duck*.54
        r.z = (part.name.endsWith('L')?-1:1)*lift*.62
      } else if(part.name.startsWith('Paw')){
        r.x = Math.cos(stride)*([0,3].includes(+part.name.at(-1))?1:-1)*.67*(1-lift) + lift*.84
      } else if(part.name.startsWith('Wheel')) r.x=-distance/.31
      else r.x = -.18+.15*Math.sin(time*11)-.22*lift
    }
  }
}

