import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import worldURL from './assets/worlds.web.glb?url'

export const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const models = new Map()
const heights = {tree_palmDetailedTall:5.8,cactus_tall:1.75,tree_oak:4.5,tree_detailed:5.4,
  flower_yellowC:1,flower_purpleC:1.2,tree_pineRoundA:3.7}

export async function loadScenery(){
  await Promise.all([
    loader.loadAsync(worldURL).then(({scene})=>{
      for(const item of scene.children){
        item.position.set(0,0,0)
        models.set(item.name,item)
      }
    }),
    ...Object.entries(heights).map(async ([name,height])=>{
      const {scene} = await loader.loadAsync(import.meta.env.BASE_URL+'nature/'+name+'.glb')
      const box = new THREE.Box3().setFromObject(scene)
      const scale = height/(box.max.y-box.min.y)
      scene.scale.setScalar(scale)
      scene.position.y = -box.min.y*scale
      models.set(name,scene)
    })
  ])
  for (const model of models.values()) model.traverse(o=>{
    if(o.isMesh) o.userData.shared = true
  })
}

// Each entry is a short stretch between two sight lines, from the left and
// right edges of the road respectively. Only the central gateways span lanes.
const routes = {
  dubai:[
    ['dunes','oasis'],['palm','bazaar'],['dubai','desert'],['desert','palm','frame'],
    ['spire','dubai'],['palm','spire'],['bazaar','desert'],['dunes','oasis'],
    ['desert','dunes'],['oasis','palm'],['palm','bazaar'],['dubai','spire']
  ],
  candy:[
    ['macarons','flowers'],['sweets','candy'],['cupcake','garden'],['flowers','sweets','candyArch'],
    ['garden','cupcake'],['macarons','candy'],['sweets','macarons'],['garden','flowers'],
    ['candy','sweets'],['flowers','cupcake'],['garden','macarons'],['cupcake','garden']
  ],
  vanilla:[
    ['macarons','grove'],['parlor','flowers'],['garden','cupcake'],['flowers','macarons','candyArch'],
    ['cupcake','parlor'],['grove','garden'],['parlor','macarons'],['flowers','cupcake'],
    ['macarons','garden'],['parlor','grove'],['flowers','macarons'],['cupcake','flowers']
  ],
  hogwarts:[
    ['island','clock'],['orrery','island'],['cloud','hogwarts'],['clock','cloud'],
    ['cloud','orrery'],['hogwarts','island'],['clock','cloud'],['island','orrery'],
    ['hogwarts','cloud'],['island','clock'],['orrery','cloud'],['cloud','island']
  ],
  istanbul:[
    ['yacht','grove'],['water','istanbul'],['ferry','bazaar'],['water','grove','bridge'],
    ['yacht','istanbul'],['lighthouse','grove'],['water','bazaar'],['ferry','istanbul'],
    ['water','grove'],['yacht','bazaar'],['lighthouse','istanbul'],['water','grove']
  ]
}
const startIndex={muhammad:0,aklima:0,anisa:4,osman:0,arslan_abdulla:0}
export function itinerary(char,seed){
  // Alternate 4-block districts on successive laps without affecting hazards.
  const rows=routes[char.id==='anisa'?'vanilla':char.theme]
  let index=startIndex[char.id]
  let last=-1
  return ()=>{
    if(index%4===0){
      if(last!==-1){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0
        index=(last+1+(seed>>>31))%3*4
      }
      last=index/4
    }
    return rows[index++]
  }
}

let shadow
export function shadowStamp(){
  if(shadow)return shadow.clone()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const g=canvas.getContext('2d')
  const v=g.createRadialGradient(32,32,0,32,32,32)
  v.addColorStop(0,'#261535ad')
  v.addColorStop(.5,'#2615356b')
  v.addColorStop(1,'#26153500')
  g.fillStyle=v
  g.fillRect(0,0,64,64)
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,opacity:.64
  }))
  shadow.userData.shared=true
  shadow.rotation.x=-Math.PI/2
  return shadow.clone()
}

