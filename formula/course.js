import * as T from 'three'
import {EDGE,WALL,clamp} from './tracks.js'
import {drawing} from './models.js'

// Static ribbons follow exactly the same sampled surface as the tyres.
// [distance from centre, height, colour]. The split strips keep kerbs crisp.
function ribbon(track,section,material,repeat,along=repeat){
  const position=[],uv=[],colors=[],indices=[],color=new T.Color()
  const width=section.length
  for(let i=0;i<=track.points.length;i++){
    const p=track.at(i)
    for(let j=0;j<width;j++){
      const [x,y,tint]=section[j]
      position.push(p.x-p.fz*x,p.y+y,p.z+p.fx*x)
      color.set(tint)
      colors.push(color.r,color.g,color.b)
      const u=repeat?(x-section[0][0])/repeat:j/(width-1),v=i*track.ds/along
      if(section[0][0]===section[1][0])uv.push(-v,u)
      else uv.push(u,v)
      if(i&&j){
        const k=i*width+j
        indices.push(k-width-1,k-width,k,k,k-1,k-width-1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return new T.Mesh(geo,material)
}
function pattern(w,h,paint){
  const tex=drawing(w,h,paint)
  tex.wrapT=tex.wrapS=T.RepeatWrapping
  tex.anisotropy=4
  return tex
}
function kerbs(){
  return pattern(64,256,(ctx,w,h)=>{
    ctx.fillStyle='#f2eee5';ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#e21423';ctx.fillRect(0,0,w,h/2)
    ctx.fillStyle='#23141347'
    for(let y=0;y<h;y+=16)ctx.fillRect(0,y,w,2)
  })
}
function markings(){
  return pattern(1024,256,(ctx,w,h)=>{
    ctx.fillStyle='#192436';ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#eac136';ctx.fillRect(0,0,w,19)
    ctx.fillStyle='white';ctx.font='italic 900 124px Nunito'
    ctx.fillText('GRAND PRIX',100,177)
    ctx.fillStyle='#ff3049'
    for(let i=0;i<3;i++){
      ctx.beginPath()
      ctx.moveTo(817+i*53,180);ctx.lineTo(879+i*53,78);ctx.lineTo(918+i*53,78);ctx.lineTo(856+i*53,180)
      ctx.fill()
    }
  })
}
function fencing(){
  return pattern(256,128,(ctx,w,h)=>{
    ctx.fillStyle='#343d47';ctx.fillRect(0,0,6,h);ctx.fillRect(0,h-5,w,5)
    ctx.strokeStyle='#273340c0';ctx.lineWidth=1.25
    ctx.beginPath()
    for(let x=-128;x<384;x+=12){
      ctx.moveTo(x,0);ctx.lineTo(x+128,h);ctx.moveTo(x,0);ctx.lineTo(x-128,h)
    }
    ctx.stroke()
  })
}

export function buildCourse(scene,track,assets,own){
  const {terrain,id}=track.config
  const sand=terrain==='sand',city=terrain==='city'
  const land=sand?0xffd9a1:city?0x989b99:0x9db27e
  const accent=[0x0c887e,0x287cbd,0x3060aa,0x225746,0x964134][id%5]
  const mat=(map,other={})=>own(new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,...other}))
  const road=mat(assets.asphalt,{roughness:.91})
  const field=mat(assets.field),solid=mat(null)
  const curb=mat(own(kerbs())),wall=mat(own(markings()))
  const fence=mat(own(fencing()),{transparent:true,depthWrite:false})
  function strip(section,material,repeat,along){
    const mesh=ribbon(track,section,material,repeat,along)
    own(mesh.geometry)
    scene.add(mesh)
  }
  // Darker rubber where wheels run, a painted white edge and a flat escape strip.
  const surface=[[0,0,0x999999],[.65,0,0x959595],[.96,0,0x777777],[1.3,0,0x969696],
    [4.5,0,0xa2a2a2],[EDGE,0,0xadadad]]
  strip([...surface.slice(1).reverse().map(([x,y,c])=>[-x,y,c]),...surface],road,5.1)
  for(const side of [-1,1]){
    function sideStrip(points,m,size,length){
      strip(points.map(([x,y,c])=>[x*side,y,c]),m,size,length)
    }
    sideStrip([[EDGE-.17,.009,0xffffff],[EDGE,.009,0xffffff]],solid,1)
    sideStrip([[EDGE,.009,0xb6b6b6],[EDGE+.68,.046,0xffffff],[EDGE+.82,.01,0x969696]],curb,0,4)
    sideStrip([[EDGE+.82,0,accent],[9.2,0,accent],[9.21,0,0xb8ae9d],[11,0,0xb0ac9c],[WALL,0,0x605950]],road,4)
    sideStrip([[WALL,0,0x999999],[WALL,1.08,0xffffff]],wall,0,side*5.8)
    sideStrip([[WALL,1.08,0xbfc4c4],[WALL+.45,1.08,0x999ea0],[WALL+.45,0,0x707880]],solid,1)
    sideStrip([[WALL+.22,1,0xffffff],[WALL+.22,3.48,0xffffff]],fence,0,5)
    sideStrip([[WALL,-.04,land],[21,-.1,land],[37,-1.9,land],[65,-8,land],[95,-36,land]],field,16)
  }
  const base=new T.Mesh(own(new T.PlaneGeometry(3200,3200)),own(new T.MeshLambertMaterial({color:land})))
  base.rotation.x=-Math.PI/2;base.position.y=-34
  scene.add(base)

  const p={},dummy=new T.Object3D()
  function matrix(s,offset,turn=0,scale=1,y=0,grade=false){
    track.sample(s,offset,p)
    dummy.position.set(p.x,p.y+y,p.z)
    dummy.rotation.set(grade?-Math.atan(p.grade):0,Math.atan2(p.fx,p.fz),0,'YXZ')
    dummy.rotateY(turn)
    dummy.scale.setScalar(scale)
    dummy.updateMatrix()
    return dummy.matrix.clone()
  }
  const batches=[]
  function instances(geometry,material,transforms,bounds){
    if(!transforms.length)return
    const batch=own(new T.InstancedMesh(geometry,material,transforms.length))
    transforms.forEach((m,i)=>batch.setMatrixAt(i,m))
    if(bounds){
      batch.frustumCulled=false
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      batches.push({batch,transforms,bounds})
    }
    scene.add(batch)
  }
  function place(name,transforms){
    if(!transforms.length)return
    const src=assets[name]
    src.updateMatrixWorld()
    const sphere=new T.Box3().setFromObject(src).getBoundingSphere(new T.Sphere())
    const bounds=transforms.map(m=>sphere.clone().applyMatrix4(m))
    src.traverse(node=>{
      if(node.isMesh)instances(node.geometry,node.material,transforms.map(m=>m.clone().multiply(node.matrixWorld)),bounds)
    })
  }
  const line=own(new T.PlaneGeometry(1,1))
  const white=own(new T.MeshBasicMaterial({color:0xffffff}))
  const grid=[]
  function paint(s,offset,w,h){
    const m=matrix(s,offset,0,1,.018,true)
    return m.multiply(new T.Matrix4().makeRotationX(-Math.PI/2)).scale(new T.Vector3(w,h,1))
  }
  for(let i=0;i<12;i++){
    const s=-1-i*7,x=i%2?-2.9:2.9
    grid.push(paint(s,x,2.86,.15),paint(s-.53,x-1.36,.15,1.12),paint(s-.53,x+1.36,.15,1.12))
  }
  instances(line,white,grid)
  const checker=own(pattern(64,64,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,64,64)
    c.fillStyle='#12161b';c.fillRect(0,0,32,32);c.fillRect(32,32,32,32)
  }))
  checker.repeat.x=16
  instances(line,own(new T.MeshBasicMaterial({map:checker})),[paint(0,0,2*EDGE,.9)])

  // GLBs face +Z. Keep repeated facilities aligned with the start straight.
  const stands=[],pits=[],masts=[],posts=[]
  for(let i=-4;i<=4;i++){
    stands.push(matrix(i*20,-19,-Math.PI/2))
    pits.push(matrix(i*12,20,Math.PI/2))
  }
  place('grandstand',stands)
  place('pit-garage',pits)
  const gantry=assets['start-gantry'].clone()
  gantry.applyMatrix4(matrix(0,0,Math.PI,1.06))
  const signals=[]
  gantry.traverse(node=>{
    if(node.isMesh&&node.material.name.startsWith('lamp_')){
      node.material=own(node.material.clone())
      signals.push(node.material)
    }
  })
  scene.add(gantry)
  place('track-footbridge',[matrix(track.length*.46,0,Math.PI,1.09,0,true)])
  for(let s=110;s<track.length-90;s+=city?68:154){
    masts.push(matrix(s,14.4,Math.PI/2))
    posts.push(matrix(s+17,-14.5,-Math.PI/2))
  }
  place('floodlight-mast',masts)
  place('marshal-post',posts)
  // Match the boards to the actual braking zones of this layout.
  for(const distance of [100,50]){
    const boards=[]
    let last=-100
    for(let i=0;i<track.points.length;i++){
      const s=i*track.ds
      if(track.at(i).limit<48&&track.at(i-1).limit>=48&&s-last>118){
        const side=track.at(i+6).bend>0?-1:1
        const board=matrix(s-distance,side*10.8,Math.PI,1,1.85)
        boards.push(board.scale(new T.Vector3(1.95,1.16,1)))
        last=s
      }
    }
    const map=own(drawing(256,128,(ctx,w,h)=>{
      ctx.fillStyle='white';ctx.fillRect(0,0,w,h)
      ctx.textAlign='center';ctx.fillStyle='#131923';ctx.font='900 108px Nunito'
      ctx.fillText(distance,w/2,100)
    }))
    instances(line,own(new T.MeshBasicMaterial({map})),boards)
  }
  let seed=407+id
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  // Keep bulky scenery away from neighbouring hairpins.
  for(const name of assets.trees){
    const tower=name==='office-tower',rock=name==='rock-outcrop'
    const step=tower?55:rock?25:13
    const objects=[]
    for(let s=130;s<track.length-125;s+=step){
      for(const side of [-1,1]){
        if(random()<(tower?.42:.14))continue
        const x=side*((tower?46:rock?32:18)+random()*(tower?42:17))
        const scale=tower?.5+random()*1.14:rock?1.9+random()*2.6:.62+random()*.67
        const m=matrix(s,x,tower?0:random()*6.28,scale,tower?-10:rock?-2:-1.15)
        let safe=true
        const radius=tower?16+scale*24:rock?15+scale*3:16
        for(let j=0;j<track.points.length;j+=4){
          const q=track.points[j]
          if((q.x-p.x)**2+(q.z-p.z)**2<radius**2){safe=false;break}
        }
        if(safe)objects.push(m)
      }
    }
    place(name,objects)
  }
  // A single frustum test for an entire forest would submit every tree.
  // Pack only the visible instances into the front of each reusable buffer.
  const frustum=new T.Frustum(),matrixVP=new T.Matrix4()
  return (race,camera)=>{
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrixVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const {batch,transforms,bounds} of batches){
      let count=0
      for(let i=0;i<bounds.length;i++){
        const b=bounds[i]
        if(b.center.distanceToSquared(camera.position)>(425+b.radius)**2||!frustum.intersectsSphere(b))continue
        batch.setMatrixAt(count++,transforms[i])
      }
      batch.visible=count>0
      batch.count=count
      if(count)batch.instanceMatrix.needsUpdate=true
    }
    for(const lamp of signals)lamp.emissiveIntensity=(lamp.name==='lamp_red'?race.countdown>0:!race.countdown&&race.time<2)?5:0
  }
}
