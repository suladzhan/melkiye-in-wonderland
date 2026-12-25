import * as T from 'three'
import {createField} from './field.js'
import {paintballer,firstPerson,PAINT,childScale} from './figure.js'
import {assist,aimLine,eye,gun,heading,wrap,LEVELS,HZ} from './rules.js'

const MARKS=520, DROPLETS=220, BALLS=90
const damp=(rate,dt)=>1-Math.exp(-rate*dt)
/** Four splat shapes in one texture. */
function splatTexture(){
  const S=256,canvas=document.createElement('canvas')
  canvas.width=canvas.height=S*2
  const c=canvas.getContext('2d')
  let seed=41
  const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let k=0;k<4;k++){
    c.save();c.beginPath();c.rect(k%2*S,(k>>1)*S,S,S);c.clip();c.translate((k%2+.5)*S,((k>>1)+.5)*S)
    const disc=(x,y,q)=>{c.beginPath();c.arc(x,y,q,0,7);c.fill()}
    c.fillStyle='#e8e8e8'
    disc(0,0,52)
    const n=11+k*2
    for(let i=0;i<n;i++){
      const a=i/n*6.283+r()*.35,l=54+r()*54,w=9+r()*13
      c.lineWidth=w;c.lineCap='round';c.strokeStyle='#e8e8e8'
      c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*l*.86,Math.sin(a)*l*.86);c.stroke()
      disc(Math.cos(a)*l*.86,Math.sin(a)*l*.86,w*.66)
      if(r()>.35)disc(Math.cos(a+.1)*(l+15),Math.sin(a+.1)*(l+15),3+r()*6)
    }
    // Wet highlight and a slightly darker rim give it some thickness.
    const g=c.createRadialGradient(-16,-18,4,0,0,70)
    g.addColorStop(0,'#ffffff');g.addColorStop(.35,'#ffffff80');g.addColorStop(1,'#ffffff00')
    c.globalCompositeOperation='source-atop';c.fillStyle=g;c.fillRect(-S/2,-S/2,S,S)
    c.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  return map
}

