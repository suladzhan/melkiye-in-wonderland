import * as T from 'three'

// A pose is one flat array: hips 0-2, lean 3-5, spine 6-8, chest 9-11, head 12-14,
// hands 15-22 and 23-30 (position, elbow pole, forearm twist, wrist), feet 31-39 and
// 40-48 (position, yaw, pitch, roll, knee pole). Root space, facing -Z, +X is right.
const AT={hips:0,lean:3,spine:6,chest:9,head:12,L:15,R:23,l:31,r:40}
const SIZE=49
export const make=(base,change={})=>{
  const P=base?Float32Array.from(base):new Float32Array(SIZE)
  for(const [k,v] of Object.entries(change))v.forEach((n,i)=>{if(n!==null)P[AT[k]+i]=n})
  return P
}
const lerp=(out,a,b,t)=>{for(let i=0;i<SIZE;i++)out[i]=a[i]+(b[i]-a[i])*t;return out}
const ease=t=>t*t*(3-2*t)
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))

// Orthodox stance: left foot and left hand lead.
export const STANCE=make(null,{
  hips:[0,.885,.01],lean:[-.05,-.4,0],spine:[-.09,-.02,0],chest:[-.1,-.1,0],head:[-.06,0,0],
  L:[-.17,1.41,-.42,-.34,-1,.1,-.2,.12],R:[.15,1.42,-.3,.36,-1,.12,.2,.12],
  l:[-.15,0,-.23,.02,0,0,0,.05,0],r:[.17,0,.25,-.6,-.3,0,0,.05,0]
})
const GUARD=make(STANCE,{hips:[0,.86,.03],spine:[-.16,-.02,0],chest:[-.16,-.02,0],head:[-.2,0,0],
  L:[-.1,1.63,-.32,-.18,-1,-.1,-.1,.1],R:[.1,1.63,-.3,.18,-1,-.1,.1,.1]})
const STAND=make(STANCE,{hips:[0,.945,0],lean:[0,0,0],spine:[0,0,0],chest:[0,0,0],head:[0,0,0],
  L:[-.3,.98,-.1,-.6,-.1,.7,0,.1],R:[.3,.98,-.1,.6,-.1,.7,0,.1],l:[-.13,0,0,.12,0,0,0,0,0],r:[.13,0,0,-.12,0,0,0,0,0]})
const RAISED=make(STAND,{chest:[.1,0,0],head:[.12,0,0],L:[-.42,2.02,-.05,-1,-.1,.2,0,0],R:[.42,2.02,-.05,1,-.1,.2,0,0]})
const HIP=make(STAND,{L:[-.27,1.06,-.02,-1,.1,.35,.6,0],R:[.27,1.06,-.02,1,.1,.35,-.6,0]})
const SIT=make(STAND,{hips:[0,.52,.1],lean:[.16,0,0],spine:[.05,0,0],chest:[-.02,0,0],head:[-.05,0,0],
  L:[-.27,.66,-.28,-1,-.1,.5,.2,.2],R:[.27,.66,-.28,1,-.1,.5,-.2,.2],l:[-.2,0,-.34,.2,0,0,0,.4,0],r:[.2,0,-.34,-.2,0,0,0,.4,0]})
const TOUCH=make(STANCE,{L:[-.1,1.36,-.56,-.4,-1,.2,-.4,0],R:[.1,1.36,-.56,.4,-1,.2,.4,0],lean:[-.05,-.12,0],chest:[-.1,-.02,0]})
const BUCKLE=make(STANCE,{hips:[.03,.6,.2],lean:[.32,-.2,.12],spine:[.16,0,.06],chest:[.2,0,.05],head:[.5,.2,.15],
  L:[-.42,1.2,-.22,-1,-.4,.3,0,0],R:[.46,1.15,-.1,1,-.4,.3,0,0],l:[-.17,0,-.27,.1,0,0,0,.2,0],r:[.2,0,.12,-.4,-.4,0,0,.2,0]})
const LYING=make(BUCKLE,{hips:[0,.125,.5],lean:[1.52,0,0],spine:[.04,0,0],chest:[-.02,0,0],head:[1.42,.22,0],
  L:[-.62,.06,.92,-.6,-.4,.5,0,0],R:[.56,.06,.72,.6,-.4,.6,0,0],l:[-.2,.015,-.28,.35,1.25,0,-.5,1.1,0],r:[.17,.0,-.02,-.3,.1,0,.35,1.6,0]})
