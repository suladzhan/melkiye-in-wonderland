import * as T from 'three'
import {loader} from '../scenery.js'
import {loadPeople,cook,visitor} from './figure.js'
import {assign,SPOTS,WALK,HAPPY} from './rules.js'

// Everything stands on two rows of the worktop: machines, stoves and plates behind,
// trays with food in front. Guests come to the counter on the far side.
const files=import.meta.glob('../assets/cafe/*.web.glb',{eager:true,query:'?url',import:'default'})
const TOP=.86, COUNTER=.98, BACK_Z=.77, FRONT_Z=1.41, HALL_Z=-1.8, AISLE=.08
export const SPOT_X=[-2.1,-.72,.72,2.1]
const FOOD={grill:[.152,0],fryer:[.162,0],pot:[.168,0],pan:[.1,0],oven:[.074,.07]}
// A burger is a tower: every layer lies on the ones below it.
const TOWER={burger:[['bun',.056],['patty',.046],['cheese',.012],['salad',.024],['tomato',.015]]}
// Flat bread lies on top of its wooden board.
const LIFT={pizza:.037,pide:.037}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t)

const kits=new Map()
export async function loadKitchen(id){
  for(const [key,old] of kits)if(key!==id){
    // One kitchen in memory is enough for a phone.
    kits.delete(key)
    old.then(kit=>{for(const root of [kit.room,kit.food])root.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}})}).catch(()=>{})
  }
  if(!kits.has(id)){
    const job=Promise.all(['room','food'].map(part=>loader.loadAsync(files[`../assets/cafe/${id}-${part}.web.glb`]))).then(([room,food])=>{
      const kit={id,room:room.scene,food:food.scene,tints:new Map()}
      for(const root of [kit.room,kit.food])root.traverse(n=>{
        if(!n.isMesh||!/_glow/.test(n.name))return
        n.material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})
      })
      return kit
    })
    job.catch(()=>kits.delete(id))
    kits.set(id,job)
  }
  return (await Promise.all([kits.get(id),loadPeople()]))[0]
}
const has=(kit,name)=>!!kit.food.getObjectByName(name)
function piece(kit,name){
  const from=kit.food.getObjectByName(name)
  if(!from)throw Error('No model '+name)
  const o=from.clone();o.position.set(0,0,0);return o
}
/** Baked and burnt food is the same model in another tint. */
function tint(kit,root,kind){
  root.traverse(n=>{
    if(!n.isMesh)return
    const key=n.material.uuid+kind
    if(!kit.tints.has(key)){const m=n.material.clone();m.color.set(kind==='baked'?0xffdcae:0x40302b);kit.tints.set(key,m)}
    n.material=kit.tints.get(key)
  })
  return root
}
/** A dish as it looks with the given parts. */
export function dishModel(kit,k,dish,parts,{baked=false,vessel=true,crown=true}={}){
  const g=new T.Group(),d=k.dishes[dish]
  if(!d.sets){g.add(piece(kit,'d_'+dish));return g}
  if(vessel)g.add(piece(kit,'v_'+dish))
  const food=new T.Group(),finished='f_'+dish+'_'+parts.at(-1)
  if(parts.length>2&&has(kit,finished))food.add(piece(kit,finished))
  else if(TOWER[dish]){
    let y=.018
    for(const [id,h] of TOWER[dish])if(parts.includes(id)){const p=piece(kit,`p_${dish}_${id}`);p.position.y=y;y+=h;food.add(p)}
    if(crown&&has(kit,'f_'+dish)){const p=piece(kit,'f_'+dish);p.position.y=y;food.add(p)}
  }else for(const id of parts)food.add(piece(kit,`p_${dish}_${id}`))
  if(baked)tint(kit,food,'baked')
  if(vessel)food.position.y=LIFT[dish]||0
  g.add(food)
  return g
}

/** A machine or a plate of sweets with everything that stands ready on it. */
function shelf(kit,k,id){
  const o=piece(kit,'m_'+id),sweet=id===k.back.at(-1),dish=id==='meat'?'d_meat':'d_'+id,list=[]
  for(let n=0;n<k.stock[id].size;n++){
    const c=piece(kit,dish),a=n*Math.PI/2+.6
    if(sweet)c.position.set(Math.sin(a)*.13,.076,Math.cos(a)*.12);else c.position.set((n-1)*.155,id==='meat'?.046:.026,id==='meat'?.19:.17)
    c.scale.setScalar(sweet?.82:id==='meat'?.9:.95);o.add(c);list.push(c)
  }
  return {o,list,sweet}
}