export async function createView(renderer,m,options){
  const field=await createField(renderer,m.map),{scene,world}=field
  const camera=new T.PerspectiveCamera(64,1,.05,420)
  scene.add(camera)
  const owned=[],own=o=>(owned.push(o),o)
  const colors=PAINT.map(c=>new T.Color(c))
  const kids=m.players.map(p=>{
    const f=paintballer(p,p.team)
    scene.add(f.root)
    return {p,f,gone:0,x:p.x,y:p.y,z:p.z,step:0}
  })
  const mine=firstPerson(0)
  camera.add(mine.root)

  // ------------------------------------------------------------ paint marks
  const splats=own(splatTexture()),quad=own(new T.PlaneGeometry(1,1))
  const part=new T.InstancedBufferAttribute(new Float32Array(MARKS*2),2)
  quad.setAttribute('part',part)
  const ink=own(new T.MeshStandardMaterial({map:splats,transparent:true,depthWrite:false,roughness:.3,side:T.DoubleSide}))
  // Pull the marks 9 cm towards the eye along the view ray. They stay in place on screen
  // and never sink into bark, bricks or cloth.
  ink.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 part;')
      .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=uv*.5+part;')
      .replace('#include <project_vertex>','#include <project_vertex>\n{float d=length(mvPosition.xyz);gl_Position=projectionMatrix*vec4(mvPosition.xyz*(1.-min(.5,.09/d)),1.);}')
  }
  const marks=own(new T.InstancedMesh(quad,ink,MARKS))
  marks.count=0;marks.frustumCulled=false;marks.renderOrder=1
  marks.setColorAt(0,colors[0])
  scene.add(marks)
  let next=0
  const m4=new T.Matrix4(),at=new T.Vector3(),normal=new T.Vector3(),q=new T.Quaternion(),q2=new T.Quaternion(),size=new T.Vector3(),fwd=new T.Vector3(0,0,1),dir=new T.Vector3()
  function splat(e){
    at.set(e.x,e.y,e.z);normal.set(e.nx,e.ny,e.nz).normalize()
    if(e.shape)field.surface(at,normal,e.shape)
    q.setFromUnitVectors(fwd,normal);q2.setFromAxisAngle(fwd,Math.random()*6.28);q.multiply(q2)
    const s=(.36+Math.random()*.2)*(e.size||1)
    marks.setMatrixAt(next,m4.compose(at,q,size.set(s,s,1)))
    marks.setColorAt(next,colors[e.team])
    part.setXY(next,Math.random()<.5?0:.5,Math.random()<.5?0:.5)
    part.needsUpdate=marks.instanceMatrix.needsUpdate=marks.instanceColor.needsUpdate=true
    next=(next+1)%MARKS;marks.count=Math.max(marks.count,Math.min(MARKS,next||MARKS))
    spray(at,normal,e.team,7)
  }
  // --------------------------------------------------------- flying droplets
  const bead=own(new T.SphereGeometry(1,7,5)),wet=own(new T.MeshStandardMaterial({roughness:.25}))
  const spraying=own(new T.InstancedMesh(bead,wet,DROPLETS)),dots=Array.from({length:DROPLETS},()=>({t:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0}))
  spraying.frustumCulled=false;scene.add(spraying)
  let bit=0
  m4.makeScale(0,0,0);for(let i=0;i<DROPLETS;i++){spraying.setMatrixAt(i,m4);spraying.setColorAt(i,colors[0])}
  function spray(p,n,team,count,force=1){
    if(options.still)return
    for(let i=0;i<count;i++){
      const d=dots[bit],s=(1.2+Math.random()*2.4)*force
      Object.assign(d,{t:.55+Math.random()*.25,x:p.x,y:p.y,z:p.z,vx:n.x*s+(Math.random()-.5)*2.6*force,vy:n.y*s+Math.random()*2.6*force,vz:n.z*s+(Math.random()-.5)*2.6*force,r:.018+Math.random()*.03})
      spraying.setColorAt(bit,colors[team]);bit=(bit+1)%DROPLETS
    }
    spraying.instanceColor.needsUpdate=true
  }
  const flying=own(new T.InstancedMesh(bead,wet,BALLS))
  flying.frustumCulled=false;flying.count=0;flying.setColorAt(0,colors[0]);scene.add(flying)
  // Soft contact shadows under the children.
  const shade=document.createElement('canvas');shade.width=shade.height=64
  {const c=shade.getContext('2d'),g=c.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'#000000b8');g.addColorStop(.55,'#00000060');g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(0,0,64,64)}
  const under=own(new T.PlaneGeometry(1.25,1.25));under.rotateX(-Math.PI/2)
  const blobs=own(new T.InstancedMesh(under,own(new T.MeshBasicMaterial({map:own(new T.CanvasTexture(shade)),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6})),8))
  blobs.frustumCulled=false;scene.add(blobs)

  // ----------------------------------------------------------------- camera
  const eyeAt=new T.Vector3(),want=new T.Vector3(),pos=new T.Vector3(),focus=new T.Vector3(),euler=new T.Euler(0,0,0,'YXZ')
  const probe={},cam={dist:3.4,yaw:0,pitch:0,low:0,side:.55,shake:0,who:0,since:0,fov:64,lift:0,raised:false,tight:false}
  const target={x:0,y:0,shown:false,lock:false}
  let first=options.first,time=0,recoil=0,roll=0
  function watched(){
    const me=m.players[0]
    if(!me.out||me.out<1.7*HZ)return 0
    const now=m.players[cam.who]
    if(cam.who&&!now.out)return cam.who
    const mate=m.players.find(p=>p.i&&!p.team&&!p.out)||m.players.find(p=>!p.out)
    return cam.who=mate?mate.i:0
  }
  function placeCamera(dt,control,still){
    const id=watched(),kid=kids[id],p=kid.p,own_=id===0&&!p.out
    if(id!==cam.last){cam.last=id;cam.jump=true}
    const yaw=own_||id===0?control.yaw:p.yaw,pitch=own_||id===0?control.pitch:p.pitch*.6-.08
    if(own_){cam.yaw=yaw;cam.pitch=pitch}
    else{const k=cam.jump?1:damp(5,dt);cam.yaw+=wrap(yaw-cam.yaw)*k;cam.pitch+=(pitch-cam.pitch)*k}
    if(!own_)cam.tight=false
    let near=first&&own_
    cam.low+=(p.low-cam.low)*(cam.jump?1:damp(14,dt))
    cam.shake*=Math.exp(-dt*9)
    const h=1.5-.55*cam.low,wob=still?0:cam.shake
    eyeAt.set(kid.x,kid.y+h,kid.z)
    if(!near){
      // Behind the right shoulder. The arm shortens in front of walls.
      const sx=Math.cos(cam.yaw),sz=-Math.sin(cam.yaw),up=.4-.02*cam.low
      const side=.82
      world.ray(eyeAt.x,eyeAt.y,eyeAt.z,sx,0,sz,side+.25,probe)
      const free=Math.min(side,Math.max(0,probe.t-.25))
      cam.side+=(free-cam.side)*(cam.jump?1:damp(10,dt))
      focus.set(eyeAt.x+sx*cam.side,eyeAt.y+up,eyeAt.z+sz*cam.side)
      const d=heading(cam.yaw,cam.pitch*.9)
      const full=(p.out&&id===0?4.6:3.3)
      const arm=lift=>{
        dir.set(-d.x,-d.y+.06+lift*.68,-d.z).normalize()
        let l=full
        for(const [ox,oy] of [[0,0],[.22,0],[-.22,0],[0,.2]]){
          world.ray(focus.x+sx*ox,focus.y+oy,focus.z+sz*ox,dir.x,dir.y,dir.z,full+.3,probe)
          l=Math.min(l,probe.t-.28)
        }
        // Stay inside the net.
        for(const [at_,d_,edge] of [[focus.x,dir.x,world.X-.3],[focus.z,dir.z,world.Z-.3]])if(d_)l=Math.min(l,Math.max(0,(Math.sign(d_)*edge-at_)/d_))
        return Math.max(.35,l)
      }
      // With a low wall behind the back the camera looks over it from above.
      const flat=arm(0)
      cam.raised=flat<(cam.raised?2.3:1.6)&&arm(1)>flat+.5
      cam.lift+=((cam.raised?1:0)-cam.lift)*(cam.jump?1:damp(7,dt))
      const l=arm(cam.lift)
      // Between tall walls there is no room at all: look through the child's own eyes.
      cam.tight=own_&&l<(cam.tight?1.5:.95)
      near=cam.tight
      cam.dist+=(l-cam.dist)*(cam.jump||l<cam.dist?1:damp(4,dt))
      pos.copy(focus).addScaledVector(dir,cam.dist)
      pos.y=Math.max(pos.y,.25)
    }
    if(near){
      const speed=Math.hypot(p.vx,p.vz),bob=still?0:Math.sin(kid.f.root.userData.phase||0)*.014*Math.min(1,speed/4)
      pos.copy(eyeAt);pos.y+=.02+bob
    }
    euler.set(cam.pitch-(near?0:.3*cam.lift)+Math.sin(time*61)*.02*wob,cam.yaw+Math.sin(time*47)*.02*wob,0)
    camera.quaternion.setFromEuler(euler)
    camera.position.copy(pos)
    const fov=near?74:63
    cam.fov+=(fov-cam.fov)*(cam.jump?1:damp(12,dt))
    cam.jump=false
    const aspect=innerWidth/innerHeight
    if(Math.abs(camera.fov-cam.fov)>.02||camera.aspect!==aspect){camera.fov=cam.fov;camera.aspect=aspect;camera.updateProjectionMatrix()}
    camera.updateMatrixWorld()
    // A child right in front of the lens would hide everything.
    kids[0].f.root.visible=!near&&(cam.dist>.95||id!==0)
    mine.root.visible=near
    if(near){
      const speed=Math.min(1,Math.hypot(p.vx,p.vz)/5),ph=kid.f.root.userData.phase||0
      recoil*=Math.exp(-dt*18)
      roll+=(wrap(control.yaw-(cam.lastYaw??control.yaw))*-1.4-roll)*damp(9,dt)
      const s=.42,sway=still?0:1
      mine.root.scale.setScalar(s)
      mine.root.position.set((.235+Math.cos(ph)*.009*speed*sway+roll*.05)*s,(-.335-Math.abs(Math.sin(ph))*.012*speed*sway+Math.sin(time*1.9)*.002*sway-(p.refill?.09:0))*s,(-.5+recoil*.045)*s)
      mine.root.rotation.set(recoil*.05-(p.refill?.4:0),.1+roll*.4,-.05+roll*.3)
    }
    cam.lastYaw=control.yaw
    return {id,near}
  }
  const line=new T.Vector3()
  function crosshair(near){
    const p=m.players[0]
    target.shown=!p.out&&m.phase!=='end'
    if(!target.shown)return
    const help=assist(m,p,p.yaw,p.pitch,LEVELS[m.level].aid)
    target.lock=!!help
    const d=help?help.aim:aimLine(m,p,0)
    let l=help?help.aim.l:30
    if(!help){world.ray(p.x,gun(p),p.z,d.x,d.y,d.z,45,probe);l=probe.t}
    line.set(p.x+d.x*l,gun(p)+d.y*l-(help?.0:.5*5*(l/44)**2),p.z+d.z*l)
    const k=kids[0];line.x+=k.x-p.x;line.y+=k.y-p.y;line.z+=k.z-p.z
    line.project(camera)
    const x=Math.min(1,Math.max(-1,line.x)),y=Math.min(1,Math.max(-1,line.y)),f=target.fresh?.4:1
    target.x+=(x-target.x)*f;target.y+=(y-target.y)*f;target.fresh=true
  }

  const frustum=new T.Frustum(),sphere=new T.Sphere(new T.Vector3(),1.3)
  function draw(dt,alpha,control,still){
    time+=dt
    for(const k of kids){
      const {p,f}=k
      const far=Math.hypot(p.x-p.ox,p.z-p.oz)>1.5
      k.x=far?p.x:p.ox+(p.x-p.ox)*alpha;k.y=far?p.y:p.oy+(p.y-p.oy)*alpha;k.z=far?p.z:p.oz+(p.z-p.oz)*alpha
    }
    const {id,near}=placeCamera(dt,control,still)
    frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const party=m.phase==='round'||m.phase==='end',champion=m.results.at(-1)
    kids.forEach((k,i)=>{
      const {p,f}=k,left=p.out/HZ
      // Whoever is marked raises the marker, waves and leaves in a cloud of paint.
      const seen=!p.out||left<1.75
      sphere.center.set(k.x,k.y+.9,k.z)
      const visible=seen&&frustum.intersectsSphere(sphere)&&(i!==0||(!near&&cam.dist>.95||id!==0))
      f.root.visible=visible
      if(!seen&&!k.gone){k.gone=1;at.set(k.x,k.y+.8,k.z);normal.set(0,1,0);spray(at,normal,1-p.team,26,1.3)}
      f.root.position.set(k.x,k.y,k.z)
      const yaw=i===0&&!p.out?control.yaw:p.yaw
      f.root.rotation.y=yaw
      const joy=party&&!p.out&&champion===p.team
      const turn=joy||p.out?1:0
      if(visible||i===0)f.update(dt,{vx:p.vx,vz:p.vz,yaw,pitch:turn?0:i===0?control.pitch:p.pitch,low:p.out||joy?0:p.low,air:!p.grounded,up:turn,joy},still)
      const shrink=p.out?Math.min(1,Math.max(0,(1.75-left)/.22)):1
      f.root.scale.setScalar(f.scale*Math.max(.01,shrink))
      f.root.userData.phase=(f.root.userData.phase||0)+dt*Math.hypot(p.vx,p.vz)*3.4
      const g=world.ground(k.x,k.z,k.y+.1),s=seen&&!(i===0&&near)?Math.max(.3,1-(k.y-g)*.35)*shrink:0
      blobs.setMatrixAt(i,m4.compose(at.set(k.x,g+.02,k.z),q.identity(),size.set(s,1,s)))
    })
    blobs.instanceMatrix.needsUpdate=true
    let n=0
    for(const b of m.balls){
      if(n>=BALLS)break
      dir.set(b.vx,b.vy,b.vz).normalize();q.setFromUnitVectors(fwd,dir)
      const l=Math.min(.24,b.t*8)
      const late=(1-alpha)/HZ
      at.set(b.x-b.vx*late,b.y-b.vy*late,b.z-b.vz*late)
      flying.setMatrixAt(n,m4.compose(at,q,size.set(.05,.05,.05+l)));flying.setColorAt(n++,colors[b.team])
    }
    flying.count=n;flying.instanceMatrix.needsUpdate=true
    if(flying.instanceColor)flying.instanceColor.needsUpdate=true
    for(let i=0;i<DROPLETS;i++){
      const d=dots[i]
      if(d.t<=0&&!d.live)continue
      d.live=d.t>0;d.t-=dt;d.vy-=11*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt
      // Drops right in front of the lens would hide the game.
      const gap=Math.hypot(d.x-camera.position.x,d.y-camera.position.y,d.z-camera.position.z)
      const s=d.t>0&&d.y>0?d.r*Math.min(1,d.t*5)*Math.min(1,Math.max(0,(gap-.35)/1.5)):0
      spraying.setMatrixAt(i,m4.compose(at.set(d.x,d.y,d.z),q.identity(),size.set(s,s,s)))
    }
    spraying.instanceMatrix.needsUpdate=true
    crosshair(near)
    renderer.render(scene,camera)
  }
  function event(e){
    if(e.type==='splat'){
      if(e.body!==undefined){
        const k=kids[e.body]
        if(k.f.root.visible||e.body===0){at.set(e.x,e.y,e.z);k.f.mark(at,PAINT[e.team])}
        at.set(e.x,e.y,e.z);normal.set(e.nx,e.ny,e.nz).normalize();spray(at,normal,e.team,14)
        if(e.body===0)cam.shake=1
      }else splat(e)
    }
    if(e.type==='hit')kids[e.who].f.flinch()
    if(e.type==='shot'){kids[e.who].f.kick();if(e.who===0)recoil=1}
    if(e.type==='ready')for(const k of kids){k.gone=0;k.f.wipe();cam.who=0;cam.jump=true}
  }
  /** Where a player is on the screen, for hints: x and y from -1 to 1 and whether it is in view. */
  function locate(p){
    line.set(p.x,p.y+1.1,p.z).project(camera)
    const inside=line.z<1&&Math.abs(line.x)<.94&&Math.abs(line.y)<.94
    const a=wrap(Math.atan2(-(p.x-camera.position.x),-(p.z-camera.position.z))-cam.yaw)
    return {inside,angle:a}
  }
  function dispose(){
    for(const k of kids)k.f.dispose()
    mine.dispose()
    for(const o of owned)o.dispose()
    field.dispose()
  }
  return {draw,event,dispose,locate,target,camera,scene,field,kids,watched,
    get first(){return first},set first(v){first=v;cam.jump=true;target.fresh=false}}
}
/** A picture of every field for the menu. */
export async function snapshot(renderer,map,w,h,place){
  const field=await createField(renderer,map),camera=new T.PerspectiveCamera(place.fov||52,w/h,.1,420)
  camera.position.set(...place.from);camera.lookAt(...place.to)
  renderer.setSize(w,h,false);renderer.render(field.scene,camera)
  const url=renderer.domElement.toDataURL('image/webp',.86)
  field.dispose()
  return url
}
export {childScale}