const PROPPED=make(LYING,{hips:[0,.15,.42],lean:[.78,0,0],spine:[-.1,0,0],chest:[-.2,0,0],head:[.12,0,0],
  L:[-.4,.12,.78,-.6,.4,.8,0,0],R:[.4,.12,.76,.6,.4,.8,0,0],l:[-.2,.01,-.36,.3,.5,0,-.3,1.1,0],r:[.18,0,-.06,-.2,0,0,.2,1.5,0]})
const KNEEL=make(STANCE,{hips:[0,.5,.12],lean:[-.3,-.1,0],spine:[-.2,0,0],chest:[-.1,0,0],head:[-.05,0,0],
  L:[-.18,.7,-.36,-1,.2,.2,0,0],R:[.32,.4,-.2,1,.1,.3,0,0],l:[-.16,0,-.3,0,0,0,0,.4,0],r:[.17,.02,.5,-.1,-1.15,0,0,-.6,0]})

/** Key times run from 0 (stance) through 1 (contact) to 2 (stance again). */
const seq=(...keys)=>keys.map(([t,change])=>[t,make(STANCE,change).map((v,i)=>v-STANCE[i])])
const ATTACKS={
  jab:{hand:'L',keys:seq(
    [.42,{L:[-.15,1.49,-.33],chest:[-.08,-.02,0],hips:[.0,.875,.03]}],
    [1,{L:[-.03,1.62,-.9,-.8,-.55,0,-1.3,0],hips:[-.01,.87,-.13],lean:[-.08,-.6,0],spine:[-.1,-.14,0],chest:[-.1,-.28,.04],head:[-.1,.05,0],R:[.12,1.55,-.27]}],
    [1.16,{L:[-.03,1.62,-.86,-.8,-.55,0,-1.3,0],hips:[-.01,.87,-.12],lean:[-.08,-.58,0],spine:[-.1,-.13,0],chest:[-.1,-.25,.04],R:[.12,1.55,-.27]}])},
  cross:{hand:'R',keys:seq(
    [.45,{R:[.19,1.46,-.2],lean:[-.02,-.56,0],chest:[-.06,-.22,0],hips:[.03,.87,.06]}],
    [1,{R:[0,1.62,-.93,.8,-.55,0,1.3,0],hips:[-.05,.86,-.15],lean:[-.12,.34,0],spine:[-.1,.2,0],chest:[-.12,.32,-.04],head:[-.12,-.05,0],L:[-.13,1.56,-.27],r:[.15,0,.2,-.1,-.8]}],
    [1.18,{R:[0,1.62,-.89,.8,-.55,0,1.3,0],hips:[-.05,.86,-.14],lean:[-.12,.32,0],spine:[-.1,.18,0],chest:[-.12,.3,-.04],L:[-.13,1.56,-.27],r:[.15,0,.2,-.1,-.8]}])},
  hook:{hand:'L',keys:seq(
    [.5,{L:[-.36,1.44,-.2,-1,-.4,.3,0,0],lean:[-.05,-.02,0],spine:[-.1,.14,0],chest:[-.1,.22,.05],hips:[-.06,.845,0]}],
    [1,{L:[.02,1.61,-.62,-1,.18,-.05,-1.1,0],lean:[-.08,-.78,0],spine:[-.1,-.26,0],chest:[-.08,-.42,-.05],hips:[.03,.875,-.1],R:[.13,1.56,-.25],l:[-.15,0,-.23,-.5,-.45]}],
    [1.2,{L:[.2,1.6,-.5,-1,.2,-.1,-1.1,0],lean:[-.08,-.86,0],spine:[-.1,-.28,0],chest:[-.08,-.46,-.05],hips:[.04,.875,-.08],R:[.13,1.56,-.25],l:[-.15,0,-.23,-.55,-.45]}])},
  upper:{hand:'R',keys:seq(
    [.52,{R:[.24,1.04,-.12,.4,-.4,1,.8,0],lean:[-.12,-.5,.1],spine:[-.14,-.1,.08],chest:[-.14,-.16,.1],hips:[.06,.78,.04]}],
    [1,{R:[.02,1.56,-.58,.3,-1,-.1,2.3,.2],lean:[.03,.34,-.04],spine:[.02,.2,0],chest:[.04,.3,-.04],hips:[-.03,.94,-.12],head:[-.02,0,0],L:[-.14,1.55,-.26],r:[.15,0,.2,-.1,-.9]}],
    [1.22,{R:[-.03,1.78,-.48,.3,-1,-.1,2.3,.2],lean:[.08,.38,-.04],spine:[.05,.2,0],chest:[.08,.32,-.04],hips:[-.03,.955,-.1],L:[-.14,1.55,-.26],r:[.15,0,.2,-.1,-.95]}])},
  low:{foot:1,keys:seq(
    [.45,{r:[.26,.2,.06,-.3,-.5,0,.5,.3,-.4],hips:[-.05,.9,-.04],lean:[.05,-.05,.03],R:[.22,1.42,-.18],l:[-.13,0,-.2,.6,0]}],
    [1,{r:[-.12,.44,-.8,.95,-.45,0,-.5,.1,-.1],hips:[-.05,.9,-.16],lean:[.16,.72,.1],spine:[-.1,-.16,0],chest:[-.12,-.3,0],R:[.42,1.18,.1,1,.1,.5],L:[-.17,1.5,-.4],l:[-.13,0,-.2,1.15,-.25]}],
    [1.2,{r:[-.2,.4,-.7,1.0,-.45,0,-.5,.1,-.1],hips:[-.05,.9,-.13],lean:[.14,.8,.1],spine:[-.1,-.18,0],chest:[-.12,-.3,0],R:[.42,1.18,.1,1,.1,.5],L:[-.17,1.5,-.4],l:[-.13,0,-.2,1.2,-.2]}])},
  high:{foot:1,keys:seq(
    [.5,{r:[.3,.62,-.02,-.1,-.7,0,.7,.7,-.5],hips:[-.05,.93,-.03],lean:[.14,.16,.12],R:[.28,1.36,-.08],l:[-.12,0,-.18,.8,-.2]}],
    [1,{r:[-.02,1.6,-.8,1.1,-.5,.4,.2,.1,-.3],hips:[-.03,.965,-.2],lean:[.42,.95,.34],spine:[-.02,-.22,-.1],chest:[-.05,-.3,-.12],head:[.02,.05,.1],R:[.46,1.0,.2,1,.1,.6],L:[-.22,1.42,-.34],l:[-.11,0,-.16,1.5,-.4]}],
    [1.22,{r:[-.32,1.46,-.62,1.4,-.5,.3,.8,.1,-.5],hips:[-.03,.96,-.16],lean:[.36,1.15,.3],spine:[-.02,-.22,-.1],chest:[-.05,-.3,-.1],R:[.46,1.0,.2,1,.1,.6],L:[-.22,1.42,-.34],l:[-.11,0,-.16,1.6,-.35]}])}
}
const work=new Float32Array(SIZE)
/** Adds an attack to P and returns the weight of the exact contact. */
function attack(P,id,t,power=1){
  const keys=ATTACKS[id].keys
  let a=null,ta=0
  for(const [time,delta] of [...keys,[2,null]]){
    if(t<=time||time===2){
      let u=clamp((t-ta)/(time-ta))
      // The strike accelerates into the target. Everything else is relaxed.
      u=time===1?u**1.7:ease(u)
      for(let i=0;i<SIZE;i++)P[i]+=((a?a[i]:0)*(1-u)+(delta?delta[i]:0)*u)*power
      break
    }
    a=delta;ta=time
  }
  return t<.5||t>1.6?0:t<1?ease((t-.5)*2):1-ease((t-1)/.6)
}