// ------------------------------------------------------------------ pictures
const albums=new Map()
/** Small pictures for the orders, drawn once per kitchen by the renderer of the game. */
export function album(renderer,kit,k){
  if(albums.has(k.id))return albums.get(k.id)
  const stage=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,20),size=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio()
  const sun=new T.DirectionalLight(0xfff2e0,2.6);sun.position.set(-2,5,3)
  stage.add(sun,new T.HemisphereLight(0xffffff,0xd8c4a8,2))
  const box=new T.Box3(),c=V(),s=V(),dir=V(0,.86,1).normalize(),pics={}
  renderer.setPixelRatio(1);renderer.setSize(144,144,false)
  const shoot=(key,o)=>{
    stage.add(o);o.updateMatrixWorld(true);box.setFromObject(o,true);box.getCenter(c);box.getSize(s)
    const half=Math.max(s.x,s.z*.72+s.y*.72)*.53
    cam.left=-half;cam.right=half;cam.top=half;cam.bottom=-half;cam.updateProjectionMatrix()
    cam.position.copy(c).addScaledVector(dir,6);cam.lookAt(c)
    renderer.render(stage,cam)
    pics[key]=renderer.domElement.toDataURL()
    stage.remove(o)
  }
  for(const id in k.dishes){
    const d=k.dishes[id]
    if(d.sets)for(const set of d.sets)shoot(id+':'+set.join('+'),dishModel(kit,k,id,set,{baked:!!d.bake}))
    else shoot(id+':',dishModel(kit,k,id,[]))
    pics[id]=pics[id+':'+(d.sets?d.sets.at(-1).join('+'):'')]
  }
  for(const id of k.front)shoot('t:'+id,piece(kit,'t_'+id))
  for(const id in k.cookers)shoot('c:'+id,piece(kit,'c_'+id))
  for(const id in k.stock)shoot('m:'+id,shelf(kit,k,id).o)
  shoot('plate',piece(kit,'v_empty'))
  renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y)
  albums.set(k.id,pics)
  return pics
}

// ------------------------------------------------------------------ textures
let soft,signs
function textures(){
  if(soft)return
  const draw=(size,fn)=>{const c=document.createElement('canvas');c.width=c.height=size;fn(c.getContext('2d'),size);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
  soft=draw(64,(c,n)=>{const g=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'#ffff');g.addColorStop(.45,'#fff9');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,n,n)})
  const sign=(fill,path)=>draw(128,c=>{
    c.beginPath();c.arc(64,64,54,0,7);c.fillStyle=fill;c.fill();c.lineWidth=8;c.strokeStyle='#ffffff';c.stroke()
    c.lineWidth=15;c.lineCap=c.lineJoin='round';c.beginPath();path(c);c.stroke()
  })
  signs={done:sign('#28b35a',c=>{c.moveTo(38,66);c.lineTo(57,85);c.lineTo(92,45)}),hot:sign('#f0532d',c=>{c.moveTo(64,34);c.lineTo(64,70);c.moveTo(64,93);c.lineTo(64,94)})}
}

