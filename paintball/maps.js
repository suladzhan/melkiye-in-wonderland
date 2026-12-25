import {buildWorld,placeShapes} from './world.js'

// Five fields of 68 × 44 m. Each one is written as a half and turned by 180° for the other team.
// The numbers below are the solid parts; tools/paintball.py models every prop to the same size.
const B=(w,h,d,more={})=>({k:'box',w,d,y0:more.y0||0,...more,y1:(more.y0||0)+h})
const C=(r,h,more={})=>({k:'cyl',r,...more,y1:(more.y0||0)+h})
const cone=(r,h,top)=>({k:'cone',r,h,top})
// A platform with a slope on the +Z side and a parapet on the other three.
function deck(w,h,d,rw,rd){
  const rail=(rw_,rd_,x,z)=>B(rw_,.9,rd_,{x,z,y0:h}),side=(w-rw)/2
  return [B(w,h,d),{k:'ramp',w:rw,d:rd,z:d/2+rd/2,h0:h,h1:0},rail(w,.2,0,-d/2+.1),rail(.2,d,-w/2+.1,0),rail(.2,d,w/2-.1,0),
    rail(side,.2,-(rw+side)/2,d/2-.1),rail(side,.2,(rw+side)/2,d/2-.1)]
}
export const PROPS={
  forest:{pine:[C(.42,7)],oak:[C(.5,5)],stump:[C(.55,.72)],logs:[B(3.2,1.3,1.35)],palisade:[B(4,2.3,.45)],planks:[B(2.8,1.15,.4)],
    tent:[{k:'gable',w:3,h:2.1,d:3.4,top:.1}],rock:[cone(1.05,1.3,.6)],boulder:[cone(1.9,2.5,1.05)],fort:deck(4.4,1.6,4.2,1.9,3.8),
    crate:[B(1.2,1.2,1.2)],tires:[C(.6,1.15)]},
  arena:{can:[C(.75,1.95)],dorito:[cone(1.15,1.95,.16)],temple:[{k:'gable',w:2.9,h:2,d:1.3,top:.75}],snake:[B(3.4,.95,.9)],brick:[B(2.8,1.5,1)],
    pillar:[C(.62,2.7)],cross:[B(4.8,1.25,.95,{turn:Math.PI/4}),B(4.8,1.25,.95,{turn:-Math.PI/4})],wing:[B(5,2.1,1.1)],cake:[C(1.35,1.1)]},
  castle:{wall:[B(4,2.5,.8)],lowwall:[B(3,1.1,.7)],gate:[B(1.1,3.4,1.1,{x:-2.1}),B(1.1,3.4,1.1,{x:2.1}),B(5.3,.9,1,{y0:2.6})],
    tower:[C(1.9,4.6)],rampart:deck(5.2,1.6,3.2,2,3.8),hay:[B(1.5,1.25,1.25)],haystack:[cone(1.25,1.6,.4)],cart:[B(2.5,1.25,1.4)],
    barrel:[C(.42,1.02)],well:[C(1.05,1)],fountain:[C(1.95,.75),C(.5,2.4)],crate:[B(1.2,1.2,1.2)],catapult:[B(3.2,1.5,1.9)]},
  port:{container:[B(6,2.6,2.44)],crate:[B(1.4,1.4,1.4)],pallets:[B(1.3,.85,1.1)],barrier:[B(2.7,1.05,.6)],barrel:[C(.42,1.05)],
    forklift:[B(2.7,1.9,1.35)],reel:[B(1.7,1.7,1.1)],dock:deck(6,1.4,3.2,2,3.4),bollard:[C(.3,.8)]},
  snow:{icewall:[B(4,2.2,.9)],lowice:[B(3,1.1,.85)],igloo:[{k:'dome',r:2.25,h:2.2},B(1.5,1.4,1.3,{z:2.3})],snowman:[C(.62,1.9)],cabin:[B(5,2.9,4)],
    hill:deck(4.8,1.5,4.2,2.2,3.6),snowpine:[C(.42,6)],sled:[B(2.3,.85,1.05)],balls:[cone(.95,1,.25)],crystal:[C(.65,2.4)],woodpile:[B(2.6,1.2,1.1)],snowrock:[cone(1.2,1.4,.6)]}
}
const q=Math.PI/2
// kind, x, z, turn. A trailing 1 marks props of the middle that must not be mirrored.
const LAYOUT={
  forest:[
    ['palisade',-27.6,-7,q],['palisade',-27.6,7,q],['logs',-27.4,0,q],['fort',-20.5,-14.6,-q],['tent',-22.4,11.4,.5],['boulder',-14.6,17.2,0],
    ['pine',-29,-15.5],['pine',-24.8,18.6],['oak',-25,-2.9],['pine',-23.5,4.4],['oak',-16.4,-8.4],['pine',-12.8,-18],['oak',-11.8,8.2],['pine',-17.6,1.2],['pine',-7,-14.8],['oak',-6.3,17.6],['pine',-4.3,8.6],
    ['logs',-19,6.9,.25],['planks',-20.6,-3.4,q-.15],['crate',-14.4,-3],['crate',-14.2,-4.3,.12],['rock',-10.8,-10.2],['stump',-9.8,2.8],['tires',-15.8,12.2],['tires',-14.7,11.6],['planks',-10,13,q+.2],
    ['palisade',-7.3,-6.4,q-.25],['logs',-6.6,-1.4,q],['rock',-5.4,4.2],['planks',-3.2,-10.6,.5],['stump',-11.6,-14.2],['planks',-19.6,17.6,.9],['rock',-26.2,13],['crate',-2.8,14],
    ['tent',0,0,.7,1],['boulder',0,-18.2,0],['stump',-2,-5.6],['tires',-3.3,-16]
  ],
  arena:[
    ['wing',-27.4,0,q],['can',-27.5,-9.5],['can',-27.5,9.5],['temple',-23,-5.4,q],['temple',-23,5.4,q],['brick',-23.2,-14.6,q],['brick',-23.2,14.6,q],['dorito',-19.6,0],
    ['snake',-19,-18.4],['snake',-14.6,-18.4],['snake',-12.4,-16.2,q],['snake',-8.6,-18.4],['snake',-4.2,-18.4],['pillar',-17.8,-9.6],['cake',-13.4,-6.2],['brick',-14.2,1.6,q],
    ['dorito',-18.4,12.2],['dorito',-13.2,17],['dorito',-13.6,8.6],['dorito',-8.4,14],['can',-9.4,-11],['pillar',-9.2,4.6],['temple',-7.2,-3.4,q],['can',-3.8,9.4],['dorito',-3.4,18],
    ['brick',-4.4,-9.6,.5],['cross',0,0,0,1],['cake',0,-14.2],['wing',-6.6,0.9,.0,2]
  ],
  castle:[
    ['wall',-27.8,-8.2,q],['wall',-27.8,8.2,q],['gate',-27.4,0,q],['tower',-23.6,-17.6],['rampart',-19.8,14.8,-q],['cart',-23.2,-4.8,.3],['barrel',-22.6,3.4],['barrel',-21.8,4],['barrel',-22.5,4.5],
    ['lowwall',-19.4,-9.2,q],['hay',-20,-1,.3],['crate',-17.8,7.8],['wall',-15.6,2.4,q],['wall',-15.2,-14.4,.1],['lowwall',-13.2,-5.4,.0],['haystack',-14,9.6],['well',-11.4,-10.4],['catapult',-11.8,15.2,.4],
    ['lowwall',-10.4,3.6,q],['wall',-7.6,9.6,.0],['hay',-9.4,-1.4,q],['hay',-7.9,-17.4,.2],['tower',-4.6,18.6],['wall',-5.2,-7.4,q],['cart',-3.4,12.8,1.2],['crate',-5.6,-12.8],['crate',-5.5,-14.1,.2],
    ['lowwall',-17.4,18.9,q],['barrel',-12.4,-19.2],['barrel',-11.4,-19.5],['lowwall',-25.8,13.6,.5],['fountain',0,0,0,1],['lowwall',-4.6,2.6,.7],['haystack',-1.2,-19]
  ],
  port:[
    ['container',-26.6,-9.4,q],['container',-26.6,9.4,q],['barrier',-27.4,0,q],['container',-19.6,-16.8,0],['dock',-19,13.6,-q],['forklift',-21.8,-2.8,.4],['crate',-22.4,4.2],['crate',-20.9,4.4,.1],
    ['pallets',-20.6,-9.2,.2],['container',-14.6,-7.4,q],['container',-14.2,4.6,.0],['barrel',-17,-1],['barrel',-16.2,-.5],['barrier',-15.6,-12.9,.0],['reel',-11.2,-13.8,.5],['crate',-12.8,9.4],['pallets',-11.6,17.6,q],
    ['container',-7.4,12.6,q],['barrier',-9.4,-1.6,q],['crate',-8.6,-5.8,.1],['container',-6.4,-14.4,0],['reel',-6.2,4.6,.2],['barrier',-3.4,8.2,.3],['barrel',-5.2,18.8],['barrel',-4.3,18.4],['barrel',-9.8,-18.9],
    ['pallets',-3.8,-6.4,.6],['bollard',-15.4,19.4],['container',0,0,q*.5,1],['crate',-1.6,-18.6],['barrier',-25.4,18.4,.0],['crate',-9.8,1.8,.3]
  ],
  snow:[
    ['icewall',-27.6,-7.6,q],['icewall',-27.6,7.6,q],['lowice',-27.2,0,q],['cabin',-21.4,-14.8,q],['hill',-19.8,13.8,-q],['snowman',-23.6,3.4],['snowpine',-29.6,16],['snowpine',-15.6,19],['snowpine',-27,-18.8],
    ['lowice',-20.4,-5,q],['sled',-21,6.4,.5],['balls',-17.2,1.4],['icewall',-15.2,-9.6,q-.2],['igloo',-12.6,5.6,-q],['crystal',-14.6,-16.4],['crystal',-13.4,-17.2],['woodpile',-13.6,-2.4,.2],['snowrock',-12.2,15],
    ['lowice',-9.4,-13.4,.2],['snowpine',-9.4,-7.6],['icewall',-7.8,11.8,.1],['lowice',-8,-.8,q],['balls',-6.4,-17.2],['snowman',-6.2,6.6],['snowpine',-4.6,17.8],['icewall',-4.4,-7.4,.6],['sled',-3.8,-12.2,1],
    ['snowrock',-24.8,-9],['snowpine',-23.8,18.6],['balls',-9.2,18.6],['crystal',0,0,0,1],['crystal',-.9,.9,0,1],['crystal',.95,-.7,0,1],['lowice',-3.2,3.6,.8]
  ]
}
export const MAPS=[
  {id:'forest',name:'Лесной лагерь',sky:'cloud',fog:0xcfe6ea},
  {id:'arena',name:'Надувная арена',sky:'day',fog:0xd5e8f8},
  {id:'castle',name:'Старый замок',sky:'cloud',fog:0xd9e2ea},
  {id:'port',name:'Морской порт',sky:'day',fog:0xcfe3f2},
  {id:'snow',name:'Снежная крепость',sky:'dawn',fog:0xf2e4ec}
]
export const WIDTH=68, DEPTH=44
/** Every prop of a field with its place. tint picks a colour variant for containers and inflatables. */
export function layout(id){
  const list=[]
  LAYOUT[id].forEach(([kind,x,z,turn=0,once=0],i)=>{
    if(once===2)return
    list.push({kind,x,z,turn,tint:i})
    if(!once&&(x||z))list.push({kind,x:-x,z:-z,turn:turn+Math.PI,tint:i})
  })
  return list
}
const worlds=new Map()
export function world(id){
  if(!worlds.has(id)){
    const w=buildWorld(WIDTH,DEPTH,layout(id).flatMap(p=>placeShapes(p.kind,p,PROPS[id][p.kind])))
    w.bases=[-1,1].map(s=>[-7.5,-2.5,2.5,7.5].map(z=>({x:s*31.4,z:z*-s})))
    w.flood(w.cell(w.bases[0][0].x,w.bases[0][0].z))
    w.findCovers()
    worlds.set(id,w)
  }
  return worlds.get(id)
}