const local=new T.Vector3()
/** Holds the continuous state of one body: planted feet, springs and blends. */
export function actor(figure,scale=1){
  const {root}=figure
  root.scale.setScalar(scale)
  const P=new Float32Array(SIZE),guardUp=figure.data.build==='Kid'?.05:0
  const feet=[0,1].map(()=>({x:0,z:0,yaw:0,t:1,fx:0,fz:0,fy:0,tx:0,tz:0,ty:0,lift:0}))
  // Damped springs: head pitch, yaw, roll, body pitch, yaw, side.
  const pos=new Float32Array(6),vel=new Float32Array(6)
  let heading=0,placed=false,time=Math.random()*9,base=make(STANCE),settled=''
  const extra={weight:0,x:0,y:0,z:0,side:0}

  function plant(i,P,snap){
    const f=feet[i],o=31+i*9,k=figure.size*scale
    const c=Math.cos(heading),s=Math.sin(heading)
    const lx=P[o]*k,lz=P[o+2]*k
    const wx=root.position.x+lx*c+lz*s,wz=root.position.z-lx*s+lz*c
    if(snap)Object.assign(f,{x:wx,z:wz,yaw:heading,t:1})
    return [wx,wz]
  }
  function walkFeet(dt,vx,vz,free,rate){
    const k=figure.size*scale,c=Math.cos(heading),s=Math.sin(heading)
    const speed=Math.hypot(vx,vz)
    const time=clamp(.27-speed*.045,.13,.27)/rate
    const reach=.07+speed*.07
    for(let i=0;i<2;i++){
      const f=feet[i],o=31+i*9
      const [wx,wz]=plant(i,P,free[i]>.6||!placed)
      if(f.t<1){
        f.t=Math.min(1,f.t+dt/time)
        const u=ease(f.t)
        f.tx+=(wx+vx*time*.55-f.tx)*.35;f.tz+=(wz+vz*time*.55-f.tz)*.35
        f.x=f.fx+(f.tx-f.fx)*u;f.z=f.fz+(f.tz-f.fz)*u
        f.yaw=f.fy+(f.ty-f.fy)*u
        f.lift=Math.sin(Math.PI*f.t)*(.025+.04*Math.min(1.4,speed))
      }else{
        f.lift=0
        const off=Math.hypot(wx-f.x,wz-f.z),turn=Math.abs(Math.atan2(Math.sin(heading-f.yaw),Math.cos(heading-f.yaw)))
        const other=feet[1-i],theirs=plant(1-i,P,false)
        const worse=Math.hypot(theirs[0]-other.x,theirs[1]-other.z)
        if((off>reach||turn>.4)&&other.t>=.82&&off>=worse*.92){
          const to=f.yaw+Math.atan2(Math.sin(heading-f.yaw),Math.cos(heading-f.yaw))
          Object.assign(f,{t:0,fx:f.x,fz:f.z,fy:f.yaw,tx:wx,tz:wz,ty:to})
        }
      }
      // Back to root space, unless a kick or a fall owns this foot.
      const w=1-free[i],dx=f.x-root.position.x,dz=f.z-root.position.z
      P[o]+=((dx*c-dz*s)/k-P[o])*w
      P[o+2]+=((dx*s+dz*c)/k-P[o+2])*w
      P[o+1]+=f.lift/k*w
      P[o+3]+=(f.yaw-heading)*w
      if(f.t<1)P[o+4]-=.5*Math.sin(Math.PI*f.t)*Math.min(1,speed)*w
    }
    placed=true
  }
  function shake(event){
    // Punches from the attacker's left arrive on the defender's right cheek.
    const n=Math.min(1.5,.45+event.damage*.14)*(event.guard?.3:1),s=event.side
    if(event.at==='leg'){vel[3]-=1.6*n;vel[5]+=1.1*n;return}
    const id=event.id
    if(id==='hook'||id==='high'){vel[1]-=s*13*n;vel[2]-=s*6*n;vel[4]-=s*4*n;vel[5]-=s*2.1*n}
    else if(id==='upper'){vel[0]+=14*n;vel[3]+=4*n}
    else{vel[0]+=9*n;vel[1]-=s*3*n;vel[3]+=2.6*n;vel[4]-=s*1.5*n}
  }
  /** d: where the root stands, what the body does and, in a fight, whom it hits. */
  function update(dt,d){
    time+=dt
    root.position.set(d.x,0,d.z)
    const want=Math.atan2(-d.fx,-d.fz)
    const turn=Math.atan2(Math.sin(want-heading),Math.cos(want-heading))
    if(!placed||d.snap){heading=want;placed=false}
    else heading+=turn*(1-Math.exp(-(d.turn||16)*dt))
    root.rotation.y=heading
    for(let i=0;i<6;i++){
      const stiff=i<3?210:130,damp=i<3?15:14
      const steps=Math.max(1,Math.ceil(dt/.008)),q=dt/steps
      for(let n=0;n<steps;n++){vel[i]+=(-stiff*pos[i]-damp*vel[i])*q;pos[i]+=vel[i]*q}
    }
    const goal=POSES[d.pose]?.(d,time)||STANCE
    const name=d.pose
    if(d.snap||!settled)base.set(goal)
    else lerp(base,base,goal,1-Math.exp(-(d.blend||11)*dt))
    settled=name
    P.set(base)
    const fight=d.pose==='stance'
    if(fight||d.pose==='touch'){
      P[16]+=guardUp;P[24]+=guardUp;P[17]-=guardUp*.6;P[25]-=guardUp*.6
    }
    const free=[d.floor||0,d.floor||0]
    const breath=Math.sin(time*(d.tired?5.2:2.8))
    if(d.floor!==1){
      const bob=fight?Math.sin(time*6.2):0
      P[1]+=.008*bob+.004*breath
      P[10]+=.012*Math.sin(time*3.1)
      P[9]+=.012*breath*(d.tired?3:1)
      if(fight){
        P[15]+=.012*Math.sin(time*3.3);P[16]+=.012*bob;P[24]-=.012*bob
        P[17]+=.012*Math.cos(time*2.7)
      }
    }
    if(d.walking){
      // Shoulders and arms answer the stride of a walk-out.
      const w=Math.sin(d.stride),k=d.walking
      P[7]+=.1*w*k;P[10]-=.14*w*k
      P[17]-=.17*w*k;P[25]+=.17*w*k
      P[1]+=.014*Math.cos(d.stride*2)*k
    }
    if(d.block>.01)for(let i=0;i<SIZE;i++)P[i]+=(GUARD[i]+((i===16||i===24)?guardUp:0)-STANCE[i])*d.block
    if(d.dodge){
      const k=Math.sin(Math.min(1,d.dodge.t/.38)*Math.PI),s=d.dodge.side
      P[0]+=.2*s*k;P[1]-=(d.dodge.back?.03:.13)*k
      P[5]-=.24*s*k;P[8]-=.12*s*k;P[14]-=.2*s*k
      if(d.dodge.back){P[2]+=.13*k;P[3]+=.26*k;P[6]+=.14*k;P[12]+=.06*k}
      else P[6]-=.12*k
      P[15]+=.2*s*k;P[23]+=.2*s*k;P[16]-=.09*k;P[24]-=.09*k
    }
    extra.weight=0
    if(d.move){
      const w=attack(P,d.move.id,d.move.t,1),spec=ATTACKS[d.move.id]
      if(spec.foot===1)free[1]=clamp(d.move.t<1?d.move.t*5:(1.95-d.move.t)*4)
      if(d.target&&w>0){
        // Bring the glove or the shin exactly to the target, not merely near it.
        local.copy(d.target)
        root.updateMatrixWorld()
        root.worldToLocal(local).divideScalar(figure.size)
        const o=spec.hand==='L'?15:spec.hand==='R'?23:40
        // Stop the wrist short of the face by the length of the glove, along the arm.
        const kick=spec.foot===1,pad=(kick?.16:d.move.id==='upper'?.2:.37)/figure.size/scale
        const dy=kick?0:local.y-1.45,r=Math.hypot(local.x,dy,local.z)||1
        local.x-=local.x/r*pad;local.y-=dy/r*pad;local.z-=local.z/r*pad
        if(kick)local.y-=.05
        if(d.move.id==='hook'){local.x-=.13;local.z-=.1}
        if(d.move.id==='upper')local.y-=.24
        const limit=kick?1:.94
        const lunge=clamp(-local.z-limit,0,.42)*w
        P[2]-=lunge
        for(let i=0;i<3;i++)P[o+i]+=([local.x,local.y,local.z][i]-P[o+i])*w*.97
        extra.weight=w
      }
    }
    P[12]+=pos[0]*.05;P[13]+=pos[1]*.05;P[14]+=pos[2]*.05
    P[6]+=pos[3]*.035;P[9]+=pos[3]*.03;P[10]+=pos[4]*.04;P[0]+=pos[5]*.03;P[2]+=pos[3]*.012
    if(d.look){P[12]+=d.look.pitch||0;P[13]+=d.look.yaw||0}
    walkFeet(dt,d.vx||0,d.vz||0,free,d.rate||1)
    d.adjust?.(P)
    figure.apply(P)
    figure.blink(time,d.shut||0)
  }
  return {figure,update,shake,P,reset(){placed=false;settled='';pos.fill(0);vel.fill(0)}}
}