export function roadside(kind,side,props){
  const block=new THREE.Group()
  const moving=[]
  function add(name,x,z,scale=1,y=0,angle=-side*.86,shade=0){
    const item=typeof name==='number'?props[name]():models.get(name).clone()
    item.rotation.y=angle
    item.scale.multiplyScalar(scale)
    item.position.x=side*x
    item.position.z=z
    item.position.y+=y
    block.add(item)
    if(shade){
      const spot=shadowStamp()
      spot.position.set(x*side,.008,z+.38)
      spot.scale.set(shade*scale,shade*.92*scale,1)
      block.add(spot)
    }
    return item
  }
  function float(item,dy,hz,spin=0){
    moving.push({item,dy,hz,spin,y:item.position.y,angle:item.rotation.y})
  }
  switch(kind){
    case 'parlor':
      add('candy',9,0,1.06,0,-side*.96,7.2)
      add('macarons',6.25,3.19,.63,0,.25,3)
      float(add('balloon',16,-2,.84,6.1),.76,.91)
      break
    case 'clock':case 'hogwarts':
      add(kind,11.8,-1,1.4,-5.6)
      break
    case 'cloud':
      float(add(0,13,-3,1.3,-9),.32,.62)
      break
    case 'island':
      float(add(0,8,0,1.37,-6.2),.38,.91)
      float(add(0,15,-4,.92,.18),.48,.8)
      break
    case 'orrery':
      float(add('orrery',7.4,0,1.18,1.96),.34,.85,.54)
      break
    case 'oasis':
      add('oasis',9,0,1,0,0)
      add('tree_palmDetailedTall',7.1,3,.85,0,1,2)
      add('tree_palmDetailedTall',10.4,-3,1.25,0,3,2)
      break
    case 'desert':
      add('cactus_tall',6.1,2,1,0,.7,1.4)
      add('dunes',15,-3,1.49,0,0)
      break
    case 'dunes':
      add('dunes',11.7,0,1.17,0,0)
      float(add('balloon',19.6,-2,1.05,5.36),.5,.64)
      break
    case 'palm':
      add('tree_palmDetailedTall',6,-2.43,1,0,.1,3)
      add('tree_palmDetailedTall',8.5,2,.78,0,2.1,3)
      break
    case 'spire':
      add('spire',12,0,1,0,-side*.66,8)
      add('tree_palmDetailedTall',6.73,2,1.13,0,1,3)
      break
    case 'candy':case 'istanbul':case 'dubai':case 'bazaar':
      add(kind,8.42,0,1,0,-side*.88,7.4)
      if(kind==='candy')add('flower_purpleC',5.37,-2,1.08,0,.5,1.8)
      break
    case 'cupcake':case 'macarons':
      add(kind,7.68,-.83,1.16,0,.23,4.6)
      add(1,5.93,2,.95,0,.4,2.65)
      break
    case 'garden':
      add(1,6.38,-.89,1.6,0,1.6,2.6)
      add(1,8.4,2.18,2.57,0,.17,2.6)
      float(add('balloon',14.6,-.52,1.15,4.73),.68,.77)
      break
    case 'sweets':
      add(0,6.42,1,1.39,0,-side*.42,1.45)
      add(0,7.66,-2.22,.99,0,-side*.72,1.45)
      add(1,6.21,-2,.91,0,0,2.7)
      break
    case 'flowers':
      for(let k=0;k<5;k++)add(k%2?'flower_yellowC':'flower_purpleC',5.99+(k%3),2*k-4,1+.56*(k%2),0,k,1.7)
      break
    case 'grove':
      add('tree_oak',7.66,1.77,1,0,1,5.6)
      add('tree_detailed',10.22,-2.54,1.28,0,1.72,4.2)
      break
    case 'yacht':case 'ferry':
      float(add(kind,kind==='yacht'?11.43:14.46,0,1.27,0,.52),.082,1.7)
      break
    case 'lighthouse':add(kind,13.12,1.17,1.1);break
    case 'water':add(0,4.82,0,1,0,.46);break
    default:add(kind,0,0,1,0,0)
  }
  return {mesh:block,moving}
}
export function drift(blocks,time){
  for(const {moving} of blocks){
    for(const m of moving){
      m.item.position.y=m.y+m.dy*Math.sin(time*m.hz+m.angle)
      m.item.rotation.y=m.angle+time*m.spin
    }
  }
}

