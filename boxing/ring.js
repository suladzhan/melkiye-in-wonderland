import * as T from 'three'
import arenaURL from '../assets/arena.web.glb?url'
import {loader} from '../scenery.js'
import {boxerFigure,REFEREE} from './figure.js'
import {actor} from './poses.js'
import {HZ,REST,LEVELS} from './rules.js'

let arena
export async function loadArena(){if(!arena)arena=(await loader.loadAsync(arenaURL)).scene}

const FLOOR=-1.08
const clamp=T.MathUtils.clamp,smooth=T.MathUtils.smoothstep,mix=T.MathUtils.lerp
function paint(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  draw(c)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return {map,c,w,h}
}
function star(c,x,y,r,n=5,inner=.46){
  c.beginPath()
  for(let i=0;i<n*2;i++){
    const a=i*Math.PI/n-Math.PI/2,q=i%2?r*inner:r
    c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)
  }
  c.closePath()
}
function canvasFloor(){
  return paint(1536,1536,c=>{
    const g=c.createRadialGradient(768,768,80,768,768,1080)
    g.addColorStop(0,'#eef3fb');g.addColorStop(.62,'#c9d6ea');g.addColorStop(1,'#8fa5cc')
    c.fillStyle=g;c.fillRect(0,0,1536,1536)
    // Fabric weave and scuffs keep the camera from sliding over a blank plane.
    for(let i=0;i<26000;i++){c.fillStyle=i%2?'#33507a0e':'#ffffff1c';c.fillRect(Math.random()*1536,Math.random()*1536,1+Math.random()*5,1)}
    for(let i=0;i<70;i++){
      c.strokeStyle='#4c5f8312';c.lineWidth=3+Math.random()*7
      c.beginPath();const x=220+Math.random()*1100,y=220+Math.random()*1100
      c.arc(x,y,20+Math.random()*80,Math.random()*6,Math.random()*6+1);c.stroke()
    }
    c.lineWidth=16;c.strokeStyle='#1b3c8f';c.strokeRect(96,96,1344,1344)
    c.fillStyle='#d8232f';c.beginPath();c.moveTo(104,1432);c.lineTo(104,1130);c.lineTo(406,1432);c.fill()
    c.fillStyle='#1f54d6';c.beginPath();c.moveTo(1432,104);c.lineTo(1432,406);c.lineTo(1130,104);c.fill()
    c.translate(768,768)
    c.lineWidth=20;c.strokeStyle='#1b3c8f';c.beginPath();c.arc(0,0,322,0,7);c.stroke()
    c.lineWidth=7;c.strokeStyle='#e8a91e';c.beginPath();c.arc(0,0,296,0,7);c.stroke()
    c.fillStyle='#1b3c8f';c.textAlign='center';c.textBaseline='middle'
    c.font='900 116px Nunito';c.fillText('МЕЛКИЕ',0,-20,520)
    c.font='900 52px Nunito';c.fillStyle='#d8232f';c.fillText('КИКБОКСИНГ',0,66,470)
    c.fillStyle='#e8a91e'
    for(const x of [-92,0,92]){star(c,x,-146+Math.abs(x)*.16,x?30:42);c.fill()}
    star(c,0,160,30);c.fill()
    c.font='900 58px Nunito';c.fillStyle='#1b3c8fcc'
    for(let i=0;i<4;i++){c.fillText('★ МИР ЧУДЕС ★',0,520);c.rotate(Math.PI/2)}
  }).map
}
function spectators(scene){
  const groups=[]
  const palette=[0x47546f,0x6b3540,0x2f4e79,0x72603a,0x4b3a69,0x2f6661,0x8a8fa0,0x24293c]
  const skins=[0xb98259,0x8a5539,0x6b3f2c,0xc99673],hairs=[0x17121a,0x3a2519,0x6e4b26,0x20242f]
  // Only the two front rows are round. Further back a quarter of the triangles is enough.
  const round=new T.IcosahedronGeometry(1,1),plain=new T.IcosahedronGeometry(1,0)
  plain.setAttribute('normal',plain.attributes.position.clone())
  for(let section=0;section<3;section++)for(const near of [true,false]){
    const mesh=new T.InstancedMesh(near?round:plain,new T.MeshLambertMaterial(),1600)
    const o=new T.Object3D(),color=new T.Color()
    let n=0
    const part=(x,y,z,w,h,d,c)=>{
      if(n>=1600)return
      o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix()
      mesh.setMatrixAt(n,o.matrix);mesh.setColorAt(n++,color.set(c))
    }
    for(const side of [0,1,3])for(let row=near?0:2;row<(near?2:9);row++){
      const width=12.6+row*.5
      for(let u=-width+(section+row%2*.5)*.72;u<width;u+=2.16){
        if(Math.random()<.07)continue
        const j=u+(Math.random()-.5)*.16,d=9.5+row*1.02,y=FLOOR+.78+row*.46+Math.random()*.12
        const x=side===0?j:side===1?d:-d,z=side===0?d:j
        const c=palette[Math.floor(Math.random()*8)]
        part(x,y,z,.27,.4,.25,c)
        part(x,y+.5,z,.165,.2,.165,skins[Math.floor(Math.random()*4)])
        part(x,y+.58,z,.18,.15,.18,hairs[Math.floor(Math.random()*4)])
        if(Math.random()<.16)for(const s of [-1,1])part(x+(side===0?s*.27:0),y+.62,z+(side===0?0:s*.27),.065,.3,.065,c)
      }
    }
    mesh.count=n
    mesh.frustumCulled=false
    scene.add(mesh)
    mesh.userData.section=section
    groups.push(mesh)
  }
  return groups
}
function particles(scene,count,size,map){
  const g=new T.BufferGeometry()
  const pos=new Float32Array(count*3).fill(-99),col=new Float32Array(count*3)
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
  g.setAttribute('color',new T.BufferAttribute(col,3).setUsage(T.DynamicDrawUsage))
  const mesh=new T.Points(g,new T.PointsMaterial({size,map,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  mesh.frustumCulled=false
  scene.add(mesh)
  const items=Array.from({length:count},()=>({life:0,max:1,v:new T.Vector3(),c:new T.Color(),drag:0,fall:0}))
  let next=0
  return {
    spawn(p,v,c,life,fall=5){
      const i=next++%count,o=items[i]
      o.life=o.max=life;o.v.copy(v);o.c.set(c);o.fall=fall
      pos.set([p.x,p.y,p.z],i*3)
    },
    update(dt){
      for(let i=0;i<count;i++){
        const o=items[i]
        if(o.life<=0)continue
        o.life-=dt
        o.v.y-=o.fall*dt
        pos[i*3]+=o.v.x*dt;pos[i*3+1]+=o.v.y*dt;pos[i*3+2]+=o.v.z*dt
        const k=Math.max(0,o.life/o.max)
        col[i*3]=o.c.r*k;col[i*3+1]=o.c.g*k;col[i*3+2]=o.c.b*k
        if(o.life<=0)pos[i*3+1]=-99
      }
      g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
    }
  }
}
const css=n=>'#'+n.toString(16).padStart(6,'0')

export function createRing(renderer,m,faces){
  const scene=new T.Scene()
  scene.background=new T.Color(0x060a1a)
  scene.fog=new T.Fog(0x0a1130,15,44)
  const [hero,rival]=m.fighters
  const own=[]
  const keep=o=>{own.push(o);return o}

  // ------------------------------------------------------------------ set
  const set=arena.clone()
  scene.add(set)
  let stool
  // Ropes and posts between the camera and the hero are not drawn.
  const near={value:0}
  set.traverse(n=>{
    if(!n.isMesh)return
    if(['Platform','Ropes','Posts','Seat'].includes(n.name))n.receiveShadow=true
    if(['Posts','Seat'].includes(n.name))n.castShadow=true
    if(n.name==='Ropes'||n.name==='Posts'){
      n.material=keep(n.material.clone())
      n.material.onBeforeCompile=s=>{
        s.uniforms.near=near
        s.fragmentShader='uniform float near;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','if(length(vViewPosition)<near)discard;')
      }
    }
    if(n.name==='Lamps'||n.name==='Neon')n.material=keep(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false}))
  })
  stool=set.getObjectByName('Stool')
  const stools=[stool,stool.clone()]
  set.add(stools[1])
  stools.forEach((s,i)=>s.position.set(i?2.32:-2.32,0,i?-2.32:2.32))
  const floor=new T.Mesh(new T.PlaneGeometry(7.2,7.2),new T.MeshStandardMaterial({map:canvasFloor(),roughness:.92}))
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true
  scene.add(floor)
  const ground=new T.Mesh(new T.CircleGeometry(40,40),new T.MeshStandardMaterial({color:0x0c1228,roughness:.55}))
  ground.rotation.x=-Math.PI/2;ground.position.y=FLOOR
  scene.add(ground)
  // Apron lettering on all four sides.
  const apron=paint(1536,160,c=>{
    c.textAlign='center';c.textBaseline='middle';c.font='900 104px Nunito';c.lineWidth=10;c.lineJoin='round'
    c.strokeStyle='#0c1a48';c.fillStyle='#ffd23a'
    c.strokeText('★ МЕЛКИЕ · КИКБОКСИНГ ★',768,84,1480);c.fillText('★ МЕЛКИЕ · КИКБОКСИНГ ★',768,84,1480)
  }).map
  for(let i=0;i<4;i++){
    const sign=new T.Mesh(new T.PlaneGeometry(5.4,.56),new T.MeshBasicMaterial({map:apron,transparent:true}))
    const a=i*Math.PI/2
    sign.position.set(Math.sin(a)*3.64,-.56,Math.cos(a)*3.64);sign.rotation.y=a
    scene.add(sign)
  }
  const screen=paint(800,480,()=>{})
  for(const s of [-1,1]){
    const mesh=new T.Mesh(new T.PlaneGeometry(4.8,2.8),new T.MeshBasicMaterial({map:screen.map,toneMapped:false,fog:false}))
    mesh.position.set(s*5.7,FLOOR+3.7,-17.76)
    scene.add(mesh)
  }
  const pictures=faces.map(src=>{const i=new Image();i.onload=()=>{shown=''};i.src=src;return i})
  let shown=''
  function broadcast(){
    const who=['walk','present'].includes(m.phase)?m.who:-1
    const key=who+m.phase+(who<0?m.round:'')
    if(key===shown)return
    shown=key
    const {c}=screen
    const g=c.createLinearGradient(0,0,800,480)
    g.addColorStop(0,who===1?'#0d2f8f':'#8c1522');g.addColorStop(.5,'#0b1230');g.addColorStop(1,who===0?'#8c1522':'#0d2f8f')
    c.fillStyle=g;c.fillRect(0,0,800,480)
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='white'
    const face=(i,x,y,s)=>pictures[i].naturalWidth&&c.drawImage(pictures[i],x-s/2,y-s/2,s,s)
    if(who>=0){
      face(who,400,190,370)
      c.font='900 80px Nunito';c.lineWidth=12;c.strokeStyle='#050a1c'
      c.strokeText(m.fighters[who].name,400,412,770);c.fillText(m.fighters[who].name,400,412,770)
    }else{
      face(0,190,190,330);face(1,610,190,330)
      c.font='900 92px Nunito';c.fillStyle='#ffd23a';c.fillText('VS',400,200)
      c.font='900 46px Nunito';c.fillStyle='white'
      c.fillText(hero.name,200,392,370);c.fillText(rival.name,600,392,370)
      c.font='900 40px Nunito';c.fillStyle='#ffd23a';c.fillText('РАУНД '+m.round,400,448)
    }
    screen.map.needsUpdate=true
  }

  // --------------------------------------------------------------- lights
  scene.add(new T.HemisphereLight(0x9db8ff,0x5a4a55,.82))
  const key=new T.SpotLight(0xfff1da,3.3,0,.62,.55,0)
  key.position.set(-1.1,8.4,2.4)
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  key.shadow.camera.near=4;key.shadow.camera.far=12
  key.shadow.bias=-.0006;key.shadow.normalBias=.025
  scene.add(key,key.target)
  const red=new T.DirectionalLight(0xff6a5e,1.15),blue=new T.DirectionalLight(0x5f93ff,1.55),fill=new T.DirectionalLight(0xffecd6,.95)
  red.position.set(-6,3.4,6);blue.position.set(6,3.6,-6)
  scene.add(red,blue,fill,fill.target)
  const beams=[]
  const cone=new T.CylinderGeometry(.13,1.25,6.4,22,1,true)
  cone.translate(0,-3.2,0)
  for(let i=0;i<8;i++){
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color()},power:{value:.1}},
      vertexShader:'varying vec3 n;varying vec3 e;varying float h;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',
      // A soft rim hides the edge of the cone, and the light dies out near the canvas.
      fragmentShader:'uniform vec3 tint;uniform float power;varying vec3 n;varying vec3 e;varying float h;void main(){float d=max(0.,dot(normalize(n),normalize(e)));gl_FragColor=vec4(tint*power*pow(d,2.2)*h*h,1.);}'})
    const b=new T.Mesh(cone,mat)
    const a=i*Math.PI/4+.39
    b.position.set(Math.cos(a)*3.9,5.1,Math.sin(a)*3.9)
    b.userData.a=a
    scene.add(b);beams.push(b)
  }
  const crowd=spectators(scene)
  const dot=paint(64,64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'white');g.addColorStop(.35,'#ffffffb0');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,64,64)}).map
  const drops=particles(scene,240,.05,dot),sparks=particles(scene,420,.11,dot),flashes=particles(scene,26,.95,dot)
  const burst=paint(256,256,c=>{
    c.translate(128,128)
    c.fillStyle='#ff9d1f';star(c,0,0,122,9,.52);c.fill()
    c.fillStyle='#ffe45c';star(c,0,0,96,9,.5);c.fill()
    c.fillStyle='white';star(c,0,0,60,9,.5);c.fill()
  }).map
  const bangs=[0,1,2].map(()=>{
    const s=new T.Sprite(new T.SpriteMaterial({map:burst,transparent:true,depthTest:false,opacity:0,toneMapped:false,fog:false}))
    s.renderOrder=9;s.userData.t=1;scene.add(s)
    return s
  })
  let bang=0

  // --------------------------------------------------------------- bodies
  const figures=[boxerFigure(hero.data),boxerFigure(rival.data),boxerFigure(REFEREE,{referee:true})]
  figures.forEach(f=>scene.add(f.root))
  const actors=[actor(figures[0],1.08),actor(figures[1],1),actor(figures[2],.99)]
  const headAt=(i,out)=>{
    const f=figures[i]
    out.set(0,i===0?.27:.14,-.02).applyQuaternion(f.frames.Head).add(f.places.Head)
    return f.root.localToWorld(out)
  }
  const kneeAt=(i,out)=>{
    const f=figures[i]
    out.copy(f.places.ShinL).lerp(f.places.ThighL,.3)
    return f.root.localToWorld(out)
  }
  const heads=[new T.Vector3(-1,1.7,1),new T.Vector3(1,1.8,-1)],knees=[new T.Vector3(),new T.Vector3()]

  // --------------------------------------------------------------- camera
  const camera=new T.PerspectiveCamera(56,innerWidth/innerHeight,.045,70)
  const eye=new T.Vector3(),aim=new T.Vector3(),v=new T.Vector3(),v2=new T.Vector3()
  let shot='',time=0,heading=0,shakeT=0,shakeN=0,excite=0,stride=0,dolly=0,flashWait=0,punch=0
  function lens(fov){
    const aspect=innerWidth/innerHeight
    // Keep the horizontal field natural on long phone screens.
    const v=Math.min(fov,2*Math.atan(Math.tan(T.MathUtils.degToRad(47))/aspect)*180/Math.PI)
    if(Math.abs(camera.fov-v)>.01||camera.aspect!==aspect){camera.fov=v;camera.aspect=aspect;camera.updateProjectionMatrix()}
  }
  const cut=name=>{const change=shot!==name;shot=name;return change}
  /** Behind the right shoulder: the hero on the left, the opponent beyond the gloves. */
  function follow(dt,still,zoom){
    const start=cut('follow')
    const gap=Math.hypot(rival.x-hero.x,rival.z-hero.z)
    const want=Math.atan2(hero.fx,hero.fz)
    if(start)heading=want
    // Turning slower than the boxers keeps a circling exchange comfortable to watch.
    heading+=Math.atan2(Math.sin(want-heading),Math.cos(want-heading))*(1-Math.exp(-3.2*dt))
    const a=heading+Math.PI+.9,d=(2.7+.42*gap)*(1+zoom)
    v.set(hero.x+Math.sin(a)*d,2.02+.5*zoom,hero.z+Math.cos(a)*d)
    v2.set(mix(hero.x,rival.x,.5),1.12,mix(hero.z,rival.z,.5))
    const k=start?1:1-Math.exp(-7*dt)
    eye.lerp(v,k);aim.lerp(v2,k)
    lens(47-punch*1.4)
    camera.position.copy(eye)
    if(!still&&shakeT>0){
      const n=shakeN*(shakeT/.3)**2
      camera.position.y+=Math.sin(time*71)*.02*n;camera.position.x+=Math.sin(time*57)*.02*n
    }
    camera.lookAt(aim)
    near.value=eye.distanceTo(v.set(hero.x,1,hero.z))-.55
  }
  function film(name,from,to,fov=38,ease=2.6){
    // Third-person shots start as a cut and then drift.
    if(cut(name)){eye.copy(from);aim.copy(to);dolly=0}
    const k=1-Math.exp(-ease*.016)
    eye.lerp(from,k);aim.lerp(to,k)
    lens(fov)
    camera.position.copy(eye);camera.lookAt(aim)
    near.value=0
  }
  const height=z=>z<-12.9?FLOOR+.84:z<-12.1?mix(FLOOR+.84,FLOOR+.4,(z+12.9)/.8):FLOOR+.4

  function draw(dt,still){
    time+=dt
    shakeT=Math.max(0,shakeT-dt)
    punch=Math.max(0,punch-dt*6)
    excite=Math.max(.12,excite-dt*.35)
    const p=m.phase,states=[{},{},{}]
    const progress=s=>1-m.wait/(s*HZ)
    const live=p==='bell'||p==='fight'
    const moves=[hero,rival].map(f=>f.move&&{id:f.move.id,t:f.move.done?1+(f.move.t-f.move.start)/f.move.end:f.move.t/f.move.start})
    ;[hero,rival].forEach((f,i)=>{
      const s=states[i]
      Object.assign(s,{x:f.x,z:f.z,fx:f.fx,fz:f.fz,vx:f.vx+f.kx,vz:f.vz+f.kz,pose:'stance',block:f.block,dodge:f.dodge,move:moves[i],
        tired:f.stamina<30,shut:f.stun>0?.55:0})
      if(s.move)s.target=s.move.id==='low'?knees[1-i]:heads[1-i]
      if((p==='down'||p==='stop'&&m.method!=='Решение судей')&&!f.down){
        // The winner walks about with raised arms once the last punch is finished.
        if(f.move)Object.assign(s,{blend:9})
        else Object.assign(s,{pose:'raised',walking:.45,stride:time*6.4,turn:7,blend:6,target:null})
      }
      if(p==='rest'){
        const c=i?1:-1
        const leave=REST/HZ-m.wait/HZ
        Object.assign(s,{x:c*2.24,z:-c*2.24,fx:-c*.7,fz:c*.7,pose:m.wait<HZ*1.1?'stand':'sit',floor:m.wait<HZ*1.1?0:1,vx:0,vz:0,block:0,snap:leave<.05,blend:7})
      }
      if(f.down){
        const up=i?clamp((m.count-(f.down.up-3)+(1-m.beat/HZ))/3.4,0,.72):m.effort/100*.72
        Object.assign(s,{floor:1,vx:0,vz:0,block:0,move:null,dodge:null,shut:m.count<5&&p!=='up'?.85:.2,blend:up>0?5:60})
        const u=f.down.t/.95
        if(up>0&&p==='down')Object.assign(s,{pose:'rise',u:up})
        else Object.assign(s,{pose:'fall',u})
      }
      if(p==='up'&&m.lastDown===i)Object.assign(s,{pose:'rise',u:.72+.28*progress(1.7),floor:1-smooth(progress(1.7),.4,.9),blend:9})
      if(p==='stop'&&m.method==='Решение судей')Object.assign(s,{pose:m.winner===i?'hop':'stand',vx:0,vz:0,block:0,move:null})
      if(p==='touch')Object.assign(s,{pose:'touch',vx:0,vz:0,blend:4})
      if(p==='bell')Object.assign(s,{pose:'stance'})
    })
    if(p==='down')m.lastDown=hero.down?0:1
    const [a,b,r]=states
    const ref=m.ref
    Object.assign(r,{x:ref.x,z:ref.z,fx:ref.fx,fz:ref.fz,vx:ref.vx||0,vz:ref.vz||0,pose:'watch',turn:9})
    if(p==='bell')Object.assign(r,{pose:'begin',u:progress(2.1)})
    if(p==='down'){
      if(m.count>0)Object.assign(r,{pose:'count',u:clamp(1-m.beat/(1.08*HZ),0,1),blend:18})
    }
    if(p==='stop'&&m.method!=='Решение судей')r.pose='wave'
    if(p==='rest')Object.assign(r,{x:0,z:0,fx:-.7,fz:.7,vx:0,vz:0,pose:'hips'})
    if(p==='touch')Object.assign(r,{x:.62,z:.62,fx:-.7,fz:-.7,vx:0,vz:0,pose:'watch'})
    figures.forEach((f,i)=>{f.root.visible=true})

    if(p==='walk'||p==='present'){
      const who=m.who,s=states[who],o=states[1-who],c=who?1:-1
      figures[0].root.visible=who===0
      Object.assign(r,{x:c*-.35,z:-1.35,fx:0,fz:1,vx:0,vz:0,pose:'hips'})
      if(who===0)Object.assign(o,{x:2.0,z:-2.1,fx:-.5,fz:.85,pose:'hips',vx:0,vz:0,move:null})
      if(p==='walk'){
        const u=progress(4.4),z=-16.5+8.3*u
        stride=u*8.3*3.1
        Object.assign(s,{x:0,z,fx:0,fz:1,vx:0,vz:1.9,pose:u>.52&&u<.8?'raised':'walk',walking:u>.52&&u<.8?.3:1,stride,move:null,blend:6,rate:1.15})
      }else{
        const t=4.6-m.wait/HZ
        Object.assign(s,{x:c*.95,z:-.5,fx:c*-.12,fz:.99,vx:0,vz:0,pose:t<1.35||t>3.5?'raised':'stance',blend:9,move:null,snap:t<.03})
        // A short burst of shadow boxing for the cameras.
        const list=who?['jab','cross','hook','upper']:['jab','cross','high','hook'],start=1.6,each=.47
        const n=Math.floor((t-start)/each)
        if(t>start&&n<list.length)s.move={id:list[n],t:((t-start)/each-n)*2}
      }
    }
    if(p==='result'){
      const w=m.winner
      Object.assign(r,{x:0,z:-.15,fx:0,fz:1,vx:0,vz:0,pose:'lift',side:w===null?0:w===0?1:-1})
      Object.assign(a,{x:-.76,z:0,fx:0,fz:1,vx:0,vz:0,pose:w===0||w===null?'winner':'loser',side:-1,block:0,move:null})
      Object.assign(b,{x:.76,z:0,fx:0,fz:1,vx:0,vz:0,pose:w===1||w===null?'winner':'loser',side:1,block:0,move:null})
      if(time%1.1<dt&&w===0)firework()
    }
    actors.forEach((x,i)=>x.update(dt,states[i]))
    figures.forEach((f,i)=>{
      const walking=p==='walk'&&m.who===i
      f.root.position.y=walking?height(states[i].z):0
      f.root.updateMatrixWorld(true)
      if(i<2){headAt(i,heads[i]);kneeAt(i,knees[i])}
    })
    const rest=p==='rest'
    stools.forEach((s,i)=>{s.visible=rest||p==='present'&&i!==m.who})

    // ------------------------------------------------------ choose a shot
    if(live)follow(dt,still,p==='bell'&&!still?.55*(1-smooth(progress(2.1),0,.75)):0)
    else if(p==='walk'){
      const z=states[m.who].z,u=progress(4.4)
      v.set(1.15-1.5*u,height(z)+1.25+.5*u,z+3.9-.9*u);v2.set(0,height(z)+1.32,z)
      if(shot!=='walk'+m.who)cut('')
      film('walk'+m.who,v,v2,42,9)
    }else if(p==='present'){
      const s=states[m.who],u=progress(4.6),q=(m.who?.62:-.62)*(1-1.7*u)
      v.set(s.x+Math.sin(q)*2.9,.95+.5*u,s.z+Math.cos(q)*2.9);v2.set(s.x+(innerWidth>innerHeight?-.42:0),1.22,s.z)
      film('present'+m.who,v,v2,44,6)
    }else if(p==='touch'){
      const u=progress(2.6)
      v.set(-2.5+.5*u,1.62,-2.5+.5*u);v2.set(0,1.28,0)
      film('touch',v,v2,40,4)
    }else if(rest){
      const u=progress(REST/HZ)
      v.set(-.15-.35*u,1.15,.85+.2*u);v2.set(-2.05,.98,1.28)
      film('rest'+m.round,v,v2,46,3)
    }else if(p==='down'||p==='up'||p==='stop'&&m.method!=='Решение судей'){
      // Across the fallen boxer, towards the counting referee.
      const f=m.fighters[p==='stop'?m.last:m.lastDown],s=ref.side
      v.set(f.x+f.fz*s*3.1-f.fx*.5,1.85,f.z-f.fx*s*3.1-f.fz*.5);v2.set(f.x+f.fx*.1,hero.down&&p==='down'?.5:.86,f.z+f.fz*.1) // Clear of the button.
      film('down',v,v2,54,3)
      near.value=eye.distanceTo(v.set(f.x,.3,f.z))-1
    }else if(p==='stop'){
      v.set(2.4,1.9,2.6);v2.set(0,1.1,0)
      film('stop',v,v2,48,3)
    }else if(p==='result'){
      const q=Math.sin(time*.32)*.3
      v.set(Math.sin(q)*2.8+.15,1.42,Math.cos(q)*2.8);v2.set(innerWidth>innerHeight?.66:0,1.2,0)
      film('result',v,v2,55,3)
    }

    // ---------------------------------------------------------- atmosphere
    const show=p==='walk'||p==='present'||p==='result'
    key.target.position.set((hero.x+rival.x)*.3,0,(hero.z+rival.z)*.3)
    if(p==='walk'){key.position.set(0,7.5,states[m.who].z+3);key.target.position.set(0,0,states[m.who].z)}
    else key.position.set(-1.1,8.4,2.4)
    fill.position.copy(camera.position).add(v.set(0,1.5,0));fill.target.position.copy(aim)
    beams.forEach((b,i)=>{
      const sweep=show&&!still?Math.sin(time*1.25+i*1.7)*.5:Math.sin(time*.3+i)*.06
      b.rotation.set(0,-b.userData.a,0);b.rotateZ(-.52+sweep)
      b.material.uniforms.tint.value.setHex(show?(m.who===1&&p!=='result'?0x5f93ff:i%2?0xff5a4a:0xffc83a):0xcfe0ff)
      b.material.uniforms.power.value=show?.42:.13
    })
    crowd.forEach(c=>{const i=c.userData.section;c.position.y=still?0:Math.max(0,Math.sin(time*(5+4*excite)+i*2.1))*(.03+.2*Math.max(0,excite-.12))})
    flashWait-=dt
    if(flashWait<=0&&!still){
      flashWait=(show?.05:.3)/(.4+excite)*(.4+Math.random())
      const side=Math.floor(Math.random()*3),u=(Math.random()-.5)*24,row=Math.random()*8,d=9.4+row*1.02
      v.set(side===0?u:side===1?d:-d,FLOOR+1.4+row*.46,side===0?d:u)
      flashes.spawn(v,v2.set(0,0,0),0xffffff,.13,0)
    }
    if(p==='walk'&&!still)for(const s of [-1,1])for(let i=0;i<3;i++){
      v.set(s*3.4,FLOOR+.9,-13.1)
      v2.set((Math.random()-.5)*1.1,4.4+Math.random()*2.6,(Math.random()-.5)*1.1)
      sparks.spawn(v,v2,Math.random()<.5?0xffc04a:0xff8a2a,.75+Math.random()*.4,7)
    }
    drops.update(dt);sparks.update(dt);flashes.update(dt)
    for(const s of bangs){
      const t=s.userData.t+=dt/.19
      s.material.opacity=t<1?(1-t**3)*s.userData.k:0
      s.scale.setScalar(s.userData.size*(.45+.75*Math.min(1,t*1.4)))
      s.visible=t<1
    }
    broadcast()
    renderer.render(scene,camera)
  }
  function firework(){
    const c=[0xffc83a,0xff5a6e,0x5fd0ff,0x9bff7a][Math.floor(Math.random()*4)]
    v.set((Math.random()-.5)*6,3.1+Math.random()*1.4,-3.6-Math.random()*2)
    for(let i=0;i<60;i++){
      const a=Math.random()*6.28,b=Math.random()*2-1,q=Math.sqrt(1-b*b),n=2.2+Math.random()
      sparks.spawn(v,v2.set(Math.cos(a)*q*n,b*n,Math.sin(a)*q*n),c,1+Math.random()*.4,2.2)
    }
  }
  function impact(e,point,blocked){
    const s=bangs[bang++%3]
    s.position.copy(point)
    s.material.rotation=Math.random()*6
    const own=e.by===0
    Object.assign(s.userData,{t:0,size:(blocked?.2:.28+Math.min(.3,(e.damage||1)*.045))*1.15,k:blocked?.5:.88})
    const n=blocked?3:Math.min(26,6+Math.round(e.damage*3))
    for(let i=0;i<n;i++){
      v2.set((Math.random()-.5)*3+(e.side||0)*-1.2,1+Math.random()*2.2,(Math.random()-.5)*3)
      drops.spawn(point,v2,blocked?0xaecbff:0xdff1ff,.32+Math.random()*.3,8)
    }
  }
  /** Simulation events become body recoil, sparks and noise in the stands. */
  function event(e,still){
    if(e.type==='hit'||e.type==='block'){
      const who=e.who,blocked=e.type==='block',by=1-who
      const spec={hook:-1,jab:-1}[e.id]||1
      actors[who].shake({...e,side:spec,guard:blocked})
      const low=e.id==='low'
      v.copy(low?knees[who]:heads[who])
      const f=m.fighters[who]
      v.x+=f.fx*(low?.12:blocked?.34:.2);v.z+=f.fz*(low?.12:blocked?.34:.2);v.y-=low?0:.05
      impact({...e,by,side:spec},v.clone(),blocked)
      if(who===0){shakeT=.3;shakeN=blocked?.35:Math.min(1.7,.5+e.damage*.17)}
      else if(e.heavy){shakeT=.16;shakeN=.35;punch=1}
      excite=Math.min(1.4,excite+(blocked?.02:.05+e.damage*.035))
    }
    if(e.type==='down')excite=1.6
    if(e.type==='stop'||e.type==='result')excite=1.8
    if(e.type==='evade')excite=Math.min(1.4,excite+.12)
    if(['bell','fight','rest','touch','result'].includes(e.type))actors.forEach(a=>a.reset())
  }
  function dispose(){
    figures.forEach(f=>f.dispose())
    set.removeFromParent()
    own.forEach(o=>o.dispose())
    scene.traverse(n=>{
      if(n.isInstancedMesh)n.dispose()
      n.geometry?.dispose()
      const mats=n.material?[n.material].flat():[]
      for(const x of mats){x.map?.dispose();x.dispose()}
    })
    key.dispose();key.shadow.map?.dispose()
    scene.clear()
  }
  // Draw everything once behind the menu. Otherwise each first appearance stalls the bout.
  draw(0,true)
  const hiddenNodes=[],culled=[]
  scene.traverse(n=>{
    if(!n.visible){n.visible=true;hiddenNodes.push(n)}
    if(n.frustumCulled){n.frustumCulled=false;culled.push(n)}
  })
  renderer.render(scene,camera)
  hiddenNodes.forEach(n=>{n.visible=false})
  culled.forEach(n=>{n.frustumCulled=true})
  shot=''
  /** Stick and keys follow the screen. Returns [ahead, side] relative to the opponent. */
  function steer(x,y){
    camera.getWorldDirection(v)
    const n=Math.hypot(v.x,v.z)||1,fx=v.x/n,fz=v.z/n
    const wx=fx*y-fz*x,wz=fz*y+fx*x
    return [wx*hero.fx+wz*hero.fz,wz*hero.fx-wx*hero.fz]
  }
  return {draw,event,steer,dispose,camera,scene,figures,actors}
}