export async function createView(renderer,g,{still=false}={}){
  const k=g.k,kit=await loadKitchen(k.id)
  textures()
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,16/9,.1,40),owned=[]
  const own=o=>{owned.push(o);return o}
  scene.background=new T.Color(0x2a2233)
  const sun=new T.DirectionalLight(0xfff0dc,2.15);sun.position.set(-3,6,4.4)
  scene.add(sun,new T.HemisphereLight(0xf4f8ff,0xcdb79c,1.95))
  const room=kit.room.getObjectByName('Room').clone();room.position.set(0,0,0);scene.add(room)
  const stuff=new T.Group(),live=new T.Group()
  scene.add(stuff,live)

  // Soft blots under the plates tie them to the table.
  const blotMat=own(new T.MeshBasicMaterial({map:soft,color:0x2a1408,transparent:true,opacity:.42,depthWrite:false})),flat=own(new T.PlaneGeometry(1,1))
  const blot=(r,z=1)=>{const m=new T.Mesh(flat,blotMat);m.rotation.x=-Math.PI/2;m.position.y=.004;m.scale.set(r*2.5,r*2.5*z,1);m.renderOrder=1;return m}

  // ---------------------------------------------------------------- layout
  const at={front:{},plates:[],cook:{},stock:{}},targets=[],flames=[],slots=[],plates=[],shelves={},lids={}
  let meat
  const target=(what,c,w,h,d,up=0)=>targets.push({what,c:c.clone(),w,h,d,up,rect:{}})
  function layout(){
    stuff.clear();targets.length=flames.length=slots.length=plates.length=0
    for(const f of owned.splice(0))if(f.flame)f.dispose();else owned.push(f)
    const width=id=>id==='plates'?g.plates.length*.44:k.cookers[id]?g.cookers[id].length*.42:id==='meat'?.46:id===k.back.at(-1)?.54:.55
    const gap=.05,sum=k.back.reduce((n,id)=>n+width(id)+gap,-gap),fit=Math.min(1,5.62/sum),s=fit<1?fit:Math.min(1.26,5.45/sum)
    let x=-sum*s/2
    const size=Math.min(1,fit)
    for(const id of k.back){
      const w=width(id)*s,mid=x+w/2
      if(id==='plates'){
        at.plates=g.plates.map((_,i)=>V(x+w*(i+.5)/g.plates.length,TOP,BACK_Z))
        at.plates.forEach((p,i)=>{
          const o=new T.Group();o.position.copy(p);o.scale.setScalar(size);o.add(blot(.21));stuff.add(o)
          plates.push({o,sig:null,food:null});target({kind:'plate',i},p,.43*size,.12,.46)
        })
      }else if(k.cookers[id]){
        at.cook[id]=g.cookers[id].map((_,i)=>V(x+w*(i+.5)/g.cookers[id].length,TOP,BACK_Z))
        at.cook[id].forEach((p,i)=>{
          const o=piece(kit,'c_'+id);o.position.copy(p);o.scale.setScalar(size);stuff.add(o)
          const glow=o.getObjectByName('c_'+id+'_glow')
          if(glow){glow.material=glow.material.clone();glow.material.flame=true;owned.push(glow.material);flames.push({m:glow.material,id,i,heat:0})}
          const food=new T.Group(),[y,z]=FOOD[id];food.position.set(p.x,TOP+y*size,BACK_Z+z);food.scale.setScalar(size);stuff.add(food)
          slots.push({id,i,food,sig:null,ring:ring(p),puff:0});target({kind:'cook',id,i},p,.41*size,.2,.52)
        })
      }else{
        const p=V(mid,TOP,BACK_Z);at.stock[id]=p
        const {o,list,sweet}=shelf(kit,k,id);o.position.copy(p);o.scale.setScalar(size);stuff.add(o)
        if(id==='meat')meat=o.getObjectByName('m_meat_turn')
        shelves[id]={o,list,seen:g.stock[id].n,base:list.map(c=>c.scale.x),grow:list.map(()=>1)}
        target({kind:'stock',id},p,.52*size,sweet?.16:.42,.5)
        if(sweet)addLid(id,p.clone().setY(TOP+.07),size*1.12)
      }
      x+=w+gap*s
    }
    const n=k.front.length,step=Math.min(.68,5.24/n)
    k.front.forEach((id,i)=>{
      const p=V((i-(n-1)/2)*step,TOP,FRONT_Z),o=piece(kit,'t_'+id)
      at.front[id]=p;o.position.copy(p);stuff.add(o)
      const wide=step/.5<1.1?1:1.06;o.scale.setScalar(wide)
      const bowl=['jam','caviar','cream','blin'].includes(id)&&k.id==='russia'||id==='sauce';if(bowl){const b=blot(.2);b.position.add(p);stuff.add(b)}
      target({kind:'front',id},p,step*.98,.12,.5)
      addLid(id,p.clone().setY(TOP+(bowl?.0:id==='soup'?.17:.085)),1,o,!bowl&&id!=='soup')
    })
    // Money and guests are touched on the counter.
    SPOT_X.forEach((x,i)=>target({kind:'guest',i},V(x,COUNTER,-1.2),.95,.75,.5))
    measureTargets()
  }
  /** What is not on the menu yet waits under a lid, the food itself is not there. */
  function addLid(id,p,scale,under,tray){
    const o=piece(kit,'lid');o.position.copy(p);o.scale.setScalar(scale);stuff.add(o)
    let empty
    if(tray){empty=piece(kit,'t_empty');empty.position.copy(under.position);empty.scale.copy(under.scale);stuff.add(empty)}
    lids[id]={o,t:1,y:p.y,under,empty};cover(lids[id],!g.open.has(id))
  }
  function cover(l,on){l.open=!on;l.t=1;l.o.visible=on;if(l.under)l.under.visible=!on;if(l.empty)l.empty.visible=on}

  // ---------------------------------------------------- timers over the food
  const discGeo=own(new T.CircleGeometry(.088,32)),arcGeo=new T.RingGeometry(.055,.08,48,1,Math.PI/2,-Math.PI*2),signGeo=own(new T.PlaneGeometry(.2,.2))
  own(arcGeo)
  const top={transparent:true,depthTest:false,depthWrite:false,toneMapped:false}
  const discMat=own(new T.MeshBasicMaterial({color:0x1d2a45,opacity:.78,...top}))
  const doneMat=own(new T.MeshBasicMaterial({map:signs.done,...top})),hotMat=own(new T.MeshBasicMaterial({map:signs.hot,...top}))
  const arcMats=[0x59dd7c,0xffb52e,0xff5533].map(color=>own(new T.MeshBasicMaterial({color,side:T.DoubleSide,...top})))
  function ring(p){
    const o=new T.Group(),disc=new T.Mesh(discGeo,discMat),geo=arcGeo.clone(),arc=new T.Mesh(geo,arcMats[0]),sign=new T.Mesh(signGeo,doneMat)
    geo.flame=true;owned.push(geo)
    disc.renderOrder=20;arc.renderOrder=21;sign.renderOrder=22
    o.add(disc,arc,sign);o.position.set(p.x+.12,TOP+.36,p.z);o.visible=false
    stuff.add(o)
    return {o,disc,arc,sign,geo,set(part,kind){geo.setDrawRange(0,Math.round(48*clamp(part))*6);arc.material=arcMats[kind]}}
  }

  // -------------------------------------------------------------- particles
  const N=still?0:110,bits=[],puffMat=own(new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,opacity:.75}))
  const cloud=new T.InstancedMesh(flat,puffMat,Math.max(1,N));cloud.frustumCulled=false;cloud.count=0;cloud.renderOrder=12
  cloud.setColorAt(0,new T.Color(1,1,1));scene.add(cloud);own(cloud)
  const m4=new T.Matrix4(),sv=V(),tone=new T.Color()
  function emit(p,color,n=1,{r=.05,up=.35,life=.9,wild=.05,grow=1.4,fall=0}={}){
    for(let i=0;i<n&&bits.length<N;i++)bits.push({p:p.clone().add(V((Math.random()-.5)*wild*2,(Math.random()-.5)*wild,(Math.random()-.5)*wild*2)),
      v:V((Math.random()-.5)*wild*4,up*(.7+Math.random()*.6),(Math.random()-.5)*wild*4),t:0,life:life*(.7+Math.random()*.6),r,grow,fall,color})
  }
  function particles(dt){
    let n=0
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i];b.t+=dt
      if(b.t>=b.life){bits.splice(i,1);continue}
      b.v.y-=b.fall*dt;b.p.addScaledVector(b.v,dt)
      const q=b.t/b.life,s=b.r*2*(1+b.grow*q)*Math.sin(Math.PI*Math.min(1,.18+q*.82))
      cloud.setMatrixAt(n,m4.compose(b.p,camera.quaternion,sv.set(s,s,s)));cloud.setColorAt(n,tone.set(b.color));n++
    }
    cloud.count=n;cloud.instanceMatrix.needsUpdate=true;cloud.instanceColor.needsUpdate=true
  }

  // --------------------------------------------------------------- flights
  const flights=[],held=new Map()
  const hold=(key,n)=>{const v=(held.get(key)||0)+n;v>0?held.set(key,v):held.delete(key)}
  function fly(o,from,to,{time=.3,arc=.28,key,scale=[1,1],spin=0,end}={}){
    if(still)time=.01
    o.position.copy(from);live.add(o)
    if(key)hold(key,1)
    flights.push({o,from:from.clone(),to:to.clone(),t:0,time,arc,key,scale,spin,end})
  }
  function flying(dt){
    for(let i=flights.length-1;i>=0;i--){
      const f=flights[i];f.t+=dt
      const q=clamp(f.t/f.time),e=smooth(q)
      f.o.position.lerpVectors(f.from,f.to,e);f.o.position.y+=Math.sin(Math.PI*q)*f.arc
      f.o.scale.setScalar(mix(f.scale[0],f.scale[1],e));f.o.rotation.y=f.spin*(1-e)
      if(q<1)continue
      live.remove(f.o);if(f.key)hold(f.key,-1);flights.splice(i,1);f.end?.()
    }
  }

  // ----------------------------------------------------------------- people
  const chef=cook(g.hero,new T.Color(k.color)),me={x:0,z:AISLE,yaw:Math.PI,to:0,serve:0,joy:0,sad:0,rest:0}
  scene.add(chef.root)
  const shade=blot(.3);shade.position.y=COUNTER-.97;chef.root.add(shade)
  const pool=new Map(),people=new Map()
  function person(q){
    if(people.has(q.id))return people.get(q.id)
    let fig=pool.get(q.look)
    if(!fig||[...people.values()].some(p=>p.fig===fig)){fig=visitor(q.look);if(!pool.has(q.look))pool.set(q.look,fig)}
    scene.add(fig.root)
    const tray=new T.Group();scene.add(tray)
    const p={fig,q,x:q.side*5.4,z:-2.15,yaw:0,tray,shown:[],bye:0,out:SPOT_X[q.spot]<0?-1:1}
    people.set(q.id,p)
    return p
  }
  const place=(p,n,i)=>V(SPOT_X[p.q.spot]+(i-(n-1)/2)*.37,COUNTER,-1.08)
  function guests(dt){
    const alive=new Set()
    for(const q of g.guests){
      const p=person(q),x=SPOT_X[q.spot];alive.add(q.id)
      const v={speed:0,happy:0,sad:0,cross:0,look:0}
      let to=x,z=HALL_Z,yaw=Math.PI
      if(q.state==='walk'){
        const e=smooth(clamp(q.t/WALK*1.02)),along=clamp(q.t/WALK)
        to=mix(q.side*5.4,x,1-(1-along)**1.35);z=mix(-2.15,HALL_Z,clamp((along-.72)/.28))
        yaw=along<.8?q.side*Math.PI/2:q.side*mix(Math.PI/2,Math.PI,smooth((along-.8)/.2))
        v.speed=Math.abs(to-p.x)/Math.max(dt,.004)*(dt?1:0);void e
      }else if(q.state==='leave'){
        const e=clamp(q.t/WALK);to=mix(x,p.out*5.4,e**1.25);z=mix(HALL_Z,-2.15,clamp(e/.25))
        yaw=p.out*mix(-Math.PI,-Math.PI/2,smooth(clamp(e/.18)))
        v.speed=Math.abs(to-p.x)/Math.max(dt,.004)*(dt?1:0);v.happy=q.angry?0:1;v.cross=q.angry?1:0
      }else{
        const left=q.patience/q.max
        v.happy=q.state==='happy'?1:0
        v.sad=left<.5?clamp((.5-left)/.15):0;v.cross=left<.22?clamp((.22-left)/.08):0
        v.look=clamp((me.x-x)*.16,-.35,.35)*-1
      }
      p.x=to;p.fig.root.position.set(to,0,z);p.fig.root.rotation.y=yaw
      p.fig.update(dt,v,still)
      // What has been brought stands on the counter until the guest is happy.
      q.items.forEach((item,i)=>{
        if(!item.done||p.shown[i]||held.has('g'+q.id+':'+i))return
        const o=dishModel(kit,k,item.dish,item.parts,{baked:!!k.dishes[item.dish].bake});o.position.copy(place(p,q.items.length,i));o.scale.setScalar(.86);o.add(blot(.2))
        p.tray.add(o);p.shown[i]=o
        emit(o.position.clone().setY(COUNTER+.12),0xfff3b0,5,{r:.022,up:.7,life:.5,wild:.14,grow:.2,fall:1.6})
      })
      if(q.state==='happy'&&q.t>HAPPY*.62||q.state==='leave')for(const o of p.shown)if(o)o.scale.multiplyScalar(Math.max(0,1-dt*9))
      if(q.state==='leave'&&q.t>.4)p.tray.visible=false
    }
    for(const [id,p] of people)if(!alive.has(id)){scene.remove(p.fig.root,p.tray);if(pool.get(p.q.look)!==p.fig)p.fig.dispose();people.delete(id)}
  }

  // ------------------------------------------------------------------ coins
  const coinGeo=own(new T.CylinderGeometry(.062,.062,.017,20)),coinMat=own(new T.MeshStandardMaterial({color:0xffc62e,roughness:.32,metalness:.25,emissive:0x8a4a00,emissiveIntensity:.35}))
  const purse=SPOT_X.map((x,i)=>{
    const m=new T.InstancedMesh(coinGeo,coinMat,14);own(m);m.position.set(x,COUNTER,-.98);m.count=0;scene.add(m)
    for(let n=0;n<14;n++){const col=n%4,row=Math.floor(n/4);m.setMatrixAt(n,m4.makeTranslation((col-1.5)*.125+(row%2?.012:-.008)*(col%2?1:-1),.009+row*.0175,(col%2)*.05-.02*(row%2)))}
    return {m,i,n:0,pop:0}
  })
  function money(dt){
    for(const c of purse){
      const n=held.has('pay'+c.i)?0:Math.min(14,Math.ceil(g.piles[c.i].coins/5))
      if(n>c.n)c.pop=1
      c.n=c.m.count=n
      c.pop=Math.max(0,c.pop-dt*3.4)
      c.m.position.y=COUNTER+Math.abs(Math.sin(c.pop*Math.PI))*.12
      c.m.rotation.y=still?0:Math.sin(clock*2+c.i)*.05
    }
  }

  // ----------------------------------------------------------------- camera
  const eye=V(),aim=V(),probe=V(),screen={w:1,h:1}
  let wall={x:0,y:0}
  /** Closest place from which both rows, the guests and their heads fit into the picture. */
  function resize(w,h){
    screen.w=w;screen.h=h
    camera.aspect=w/h;camera.fov=33;camera.updateProjectionMatrix()
    const up=camera.aspect>1.95?.54:.5,dir=V(0,Math.sin(up),Math.cos(up))
    const sides=[V(2.86,TOP+.1,BACK_Z),V(2.72,TOP,FRONT_Z+.24)],low=V(0,TOP-.02,FRONT_Z+.27),high=V(0,1.86,HALL_Z)
    let near=3,far=14
    const fits=d=>{
      let a=-1.5,b=2.5
      for(let i=0;i<24;i++){
        // Slide the picture until the front edge touches the bottom of the screen.
        const c=(a+b)/2;aim.set(0,.9+c,-.2);eye.copy(aim).addScaledVector(dir,d);camera.position.copy(eye);camera.lookAt(aim);camera.updateMatrixWorld()
        if(probe.copy(low).project(camera).y>-.985)a=c;else b=c
      }
      return probe.copy(high).project(camera).y<.8&&sides.every(p=>Math.abs(probe.copy(p).project(camera).x)<.985)
    }
    for(let i=0;i<22;i++){const d=(near+far)/2;fits(d)?far=d:near=d}
    fits(far)
    measureTargets()
  }
  const project=p=>{probe.copy(p).project(camera);return {x:(probe.x*.5+.5)*screen.w,y:(.5-probe.y*.5)*screen.h}}
  function measureTargets(){
    camera.updateMatrixWorld()
    for(const t of targets){
      let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9
      for(const a of [-.5,.5])for(const b of [0,1])for(const c of [-.5,.5]){
        const s=project(probe.set(t.c.x+a*t.w,t.c.y+b*t.h,t.c.z+c*t.d));x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);y0=Math.min(y0,s.y);y1=Math.max(y1,s.y)
      }
      t.rect={x:(x0+x1)/2,y:(y0+y1)/2,w:x1-x0,h:y1-y0}
    }
  }
  /** The target under a finger, or the nearest one within a fingertip. */
  function pick(x,y){
    let best=null,low=1e9
    for(const t of targets){
      const r=t.rect,dx=Math.max(0,Math.abs(x-r.x)-r.w/2),dy=Math.max(0,Math.abs(y-r.y)-r.h/2),out=Math.hypot(dx,dy)
      if(out>18)continue
      const d=out*4+Math.hypot((x-r.x)/r.w,(y-r.y)/r.h)*10+(t.what.kind==='guest'?6:0)
      if(d<low){low=d;best=t.what}
    }
    return best
  }
  const same=(a,b)=>a.kind===b.kind&&a.id===b.id&&a.i===b.i
  const rect=what=>targets.find(t=>same(t.what,what))?.rect
  function where(what){
    if(what.kind==='front')return at.front[what.id].clone().setY(TOP+.14)
    if(what.kind==='plate')return at.plates[what.i].clone().setY(TOP+.05)
    if(what.kind==='cook'){const [y,z]=FOOD[what.id];return at.cook[what.id][what.i].clone().add(V(0,y,z))}
    if(what.kind==='stock')return at.stock[what.id].clone().add(V(0,.08,.15))
    return V(SPOT_X[what.i??what.spot],COUNTER+.1,-1.08)
  }

  // ----------------------------------------------------------------- events
  let clock=0
  const baseDish=part=>Object.keys(k.dishes).find(id=>k.dishes[id].sets?.some(s=>s[0]===part))
  function work(point,turn=false){
    me.to=clamp(point.x*.82,-2.1,2.1);me.rest=1.1
    if(turn)me.serve=.62;else chef.reach(point)
  }
  function shake(what){
    // A refused tap wobbles, nothing bad happens.
    const o=what.kind==='plate'?plates[what.i]?.o:what.kind==='cook'?slots.find(s=>s.id===what.id&&s.i===what.i)?.food:what.kind==='stock'?shelves[what.id]?.o:lids[what.id]?.o.visible?lids[what.id].o:lids[what.id]?.under
    if(o)wobbles.push({o,t:0,x:o.userData.x??=o.position.x})
  }
  const wobbles=[]
  function event(e){
    if(e.type==='day'){layout();for(const id in lids)if(e.fresh.includes(id))cover(lids[id],true)}
    if(e.type==='raw'){
      const key='c'+e.cooker+e.slot,to=where({kind:'cook',id:e.cooker,i:e.slot}),from=where({kind:'front',id:e.id})
      fly(piece(kit,'raw_'+e.id),from,to,{key,end:()=>emit(to,k.id==='russia'&&e.cooker==='pan'?0xffffff:0xfff6e0,5,{r:.04,up:.45,wild:.09})});work(from)
    }
    if(e.type==='plate'||e.type==='top'){
      const p=g.plates[e.plate],dish=baseDish(p.parts[0]),to=where({kind:'plate',i:e.plate}),from=where(e.from)
      const part=has(kit,`p_${dish}_${e.part}`)?`p_${dish}_${e.part}`:'d_'+e.part
      fly(piece(kit,part),from,to,{key:'p'+e.plate+e.part,time:.26});work(from)
    }
    if(e.type==='bake'){
      const from=where({kind:'plate',i:e.plate}),to=where({kind:'cook',id:e.cooker,i:e.slot})
      fly(dishModel(kit,k,e.dish,e.parts,{vessel:false}),from,to,{key:'c'+e.cooker+e.slot,scale:[1,.94]});work(from)
    }
    if(e.type==='serve'){
      const p=person(g.guests.find(q=>q.id===e.guest)),from=where(e.from)
      fly(dishModel(kit,k,e.dish,e.parts,{baked:!!k.dishes[e.dish].bake}),from,place(p,p.q.items.length,e.item),{key:'g'+e.guest+':'+e.item,time:.44,arc:.42,scale:[1,.86]})
      work(from,true)
    }
    if(e.type==='trash'){
      const p=where(e.from);emit(p,0x6b6470,9,{r:.06,up:.4,wild:.1,life:.7});chef.reach(p)
    }
    if(e.type==='done'){const p=where({kind:'cook',id:e.cooker,i:e.slot});emit(p,0xffffff,6,{r:.05,up:.6,wild:.08})}
    if(e.type==='burn'){const p=where({kind:'cook',id:e.cooker,i:e.slot});emit(p,0x4a4348,10,{r:.07,up:.6,wild:.08,life:1.3})}
    if(e.type==='pay'){hold('pay'+e.spot,1);setTimeout(()=>hold('pay'+e.spot,-1),still?0:520);me.joy=.75}
    if(e.type==='coins'){
      // Coins fly to the counter in the corner of the screen.
      const from=V(SPOT_X[e.spot],COUNTER+.06,-.98),to=V((wall.x/screen.w)*2-1,1-(wall.y/screen.h)*2,.9).unproject(camera).sub(camera.position).normalize().multiplyScalar(2.6).add(camera.position)
      const n=Math.min(8,2+Math.ceil(e.coins/8))
      for(let i=0;i<n;i++){const c=new T.Mesh(coinGeo,coinMat);c.rotation.x=1.1;fly(c,from.clone().add(V((i%4-1.5)*.1,.02*i,0)),to,{time:.42+i*.05,arc:.18,scale:[1,.42],spin:7})}
    }
    if(e.type==='angry')me.sad=1
    if(e.type==='over')me.sad=9
    if(e.type==='evening')me.joy=2.4
    if(e.type==='no')shake(e.what)
  }

  // ------------------------------------------------------------------ frame
  const {jobs:_}=assign(g);void _
  function food(dt){
    const {jobs}=assign(g)
    plates.forEach((p,i)=>{
      const q=g.plates[i],dish=q&&baseDish(q.parts[0]),parts=q?q.parts.filter(id=>!held.has('p'+i+id)):[]
      const ready=!!q&&parts.length===q.parts.length&&jobs.some(j=>j.plate===i&&!j.missing.length)
      const sig=q?dish+parts.join('+')+ready:'-'
      if(sig!==p.sig){
        if(p.food)p.o.remove(p.food)
        p.food=q&&(parts.length||q.parts.length)?dishModel(kit,k,dish,parts,{crown:ready}):piece(kit,'v_empty')
        p.o.add(p.food);p.pop=p.sig!==null&&q?1:0;p.sig=sig;p.ready=ready&&!still
        if(ready)emit(p.o.position.clone().setY(TOP+.16),0xffe680,8,{r:.024,up:.75,life:.55,wild:.16,grow:.2,fall:1.6})
      }
      p.pop=Math.max(0,(p.pop||0)-dt*5)
      // A finished plate breathes: it can be tapped.
      const s=1+.09*Math.sin(p.pop*Math.PI)+(p.ready?.035*Math.sin(clock*6):0)
      p.food.scale.setScalar(s)
    })
    for(const s of slots){
      const q=g.cookers[s.id][s.i],there=q&&!held.has('c'+s.id+s.i)
      const sig=there?(q.id||q.dish+q.parts.join('+'))+(q.burnt?'x':q.done?'d':'r'):'-'
      if(sig!==s.sig){
        s.food.clear();s.sig=sig
        if(there){
          let o
          if(q.dish)o=dishModel(kit,k,q.dish,q.parts,{vessel:false,baked:q.done&&!q.burnt})
          else o=piece(kit,(q.done?'hot_':'raw_')+q.id)
          if(q.dish)o.scale.setScalar(.94)
          if(q.burnt)tint(kit,o,'burnt')
          s.food.add(o)
        }
      }
      const r=s.ring;r.o.visible=!!there
      if(!there)continue
      const deep=s.id==='pot'||s.id==='fryer'
      if(!still){
        s.food.position.y=TOP+FOOD[s.id][0]+(deep?.006*Math.sin(clock*5+s.i*2):0)
        s.food.rotation.y=deep?.12*Math.sin(clock*1.3+s.i):0
        if((s.puff-=dt)<0){
          s.puff=q.burnt?.13:q.done?.22:.3
          const p=s.food.position
          emit(sv.set(p.x,p.y+.04,p.z).clone(),q.burnt?0x4a4348:q.heat>.6?0x9a8f8c:0xffffff,1,{r:q.burnt?.07:.045,up:.42,wild:.08,life:1.1})
        }
      }
      r.o.quaternion.copy(camera.quaternion)
      const hot=q.done&&!q.burnt&&q.heat>.45
      r.sign.visible=q.done;r.disc.visible=r.arc.visible=!q.done
      if(!q.done)r.set(q.p||0,0)
      else{
        r.sign.material=q.burnt||hot?hotMat:doneMat
        const w=still?1:hot||q.burnt?1.05+.14*Math.sin(clock*14):1.02+.07*Math.sin(clock*6)
        r.sign.scale.setScalar(w)
      }
    }
    for(const f of flames){
      const q=g.cookers[f.id][f.i];f.heat+=((q?1:.42)-f.heat)*(1-Math.exp(-dt*7))
      f.m.color.setScalar(f.heat*(still?1:.9+.1*Math.sin(clock*11+f.i*3)+.06*Math.sin(clock*23)))
    }
    for(const id in shelves){
      const s=shelves[id],n=g.stock[id].n
      s.list.forEach((c,i)=>{
        const on=i<n
        s.grow[i]=on?Math.min(1,s.grow[i]+dt*5):0
        c.visible=on;c.scale.setScalar(s.base[i]*(still?1:s.grow[i]<1?1.1*Math.sin(s.grow[i]*1.9)/.946*.94:1))
      })
    }
    for(const id in lids){
      const l=lids[id]
      if(l.o.visible&&g.open.has(id)&&!l.open){
        // The lid of a new dish jumps off.
        if(l.under)l.under.visible=true;if(l.empty)l.empty.visible=false
        l.t-=dt*(still?99:1.1);l.o.position.y=l.y+(1-Math.max(0,l.t))**2*.9;l.o.rotation.z=(1-l.t)*.9
        l.o.scale.setScalar(Math.max(.01,Math.min(1,l.t*2.4)))
        if(l.t<=0){l.open=true;l.o.visible=false}
      }
    }
    if(meat&&!still){const a=clock*.7;meat.rotation.y=a;meat.position.set(.03*Math.sin(a),0,-.03+.03*Math.cos(a))}
    for(let i=wobbles.length-1;i>=0;i--){const w=wobbles[i];w.t+=dt;w.o.position.x=w.x+Math.sin(w.t*46)*.02*Math.max(0,1-w.t/.32);if(w.t>.32){w.o.position.x=w.x;wobbles.splice(i,1)}}
  }
  function hero(dt){
    me.rest-=dt;me.serve-=dt;me.joy-=dt;me.sad-=dt
    if(me.rest<0)me.to=0
    const turned=me.serve>0,was=me.x,k1=1-Math.exp(-dt*7),k2=1-Math.exp(-dt*13)
    me.x+=(me.to-me.x)*k1;me.z+=((turned?-.36:AISLE)-me.z)*k2;me.yaw+=((turned?0:Math.PI)-me.yaw)*k2
    chef.root.position.set(me.x,0,me.z);chef.root.rotation.y=me.yaw
    chef.update(dt,{speed:dt?(me.x-was)/dt:0,joy:me.joy>0&&!turned?1:0,sad:me.sad>0&&me.joy<=0&&!turned?1:0,serve:turned?1:0},still)
  }
  function draw(dt){
    clock+=dt
    flying(dt);food(dt);guests(dt);hero(dt);money(dt);particles(dt)
    renderer.render(scene,camera)
  }
  layout()
  resize(renderer.domElement.clientWidth||innerWidth,renderer.domElement.clientHeight||innerHeight)
  return {scene,camera,draw,event,pick,rect,resize,project,targets,people,chef,
    set purse(p){wall=p},
    head:i=>project(V(SPOT_X[i],1.42,HALL_Z)),
    pile:i=>project(V(SPOT_X[i],COUNTER+.1,-.98)),
    stats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,memory:renderer.info.memory.geometries}),
    dispose(){
      chef.dispose()
      for(const p of people.values())p.fig.dispose()
      for(const f of pool.values())f.dispose()
      for(const o of owned)o.dispose?.()
      for(const m of kit.tints.values())m.dispose()
      kit.tints.clear();scene.clear()
    }}
}
