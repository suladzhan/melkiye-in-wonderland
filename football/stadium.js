import * as T from 'three'
import {batchSolids} from '../rendering.js'
import {footballer,matchBall,stadiumLights} from './players.js'
import {X,Z,R,BAR,GOAL,BREAK,HZ} from './match.js'

function paint(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  draw(canvas.getContext('2d'))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

function turf(){
  return paint(2560,1600,c=>{
    c.scale(50,50)
    c.translate(25.6,16)
    c.fillStyle='#208b51'
    c.fillRect(-26,-16,52,32)
    for(let j=0;j<14;j++){
      c.fillStyle=j%2?'#56b846':'#44ac48'
      c.fillRect(-X+2*X*j/14,-Z,2*X/14+.02,Z*2)
    }
    for(let i=0;i<85000;i++){
      c.fillStyle=i%2?'#09281513':'#fcffba16'
      c.fillRect(Math.random()*48-24,Math.random()*28-14,.035,.05)
    }
    const shade=c.createLinearGradient(-10,-14,7,14)
    shade.addColorStop(0,'#13425d52')
    shade.addColorStop(.35,'#ffeb7206')
    shade.addColorStop(.8,'#bcfc9614')
    shade.addColorStop(1,'#01274d4a')
    c.fillStyle=shade
    c.fillRect(-26,-16,52,32)
    c.strokeStyle=c.fillStyle='#f6fff0'
    c.lineWidth=.108
    c.strokeRect(-X,-Z,2*X,2*Z)
    c.fillRect(-.05,-Z,.1,Z*2)
    function arc(x,z,r,a=0,b=2*Math.PI,dot=false){
      c.beginPath();c.arc(x,z,r,a,b)
      if(dot)c.fill()
      else c.stroke()
    }
    arc(0,0,3.65)
    arc(0,0,.17,0,7,true)
    for(let i=0;i<2;i++){
      c.rotate(Math.PI)
      c.strokeRect(X-6,-6.65,6,13.3)
      c.strokeRect(X-2.4,-4.3,2.4,8.6)
      arc(X-4.5,0,.15,0,7,true)
      arc(X-4.5,0,3.1,Math.PI-1.066,Math.PI+1.066)
      arc(X,-Z,.83,Math.PI/2,Math.PI)
      arc(X,Z,.83,Math.PI,1.5*Math.PI)
    }
  })
}

function stadium(scene){
  const blocks=new T.Group()
  scene.add(blocks)
  const cube=new T.BoxGeometry()
  const colors=new Map()
  function box(color,x,y,z,w,h,d){
    if(!colors.has(color))colors.set(color,new T.MeshStandardMaterial({color}))
    const m=new T.Mesh(cube,colors.get(color))
    m.scale.set(w,h,d)
    m.position.set(x,y,z)
    blocks.add(m)
    return m
  }
  const field=new T.Mesh(new T.PlaneGeometry(51.2,32),new T.MeshBasicMaterial({map:turf()}))
  field.rotation.x=-Math.PI/2
  scene.add(field)
  const threads=[]
  function line(...coords){threads.push(...coords)}
  for(const s of [-1,1]){
    const side=X*s,end=(X+1.36)*s
    for(const z of [GOAL,-GOAL]){
      box(0xffffff,side,BAR/2,z,.15,BAR,.15)
      box(0x94b9dc,end,1.01,z,.095,2.02,.095)
      for(let j=0;j<6;j++){
        const x=side+(end-side)*j/5
        line(x,.02,z,x,BAR-.43*j/5,z)
      }
      for(let j=0;j<=9;j++)line(side,BAR*j/9,z,end,2.02*j/9,z)
    }
    box(0xffffff,side,BAR,0,.16,.17,GOAL*2+.22)
    for(let j=0;j<=24;j++){
      const z=-GOAL+GOAL*2*j/24
      line(end,.02,z,end,2.02,z)
      line(end,2.02,z,side,BAR,z)
    }
    for(let j=0;j<=9;j++)line(end,2.02*j/9,-GOAL,end,2.02*j/9,GOAL)
    for(let j=0;j<=5;j++){
      const x=side+(end-side)*j/5
      line(x,BAR-.43*j/5,-GOAL,x,BAR-.43*j/5,GOAL)
    }
    for(const k of [-1,1]){
      box(0xffffff,side,.6,Z*k,.051,1.2,.051)
      box(0xffb721,side+.22*s,1.05,Z*k,.45,.28,.038)
    }
    box(0x203660,0,.38,s*13.52,47,.76,.38)
    box(0x172d4f,s*23,.46,0,.42,.92,27)
    for(let i=0;i<6;i++){
      const color=i%2?0x3768a2:0x264f86
      box(color,0,.22+i*.56,s*(14.48+i*.97),58,.84,1)
      box(color,s*(23.73+i*.97),.22+i*.56,0,1,.84,29)
    }
    for(let j=-5;j<=5;j++)box(0xffc338,s*22.78,.56,j*2.44,.06,.47,1.82)
    for(let j=-3;j<=3;j++)for(let row=0;row<6;row++){
      box(0x1a345b,j*7.8,.25+row*.56,s*(14.48+row*.97),1.42,.85,1)
    }
  }
  const net=new T.BufferGeometry()
  net.setAttribute('position',new T.Float32BufferAttribute(threads,3))
  scene.add(new T.LineSegments(net,new T.LineBasicMaterial({color:0xffffff,opacity:.58,transparent:true})))
  batchSolids(blocks)
  cube.dispose()
  colors.forEach(c=>c.dispose())
  const ad=paint(3072,64,c=>{
    c.textAlign='center'
    c.textBaseline='middle'
    c.font='900 39px Nunito, sans-serif'
    for(let i=0;i<8;i++){
      c.fillStyle=['#164ab1','#ffcc3d','#14449c','#07b3a2'][i%4]
      c.fillRect(i*384,0,384,64)
      c.fillStyle=i%4===1?'#162f6b':'white'
      c.fillText(['★  МЕЛКИЕ  ★','6  ×  6','МИР ЧУДЕС','ВПЕРЁД!'][i%4],192+i*384,34)
    }
  })
  const board=new T.Mesh(new T.PlaneGeometry(46,.74),new T.MeshBasicMaterial({map:ad}))
  board.position.set(0,.47,-13.1)
  board.rotation.x=-.34
  scene.add(board)

  // Spectators share one coloured mesh per section, including raised scarves.
  const audience=[]
  for(let section=0;section<2;section++){
    const crowd=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),4800)
    const pose=new T.Object3D()
    const palette=[0xe94652,0x1674ff,0xe2efff,0xffc52a,0x7625c8,0x0fc7b9]
    let n=0
    function part(x,y,z,w,h,d,color){
      pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix()
      crowd.setMatrixAt(n,pose.matrix)
      crowd.setColorAt(n++,new T.Color(color))
    }
    for(const s of [-1,1]){
      for(let row=0;row<5;row++){
        for(let j=-37+section;j<38;j+=2){
          const x=j*.63
          if(Math.abs(x%7.8)<.75||Math.abs(x%7.8)>7)continue
          const y=.95+row*.56+Math.random()*.22,z=s*(14.5+row*.97)
          const color=palette[Math.floor(Math.random()*6)]
          part(x,y,z,.33,.4,.27,color)
          part(x,y+.45,z,.235,.25,.22,j%3?0xd89566:0x9b5938)
          part(x,y+.572,z,.258,.179,.237,j%4?0x332238:color)
          if(Math.random()<.25)part(x,y+.89,z,.64,.118,.09,color)
        }
        for(let j=-20+section;j<=20;j+=2){
          const x=s*(23.8+row*.97),z=j*.65,y=1.1+row*.56
          part(x,y,z,.28,.4,.31,palette[Math.floor(Math.random()*6)])
          part(x,y+.42,z,.22,.26,.24,0xb97549)
        }
      }
    }
    crowd.count=n
    audience.push(crowd)
    scene.add(crowd)
  }
  return audience
}

