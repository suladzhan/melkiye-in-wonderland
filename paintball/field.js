import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {loader} from '../scenery.js'
import {MAPS,WIDTH,DEPTH,layout,world} from './maps.js'
import {topAt} from './world.js'

/** Compressed models store small integers. Moving them needs ordinary numbers first. */
function plain(source){
  const g=new T.BufferGeometry()
  g.setIndex(source.index)
  for(const name of ['position','normal','color']){
    const a=source.attributes[name],out=new Float32Array(a.count*3)
    for(let i=0;i<a.count;i++){out[i*3]=a.getX(i);out[i*3+1]=a.getY(i);out[i*3+2]=a.getZ(i)}
    g.setAttribute(name,new T.BufferAttribute(out,3))
  }
  return g
}
const urls=import.meta.glob('../assets/paintball/*.web.glb',{eager:true,query:'?url',import:'default'})
const sets=new Map()
export function loadSet(id){
  if(!sets.has(id))sets.set(id,loader.loadAsync(urls['../assets/paintball/'+id+'.web.glb']).then(g=>{
    g.scene.updateMatrixWorld(true)
    const props={}
    // Every prop was modelled at its own place. Bring its parts back to the origin.
    for(const root of g.scene.children){
      const back=root.matrixWorld.clone().invert(),parts=[]
      root.traverse(n=>{
        if(!n.isMesh)return
        const geometry=plain(n.geometry).applyMatrix4(new T.Matrix4().multiplyMatrices(back,n.matrixWorld))
        geometry.computeBoundingSphere()
        parts.push({geometry,material:n.material,tint:n.name.includes('_tint')})
      })
      props[root.name]=parts
    }
    return props
  }).catch(e=>{sets.delete(id);throw e}))
  return sets.get(id)
}
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const TINTS={
  forest:[0xf0a23c,0x4aa8d8,0xe8604c],
  arena:[0xff5a4a,0x2f8bff,0xffc52e,0x35c26b,0xb06cf0,0xff8a2b],
  port:[0xe8493c,0x2f7bd8,0xffb92e,0x3da866,0xf08a3c,0x8b6cd9]
}
// Ground tone, light and the colours of the sky for each place.
const LOOK={
  forest:{ground:0x8fae63,path:0xb99a68,far:0x7fa463,sun:0xfff0d0,power:2.7,dir:[-12,19,9],fill:0xdff0ff,bounce:0x8a9a62,amount:1.45,top:'#3f8fd8',low:'#d9eef2'},
  arena:{ground:0x63b768,path:0x8fd48a,far:0x7fb36d,sun:0xfff6e4,power:2.6,dir:[10,20,8],fill:0xe6f2ff,bounce:0x86a884,amount:1.6,top:'#2f86e6',low:'#d5ebfb'},
  castle:{ground:0x93ad6d,path:0xb7ab93,far:0x8aa86c,sun:0xffe9c4,power:2.75,dir:[-10,17,-10],fill:0xdfeaff,bounce:0x9c9a72,amount:1.4,top:'#4a8fd0',low:'#e6eef0'},
  port:{ground:0xaab0b8,path:0x9aa2ad,far:0x9aa3ad,sun:0xfff3dc,power:2.65,dir:[12,18,-7],fill:0xe0eeff,bounce:0xa5a59c,amount:1.5,top:'#2d84d8',low:'#d8ecf8'},
  snow:{ground:0xf2f7ff,path:0xdbe8f8,far:0xf0f6ff,sun:0xffe2bd,power:2.3,dir:[-13,13,8],fill:0xcfe2ff,bounce:0xd8e4f4,amount:1.5,top:'#5b8fd6',low:'#ffe6d6'}
}
function canvasTexture(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
// A 4 m tile. Everything near an edge is drawn on the opposite side too, so the tile repeats.
function groundTile(id){
  const map=canvasTexture(1024,1024,(c,S)=>{
    const r=rng(17),wrap=(x,y,m,draw)=>{for(const a of [0,S,-S])for(const b of [0,S,-S])if(x+a>-m&&x+a<S+m&&y+b>-m&&y+b<S+m){c.save();c.translate(x+a,y+b);draw();c.restore()}}
    c.fillStyle='#e9e9e9';c.fillRect(0,0,S,S)
    for(let i=0;i<70;i++){const x=r()*S,y=r()*S,q=50+r()*110,d=r()>.5;wrap(x,y,q,()=>{const g=c.createRadialGradient(0,0,0,0,0,q);g.addColorStop(0,d?'#ffffff40':'#6c756020');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(-q,-q,2*q,2*q)})}
    const blades=(n,len,tones)=>{for(let i=0;i<n;i++){const x=r()*S,y=r()*S,a=r()*6.28,l=len*(.6+r()*.8);c.strokeStyle=tones[i%tones.length];c.lineWidth=2+r()*2.4;wrap(x,y,l,()=>{c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(Math.cos(a)*l*.5+3,Math.sin(a)*l*.5,Math.cos(a+.3)*l,Math.sin(a+.3)*l);c.stroke()})}}
    const stones=(n,min,max,tones)=>{for(let i=0;i<n;i++){const x=r()*S,y=r()*S,q=min+r()*(max-min),a=r()*3;wrap(x,y,q*1.4,()=>{c.rotate(a);c.fillStyle='#00000026';c.beginPath();c.ellipse(2,4,q*1.1,q*.8,0,0,7);c.fill();c.fillStyle=tones[i%tones.length];c.beginPath();c.ellipse(0,0,q,q*.74,0,0,7);c.fill()})}}
    if(id==='forest'){
      blades(5200,24,['#ffffff66','#7f9468aa','#c9dba888','#5f7a4a80'])
      stones(26,5,13,['#d9d3c4','#c3bcae'])
      for(let i=0;i<130;i++){const x=r()*S,y=r()*S,a=r()*6.3,q=9+r()*9;wrap(x,y,q*1.5,()=>{c.rotate(a);c.fillStyle=['#e8a24acc','#d97f3acc','#e8cf6acc'][i%3];c.beginPath();c.ellipse(0,0,q,q*.45,0,0,7);c.fill()})}
    }else if(id==='arena'){
      blades(8200,15,['#ffffff55','#6f9a70aa','#c5e6bd80','#4f7f5480'])
    }else if(id==='castle'){
      blades(4300,22,['#ffffff66','#87936aaa','#d8dba888','#6b7a4c80'])
      stones(60,8,24,['#e3ddd0','#cfc8ba','#bdb6a8'])
      for(let i=0;i<70;i++){const x=r()*S,y=r()*S;wrap(x,y,12,()=>{c.fillStyle=['#ffffff','#ffe27a','#f3b0d0'][i%3];for(let k=0;k<5;k++){c.beginPath();c.arc(Math.cos(k*1.256)*5,Math.sin(k*1.256)*5,3.6,0,7);c.fill()}c.fillStyle='#ffcf3f';c.beginPath();c.arc(0,0,3,0,7);c.fill()})}
    }else if(id==='port'){
      for(let i=0;i<9000;i++){c.fillStyle=r()>.5?'#ffffff40':'#5c636c30';c.fillRect(r()*S,r()*S,2+r()*2,2+r()*2)}
      c.strokeStyle='#6d747eaa';c.lineWidth=7;for(const v of [0,512]){c.beginPath();c.moveTo(v+3,0);c.lineTo(v+3,S);c.moveTo(0,v+3);c.lineTo(S,v+3);c.stroke()}
      c.strokeStyle='#ffffff55';c.lineWidth=2;for(const v of [0,512]){c.beginPath();c.moveTo(v+8,0);c.lineTo(v+8,S);c.moveTo(0,v+8);c.lineTo(S,v+8);c.stroke()}
      c.strokeStyle='#7a818a66';c.lineWidth=2;for(let i=0;i<5;i++){let x=40+r()*900,y=40+r()*900;c.beginPath();c.moveTo(x,y);for(let k=0;k<6;k++){x+=r()*70-20;y+=r()*70-25;c.lineTo(x,y)}c.stroke()}
    }else{
      for(let i=0;i<46;i++){const x=r()*S,y=r()*S,q=30+r()*90;wrap(x,y,q*1.5,()=>{c.scale(1.5,.55);const g=c.createRadialGradient(0,-q*.2,q*.2,0,0,q);g.addColorStop(0,'#ffffffcc');g.addColorStop(.75,'#ffffff44');g.addColorStop(.85,'#b9cbe633');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.beginPath();c.arc(0,0,q,0,7);c.fill()})}
      for(let i=0;i<900;i++){c.fillStyle=r()>.4?'#ffffff':'#aac6ec90';c.fillRect(r()*S,r()*S,2.5,2.5)}
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  return map
}
/** Large tone of the ground: worn paths, lighter lanes and soft contact shade around props. */
function groundMesh(id,look,shapes,tile,own){
  // Half a metre between the points where children play, two metres behind the net.
  const lines=size=>{const n=size/2+1,list=[-n-8,-n-6,-n-4,-n-2];for(let v=-n;v<=n;v+=.5)list.push(v);return list.concat([n+2,n+4,n+6,n+8])}
  const X=lines(WIDTH),Z=lines(DEPTH),g=own(new T.PlaneGeometry(1,1,X.length-1,Z.length-1))
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,X[i%X.length],0,Z[Math.floor(i/X.length)])
  g.computeVertexNormals();g.computeBoundingSphere()
  const col=new Float32Array(p.count*3),base=new T.Color(look.ground),path=new T.Color(look.path),c=new T.Color()
  const lanes=[[-31,0,-12,-5],[-12,-5,0,6],[-31,-13,-8,-12],[-8,-12,8,-9.5],[-31,13,-11,12],[-11,12,0,6]]
  const near=(x,z,[a,b,e,f])=>{const u=e-a,v=f-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));return Math.hypot(x-a-u*t,z-b-v*t)}
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),n=Math.sin(x*.31+Math.sin(z*.23)*2)*Math.cos(z*.37+x*.11)
    c.copy(base).multiplyScalar(1+.05*n)
    if(id==='arena')c.multiplyScalar(Math.floor((x+100)/4)%2?1.05:.95)
    else if(id!=='port'){
      let dist=Math.min(...lanes.map(l=>Math.min(near(x,z,l),near(-x,-z,l))))+n*.5
      c.lerp(path,T.MathUtils.smoothstep(2.1-dist,0,1.5)*.85)
    }
    let shade=0
    if(Math.abs(x)<WIDTH/2+1&&Math.abs(z)<DEPTH/2+1)for(const o of shapes.near(x,z)){
      if(o.y0>.6)continue
      const dx=x-o.x,dz=z-o.z,u=Math.abs(dx*o.c-dz*o.s),v=Math.abs(dx*o.s+dz*o.c)
      const gap=o.r?Math.max(0,Math.hypot(u,v)-o.r):Math.hypot(Math.max(0,u-o.w/2),Math.max(0,v-o.d/2))
      shade=Math.max(shade,(1-Math.min(1,gap/.85))*Math.min(1,o.k==='ramp'?.4:o.y1))
    }
    c.multiplyScalar(1-.42*shade*shade)
    c.toArray(col,i*3)
  }
  g.setAttribute('color',new T.BufferAttribute(col,3))
  const uv=g.attributes.uv
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/4,p.getZ(i)/4)
  const mesh=new T.Mesh(g,own(new T.MeshStandardMaterial({map:tile,vertexColors:true,roughness:id==='snow'?.75:.95})))
  mesh.receiveShadow=true
  return mesh
}
function skyDome(look,own,clouds=true){
  const map=own(canvasTexture(2048,1024,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h*.54)
    g.addColorStop(0,look.top);g.addColorStop(.62,new T.Color(look.top).lerp(new T.Color(look.low),.55).getStyle());g.addColorStop(1,look.low)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    const r=rng(5)
    if(clouds)for(let i=0;i<22;i++){
      // Heaps of soft balls on a common flat base.
      const x=r()*w,y=h*(.3+.17*r()),s=15+r()*30,puffs=Array.from({length:17},()=>{const a=r();return [(a-.5)*s*7,-Math.sin(a*Math.PI)*s*1.15*r(),s*(.4+Math.sin(a*Math.PI)*.75*(.6+r()*.4))]})
      for(const off of [0,w,-w])for(const [tone,dy] of [['#c9d9ea',.16],['#ffffff',0]])for(const [bx,by,q] of puffs){
        const f=c.createRadialGradient(x+off+bx,y+by+q*dy,q*.35,x+off+bx,y+by+q*dy,q)
        f.addColorStop(0,tone+'d8');f.addColorStop(.7,tone+'70');f.addColorStop(1,tone+'00')
        c.fillStyle=f;c.beginPath();c.arc(x+off+bx,y+by+q*dy,q,0,7);c.fill()
      }
    }
  }))
  const dome=new T.Mesh(own(new T.SphereGeometry(300,32,20)),own(new T.MeshBasicMaterial({map,side:T.BackSide,fog:false,toneMapped:false,depthWrite:false})))
  dome.renderOrder=-5
  return dome
}
function netting(own){
  const map=own(canvasTexture(128,128,(c)=>{
    c.strokeStyle='#ffffff';c.lineWidth=5;c.beginPath()
    for(const v of [-64,0,64,128,192]){c.moveTo(v,0);c.lineTo(v+128,128);c.moveTo(v,0);c.lineTo(v-128,128)}
    c.stroke()
  }))
  map.wrapS=map.wrapT=T.RepeatWrapping
  const H=3.4,list=[],posts=[]
  for(const [w,x,z,ry] of [[WIDTH,0,-DEPTH/2,0],[WIDTH,0,DEPTH/2,0],[DEPTH,-WIDTH/2,0,Math.PI/2],[DEPTH,WIDTH/2,0,Math.PI/2]]){
    const g=new T.PlaneGeometry(w,H),uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w*2.4,uv.getY(i)*H*2.4)
    g.rotateY(ry);g.translate(x,H/2,z);list.push(g)
    const n=Math.round(w/5.7)
    for(let k=0;k<=n;k++){
      const t=(k/n-.5)*w,px=x+(ry?0:t),pz=z+(ry?t:0),post=new T.CylinderGeometry(.055,.055,H+.1,8);post.translate(px,H/2,pz);posts.push(post)
    }
    for(const y of [.05,H]){const bar=new T.CylinderGeometry(.03,.03,w,6);bar.rotateZ(Math.PI/2);bar.rotateY(ry);bar.translate(x,y,z);posts.push(bar)}
  }
  const net=new T.Mesh(own(mergeGeometries(list)),own(new T.MeshBasicMaterial({map,transparent:true,opacity:.5,side:T.DoubleSide,depthWrite:false,color:0xf4f8ff})))
  const frame=new T.Mesh(own(mergeGeometries(posts)),own(new T.MeshStandardMaterial({color:0xe9eef6,roughness:.5})))
  net.renderOrder=2
  return [frame,net]
}
// Low tufts, pebbles and flowers have no solid shape. They only dress the ground.
function dressing(id,w,own){
  const r=rng(31),group=new T.Group(),blades=[]
  if(!['forest','castle'].includes(id))return group
  for(let k=0;k<7;k++){
    const a=k*.9,h=.2+.09*(k%3),b=new T.BufferGeometry(),dx=Math.cos(a),dz=Math.sin(a),t=.022
    b.setAttribute('position',new T.Float32BufferAttribute([dx*.03-dz*t,0,dz*.03+dx*t, dx*.03+dz*t,0,dz*.03-dx*t, dx*.15,h,dz*.15],3))
    b.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3))
    b.setAttribute('color',new T.Float32BufferAttribute([.55,.6,.45,.55,.6,.45,1.15,1.2,.9],3))
    blades.push(b)
  }
  const n=420,tufts=new T.InstancedMesh(own(mergeGeometries(blades)),own(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1})),n)
  const m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),c=new T.Color()
  let k=0
  for(let i=0;i<4000&&k<n;i++){
    const x=(r()-.5)*(WIDTH-.6),z=(r()-.5)*(DEPTH-.6)
    let y=0,close=false
    for(const o of w.near(x,z)){y=Math.max(y,topAt(o,x,z));if(Math.hypot(x-o.x,z-o.z)<o.reach+.9)close=true}
    if(y>0||!close&&r()>.25)continue
    tufts.setMatrixAt(k,m.compose(new T.Vector3(x,0,z),q.setFromAxisAngle(up,r()*6.28),new T.Vector3(1,1,1).multiplyScalar(.8+r()*.9)))
    tufts.setColorAt(k++,c.set([0x7fae52,0x94b85c,0x6d9c4c][Math.floor(r()*3)]))
  }
  tufts.count=k;tufts.receiveShadow=true
  own(tufts)
  group.add(tufts)
  return group
}
export async function createField(renderer,map,status){
  const {id,fog}=MAPS[map],look=LOOK[id],props=await loadSet(id),w=world(id)
  const scene=new T.Scene(),owned=[],own=o=>(owned.push(o),o)
  scene.fog=new T.Fog(fog,48,150)
  scene.background=new T.Color(fog)
  scene.add(skyDome(look,own))
  const sun=new T.DirectionalLight(look.sun,look.power),dir=new T.Vector3(...look.dir)
  sun.position.copy(dir).multiplyScalar(2.6)
  // The field never moves, so its shadow is drawn once.
  sun.castShadow=true
  const s=sun.shadow
  s.mapSize.set(3072,2048);s.camera.left=-39;s.camera.right=39;s.camera.top=27;s.camera.bottom=-27;s.camera.near=1;s.camera.far=130
  s.bias=-.0004;s.normalBias=.045;s.radius=2.4;s.autoUpdate=false;s.needsUpdate=true
  scene.add(sun,new T.HemisphereLight(look.fill,look.bounce,look.amount))
  const tile=own(groundTile(id))
  scene.add(groundMesh(id,look,w,tile,own))
  const farTile=own(tile.clone());farTile.repeat.set(110,110);farTile.needsUpdate=true
  const far=new T.Mesh(own(new T.CircleGeometry(220,48)),own(new T.MeshStandardMaterial({map:farTile,color:look.far,roughness:1})))
  far.rotation.x=-Math.PI/2;far.position.y=-.03
  scene.add(far)
  if(id==='port'){
    // The sea starts behind the quay.
    const sea=new T.Mesh(own(new T.PlaneGeometry(440,190)),own(new T.MeshStandardMaterial({color:0x2f86b8,roughness:.22,metalness:.1})))
    sea.rotation.x=-Math.PI/2;sea.position.set(0,-.02,-122.6)
    scene.add(sea)
  }
  scene.add(...netting(own),dressing(id,w,own))

  // ---------------------------------------------------------------- props
  const groups=new Map(),m4=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1),tint=new T.Color()
  const places=layout(id)
  for(const p of places){if(!groups.has(p.kind))groups.set(p.kind,[]);groups.get(p.kind).push(p)}
  const r=rng(77)
  // The wood goes on behind the net.
  const wild={forest:['pine','oak'],castle:[],snow:['snowpine'],arena:[],port:[]}[id]
  for(const kind of wild)for(let k=0;k<(kind==='oak'?16:34);k++){
    const a=r()*6.283,f=1.12+r()*.62,x=Math.cos(a)*(WIDTH/2)*f*1.16,z=Math.sin(a)*(DEPTH/2)*f*1.34
    if(Math.abs(x)<WIDTH/2+3&&Math.abs(z)<DEPTH/2+3||Math.abs(x)>36&&Math.abs(z)<15&&Math.abs(x)<50)continue
    groups.get(kind).push({kind,x,z,turn:r()*6.28,scale:.85+r()*.6,tint:k})
  }
  const solid=new Map(),meshes=[]
  for(const [kind,list] of groups){
    const parts=props[kind]
    if(!parts)throw Error('No model for '+kind)
    for(const part of parts){
      const mesh=new T.InstancedMesh(part.geometry,part.material,list.length)
      list.forEach((p,i)=>{
        const grow=p.scale||(['pine','oak','snowpine'].includes(kind)?.9+((i*7)%5)*.05:1)
        mesh.setMatrixAt(i,m4.compose(new T.Vector3(p.x,0,p.z),q.setFromAxisAngle(up,p.turn),new T.Vector3(1,1,1).multiplyScalar(grow)))
        if(part.tint){const palette=TINTS[id];mesh.setColorAt(i,tint.set(palette[p.tint%palette.length]))}
      })
      mesh.castShadow=mesh.receiveShadow=true
      mesh.computeBoundingSphere()
      own(mesh)
      scene.add(mesh);meshes.push(mesh)
    }
    solid.set(kind,parts.map(part=>new T.Mesh(part.geometry,part.material)))
  }
  for(const part of props.around){
    const mesh=new T.Mesh(part.geometry,part.material)
    mesh.receiveShadow=false
    scene.add(mesh)
  }
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  // Collision shapes are simple. Paint lands on the real surface of the model instead.
  const rayer=new T.Raycaster(),home=new Map(),hits=[],from=new T.Vector3(),way=new T.Vector3()
  for(const o of w.shapes){
    if(home.has(o))continue
    let best=null,low=1e9
    for(const p of groups.get(o.kind)){const d=Math.hypot(p.x-o.x,p.z-o.z);if(d<low){low=d;best=p}}
    home.set(o,best)
  }
  function surface(point,normal,shape){
    const p=shape&&home.get(shape)
    if(!p)return false
    from.copy(point).addScaledVector(normal,.55);way.copy(normal).negate()
    rayer.set(from,way);rayer.near=0;rayer.far=1.25
    hits.length=0
    for(const mesh of solid.get(p.kind)){
      mesh.matrixWorld.compose(new T.Vector3(p.x,0,p.z),q.setFromAxisAngle(up,p.turn),one)
      mesh.raycast(rayer,hits)
    }
    if(!hits.length)return false
    hits.sort((a,b)=>a.distance-b.distance)
    point.copy(hits[0].point)
    normal.copy(hits[0].face.normal).applyQuaternion(q)
    return true
  }
  function dispose(){
    for(const o of owned)o.dispose()
    s.map?.dispose()
    scene.clear()
  }
  return {scene,world:w,sun,surface,dispose,look}
}
