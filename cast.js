import {bindBody,releaseBody} from './skinning.js'
import * as THREE from 'three'
import { loader } from './scenery.js'
import castURL from './assets/cast.web.glb?url'

const cast = new Map()
const headTilt={Head1:.167,Head3:.091,Head5:.12,Head6:.092}
const portraitAngle={muhammad:1.02,aklima:.09,anisa:.96,osman:.61,arslan_abdulla:.53}
export async function loadCast() {
  const {scene} = await loader.loadAsync(castURL)
  for (const model of scene.children) {
    model.position.set(0,0,0)
    cast.set(model.name,model)
  }
}
export function rider(id,view='portrait') {
  const model=cast.get(id).clone()
  model.traverse(node=>{
    if(node.name.startsWith('Portrait'))node.visible=view==='portrait'
    if(node.name.startsWith('Chase'))node.visible=view==='chase'
  })
  return bindBody(model)
}

// The football changing room uses the detailed family heads without their rides.
export function portraitHead(index){
  const id=['muhammad','aklima','anisa','osman','arslan_abdulla','arslan_abdulla'][index]
  const head=cast.get(id).getObjectByName('Head'+index).clone()
  head.getObjectByName('Chase'+index)?.removeFromParent()
  return head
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
    const angle=portraitAngle[id]
    model.rotation.y = Math.PI-angle
    model.traverse(o=>{
      if(o.name.startsWith('Head')){
        o.rotation.y=angle*(o.name==='Head6' ? .94 : .72)
        o.rotation.z=headTilt[o.name]??0
      }
    })
    stage.add(model)
    const car=id==='arslan_abdulla'
    camera.position.set(car ? -.14 : 0,car ? 1.97 : 1.65,car ? 6.32 : 4.23)
    camera.lookAt(car ? -.14 : 0,car ? .9 : 1.076,0)
    renderer.render(stage,camera)
    const src = renderer.domElement.toDataURL()
    stage.remove(model)
    releaseBody(model)
    return src
  })
  renderer.setSize(innerWidth,innerHeight)
  return images
}

// Sample the actual sole once, in ankle coordinates. During the planted
// half-stride, keep its lowest point on the road as the mount rolls and pitches.
function pawContact(paw){
  const foot=paw.children[0]
  foot.updateMatrix()
  const vertices=foot.geometry.attributes.position
  const sole=[]
  const v=new THREE.Vector3()
  for(let i=0;i<vertices.count;i++){
    v.fromBufferAttribute(vertices,i).applyMatrix4(foot.matrix)
    if(v.y<-.274)sole.push(v.clone())
  }
  const transform=new THREE.Matrix4()
  const rest=paw.position.y
  return (height,lift)=>{
    paw.position.y=rest
    paw.updateMatrix()
    transform.multiplyMatrices(paw.parent.matrix,paw.matrix)
    const m=transform.elements
    let min=Infinity
    for(const p of sole)min=Math.min(min,m[1]*p.x+m[5]*p.y+m[9]*p.z+m[13])
    paw.position.y+=(height-min)*(1-lift)/paw.parent.matrix.elements[5]
  }
}