const sway=(P,time,k=.02)=>{P[0]+=k*Math.sin(time*1.7);return P}
const temp=new Float32Array(SIZE),temp2=new Float32Array(SIZE)
/** Continuous poses. Numbers in d.u drive falls and other scripted actions. */
const POSES={
  stance:()=>STANCE,
  stand:(d,t)=>sway(lerp(temp,STAND,STAND,0),t,.012),
  hips:(d,t)=>sway(lerp(temp,HIP,HIP,0),t,.015),
  walk:()=>lerp(temp,STAND,STANCE,.32),
  raised:(d,t)=>{
    lerp(temp,RAISED,RAISED,0)
    const pump=.07*Math.sin(t*7)
    temp[16]+=pump;temp[24]-=pump;temp[1]+=.012*Math.abs(Math.sin(t*7))
    return temp
  },
  hop:(d,t)=>{
    lerp(temp,RAISED,RAISED,0)
    const j=Math.abs(Math.sin(t*5.4))
    temp[1]+=.05*j-.03;temp[16]+=.12*Math.sin(t*10.8);temp[24]+=.12*Math.sin(t*10.8+1)
    return temp
  },
  touch:()=>TOUCH,
  sit:(d,t)=>{lerp(temp,SIT,SIT,0);temp[9]-=.05*(1+Math.sin(t*4.4));temp[10]=.05*Math.sin(t*.9);return temp},
  slump:()=>{lerp(temp,SIT,SIT,0);temp[6]-=.3;temp[12]-=.4;return temp},
  fall:d=>{
    // Two beats: the knees give way, then the back reaches the canvas.
    const u=d.u
    if(u<.38)return lerp(temp,STANCE,BUCKLE,ease(u/.38))
    if(u<1){lerp(temp,BUCKLE,LYING,((u-.38)/.62)**1.6);return temp}
    lerp(temp,LYING,LYING,0)
    temp[1]+=.03*Math.exp(-(u-1)*5)*Math.abs(Math.sin((u-1)*13))
    return temp
  },
  rise:d=>{
    const u=clamp(d.u)*3
    if(u<1)return lerp(temp,LYING,PROPPED,ease(u))
    if(u<2)return lerp(temp,PROPPED,KNEEL,ease(u-1))
    return lerp(temp,KNEEL,STANCE,ease(u-2))
  },
  // ------------------------------------------------------------- referee
  watch:(d,t)=>{
    lerp(temp,STAND,STAND,0)
    temp.set([-.24,1.12,-.26,-.7,-.6,.4,.3,.1],15);temp.set([.24,1.12,-.26,.7,-.6,.4,-.3,.1],23)
    temp[1]-=.03;temp[6]-=.1;temp[12]-=.06
    return sway(temp,t,.02)
  },
  begin:d=>{
    // Arms apart, then the hands meet: "Fight!"
    POSES.watch(d,0)
    const k=ease(clamp(d.u*2.2)),z=ease(clamp(d.u*4-2.6))
    temp2.set(temp)
    temp2.set([-.62+.52*z,1.35,-.32-.22*z,-.5,-.7,.4,.2,.1],15);temp2.set([.62-.52*z,1.35,-.32-.22*z,.5,-.7,.4,-.2,.1],23)
    return lerp(temp,temp,temp2,k)
  },
  count:d=>{
    POSES.watch(d,0)
    const k=d.u // 0 when the number is called, 1 before the next.
    const down=1-ease(clamp(k*2.4))+ease(clamp((k-.55)*2.4))
    temp.set([.3,.98+.85*down,-.5+.1*down,1,-.2,.3,0,0],23)
    temp.set([-.25,1.2,-.42,-1,-.4,.3,0,0],15)
    temp[1]-=.1;temp[6]-=.34;temp[9]-=.2;temp[12]-=.62
    return temp
  },
  wave:(d,t)=>{
    POSES.watch(d,0)
    const s=Math.sin(t*9)
    temp.set([-.28+.34*s,1.92,-.24,-1,-.1,0,0,0],15);temp.set([.28-.34*s,1.92,-.3,1,-.1,0,0,0],23)
    return temp
  },
  lift:d=>{
    // Raises the winner's glove. d.side selects the arm, 0 lifts both in a draw.
    POSES.watch(d,0)
    for(const [o,s] of [[15,-1],[23,1]]){
      const up=d.side===0||d.side===s
      temp.set(up?[s*.46,1.95,-.05,s,-.2,.3,0,0]:[s*.42,.98,-.12,s,-.2,.6,0,0],o)
    }
    return temp
  },
  // The winner's arm nearest to the referee goes up with it.
  winner:(d,t)=>{
    lerp(temp,STAND,STAND,0)
    const o=d.side>0?23:15,s=d.side
    temp.set([s*.38,1.98+.03*Math.sin(t*6),-.04,s,-.1,.2,0,0],o)
    temp[12]=.12
    return temp
  },
  loser:()=>{lerp(temp,HIP,HIP,0);temp[12]=-.38;temp[6]=-.1;return temp},
  drawn:(d,t)=>POSES.winner(d,t)
}