function ring(scene,color,inside,outside){
  const mesh=new T.Mesh(new T.RingGeometry(inside,outside,48),new T.MeshBasicMaterial({color}))
  mesh.rotation.x=-Math.PI/2
  scene.add(mesh)
  return mesh
}

export function createPitch(renderer,m){
  const scene=new T.Scene()
  scene.background=new T.Color(0x1a3668)
  stadiumLights(scene)
  const audience=stadium(scene)
  const camera=new T.OrthographicCamera(-24,24,14,-14,.1,120)
  const marker=ring(scene,0xffe329,.805,.982)
  const target=ring(scene,0xffffff,.68,.75)
  const ball=matchBall()
  ball.scale.multiplyScalar(R*1.18)
  scene.add(ball)
  const players=m.players.map(p=>footballer(p))
  players.forEach(f=>scene.add(f.root))
  const shadows=new T.InstancedMesh(new T.CircleGeometry(1,18),
    new T.MeshBasicMaterial({color:0x0b2a3a,transparent:true,opacity:.32,depthWrite:false}),13)
  shadows.frustumCulled=false
  scene.add(shadows)
  const stamp=new T.Object3D(),projected=new T.Vector3()
  stamp.rotation.x=-Math.PI/2
  function shadow(i,x,z,r){
    stamp.position.set(x+r*.32,.013,z-r*.3)
    stamp.scale.set(r,r*.68,1)
    stamp.updateMatrix()
    shadows.setMatrixAt(i,stamp.matrix)
  }
  const personal=players[0].root
  const cursor={x:0,z:0,top:0}
  const carrier={x:0,z:0,top:0}
  function projectPlayer(root,pos){
    projected.copy(root.position).project(camera)
    pos.x=innerWidth*(1+projected.x)/2
    pos.z=innerHeight*(1-projected.y)/2
    projected.copy(root.position)
    projected.y+=2.12*root.scale.y
    projected.project(camera)
    pos.top=innerHeight*(1-projected.y)/2
  }
  function draw(still,dt){
    const t=m.elapsed
    const aspect=innerWidth/innerHeight
    const rest=m.phase==='break',goal=m.phase==='goal'
    const progress=rest?(BREAK-m.wait)/HZ:0
    const close=rest?Math.min(1,progress/3,m.wait/HZ/3):0
    const width=Math.max(48,aspect*23.6)*(1-.44*close)
    camera.right=width/2;camera.left=-width/2
    camera.top=camera.right/aspect;camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    camera.position.set(0,30-13*close,26+7*close)
    camera.lookAt(0,0,close*6)
    camera.updateMatrixWorld()
    for(const p of m.players){
      const f=players[p.i]
      const moving=Math.hypot(p.vx,p.vz)
      const celebrate=(goal&&m.lastGoal.team===p.team)||(m.phase==='end'&&m.winner===p.team)
      const walk=Math.min(1,progress/3.6)
      const x=T.MathUtils.lerp(p.x,(p.team?1:-1)*(1.7+p.role*1.72),walk)
      const z=T.MathUtils.lerp(p.z,7+Math.sin(p.role*1.2)*.65,walk)
      f.root.position.set(x,0,z)
      const angle=rest&&walk===1?Math.PI+.26*Math.sin(t+p.i):
        rest?Math.atan2(p.x-x,p.z-z):celebrate?Math.PI:Math.atan2(-p.fx,-p.fz)
      const delta=angle-f.root.rotation.y
      f.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(still||t<.05?1:1-Math.exp(-22*dt))
      const running=m.phase==='play'?moving:rest&&walk<1?3:0
      f.pose(still?0:t,running,rest?t*8:p.stride,m.phase==='play'?p.kick:0,
        m.phase==='play'?p.dive/.36:0,celebrate&&!still?1:0,rest&&walk===1?1:0)
      shadow(p.i,x,z,.68)
    }
    marker.position.set(personal.position.x,.032,personal.position.z)
    marker.visible=!rest
    const receiver=m.ball.target
    target.visible=!!receiver&&!receiver.team&&!rest
    if(target.visible)target.position.set(receiver.x,.025,receiver.z)
    const b=m.ball
    const juggle=rest&&progress>3.6
    ball.position.set(juggle?0:b.x,juggle?R+2.1*Math.abs(Math.sin(t*3)):b.y,juggle?7:b.z)
    ball.rotation.x=ball.position.z/R
    ball.rotation.z=-ball.position.x/R+(juggle?t*3:0)
    shadow(12,ball.position.x,ball.position.z,.29)
    shadows.instanceMatrix.needsUpdate=true
    audience.forEach((crowd,i)=>{crowd.position.y=still?0:Math.sin(6*t+i*Math.PI)*(goal?.27:.05)})
    projectPlayer(personal,cursor)
    if(b.owner&&b.owner.i!==0)projectPlayer(players[b.owner.i].root,carrier)
    renderer.render(scene,camera)
  }
  function dispose(){
    players.forEach(f=>f.dispose())
    ball.removeFromParent()
    scene.traverse(n=>{
      if(n.isInstancedMesh)n.dispose()
      n.geometry?.dispose()
      n.material?.map?.dispose()
      n.material?.dispose()
    })
    scene.clear()
  }
  return {draw,dispose,cursor,carrier}
}