export function rig(model) {
  const parts = []
  model.traverse(o=>{
    const match=/^(Head|Torso|Arm|Elbow|Paw|Wheel|Chassis|Steer|Helm|Scarf|Bunny|Tail|Plait|Eyes|Ride|Snout)(\d*)/.exec(o.name)
    if(match)parts.push({node:o,kind:match[1],side:o.name.endsWith('L')?-1:1,base:o.position.y,
      passenger:match[2]==='6',
      offset:o.name==='Paw0'||o.name==='Paw3'?0:Math.PI,
      plant:match[1]==='Paw'?pawContact(o):null})
  })
  const driving = model.name==='arslan_abdulla'
  const running = model.name==='muhammad'
  const flying=!driving&&!running
  // Hip pitch and suspension travel are paired to clear the 1.55 m gate.
  const [fold,travel]={osman:[.968,.058],aklima:[1.032,.058],muhammad:[1.055,.213],
    anisa:[1.07,.151],arslan_abdulla:[0,0]}[model.name]
  return ({time,distance=0,lean=0,duck=0,lift=0,pitch=0,land=0,still=false,preview=false})=>{
    const stride=distance*1.14
    const wave=still?0:Math.sin(time*3.35)
    const glide=flying&&!preview&&!still
    const breath=still?0:.018*Math.sin(time*2.9)
    const nod=running&&!preview ? .027*Math.sin(2*stride) : breath
    const dip=fold*duck+.131*land
    const bounce=.029*Math.sin(stride)**2*(1-duck)
    const bank=lean*(1-duck)
    for(const {node,kind,side,base,offset,plant,passenger} of parts){
      const r=node.rotation
      switch(kind){
        case 'Ride':
          r.y=-lean*(driving ? .19 : .235)
          r.z=-bank*(driving ? 0 : running ? .043 : .16)
          r.x=.139*pitch-.059*land+(glide ? .021*wave*(1-duck) : 0)
          node.position.y=base-travel*duck
          if(flying&&!preview)node.position.y+=(.121+.067*wave)*(1-duck)-.076*land
          if(running){
            node.position.y+=bounce-.028*land
            node.updateMatrix()
          }
          break
        case 'Torso':
          // Amina folds less so her face stays clear of Muhammad's back.
          r.x=-(passenger ? .43 : 1)*dip-.063*lift+nod*(1-duck)
          r.z=-bank*(driving ? .057 : .108)
          break
        case 'Head':
          r.x=(passenger ? .26 : .69)*duck+.057*land+breath-nod*.41
          r.y=-.227*lean+(still?0:.053*Math.sin(time*1.67+Number(node.name.at(-1))))
          if(running&&preview)r.y+=Math.sin(model.rotation.y)*(passenger ? .99 : .72)
          r.z=.081*lean+(headTilt[node.name]??0)
          break
        case 'Eyes':{
          const phase=(time+Number(node.name[4])*.553)%3.86
          node.morphTargetInfluences[0]=still?0:Math.max(0,1-Math.abs(phase-2.39)/.092)
          break
        }
        case 'Arm':
          if(passenger){
            // Keep both hands at the front rider's waist, including in a slide.
            r.x=.32*dip+.063*lift-nod*(1-duck)
            break
          }
          r.x=dip*(running?1.01:1.19)+.228*lift-nod
          r.z=side*(.36*duck+.223*lift)+(driving ? .1*lean : 0)
          r.y=-side*.265*duck
          break
        case 'Elbow':
          r.x=passenger ? 0 : .142*lift+.102*duck+(driving?side*lean*.071:0)
          break
        case 'Snout':
          node.position.y=base-.17*duck-.018*land
          break
        case 'Paw':{
          const step=stride+offset
          r.x=.51*Math.sin(step)*(1-lift)*(1-duck)+.69*lift
          node.scale.y=1-.451*duck
          const swing=Math.max(0,-Math.cos(step))*.096*(1-duck)
          plant(preview ? 0 : swing,lift)
          break
        }
        case 'Chassis':
          node.position.y=base+(preview?0:.014*wave+.009*Math.sin(distance*.87))
          r.z=lean*.047
          r.x=preview?0:.009*wave
          break
        case 'Steer':r.y=-lean*.242;break
        case 'Wheel':r.x=-distance/.293;break
        case 'Helm':r.z=-lean*.324;break
        case 'Scarf':r.x=-.18+.117*wave-.22*lift+dip;r.y=-.28*lean;break
        case 'Plait':r.z=side*(.025*wave+.092*lift)+.056*lean;r.x=.187*duck+.016*wave;break
        case 'Tail':r.z=side*(.058*wave+.19*lift)+.12*lean;r.x=-.53*duck+.082*wave;break
        case 'Bunny':r.z=.16*lean;r.x=.057*wave-.162*pitch;break
      }
    }
  }
}

