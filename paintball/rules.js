import {FAMILY} from '../football/match.js'
import {STEP_UP,TALL,BODY} from './world.js'
import {MAPS,world} from './maps.js'

// The whole match without graphics, 60 steps a second. Teams: 0 is blue, 1 is orange.
// A match is always five rounds. Whoever is marked waits for the next round.
// The team that marks all four rivals gets one point; when the time is up the round is a draw.
export const HZ=60, DT=1/HZ, ROUNDS=5, TIME=150, AMMO=40, PAUSE=4, DROPS=3
export {FAMILY}
// think: seconds before a rival reacts. miss: metres of error at 20 m. rate: pause between bursts.
// drops: how many hits the player survives. aid: how far the player's aim is helped, in radians.
export const LEVELS=[
  {name:'Лёгкий',note:'Выбываешь после 6 попаданий',drops:6,think:1.35,miss:3,rate:1.7,speed:3.1,turn:2.4,sight:22,aid:.17},
  {name:'Нормальный',note:'Выбываешь после 5 попаданий',drops:5,think:1,miss:2.4,rate:1.35,speed:3.5,turn:3,sight:26,aid:.115},
  {name:'Тяжёлый',note:'Выбываешь после 4 попаданий',drops:4,think:.75,miss:1.85,rate:1.05,speed:4,turn:3.8,sight:30,aid:.065},
  {name:'Очень тяжёлый',note:'Все наравне: 3 попадания',drops:3,think:.55,miss:1.4,rate:.8,speed:4.4,turn:4.8,sight:33,aid:.035}
]
// Team mates always play at the same calm level.
const MATE={think:1,miss:2.35,rate:1.35,speed:3.8,turn:3.4,sight:28}
const GUESTS=['Лев','Рома','Марк','Тимур','Макс','Карим','Али','Саша']
export const SPEED=5.1, CRAWL=.5, JUMP=6.1, GRAVITY=17, BALL=44, DROP=5, BALL_LIFE=1.25, FIRE=.18, GUARD=1.1
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// low goes from 0 (standing) to 1 (crouching). A crouching child fits behind any low cover.
export const eye=p=>p.y+1.5-.55*p.low, gun=p=>p.y+1.27-.52*p.low
const tall=p=>1.88-.74*p.low, middle=p=>1.05-.45*p.low
export const heading=(yaw,pitch=0)=>({x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)})

export function createMatch(choice=0,level=1,map=0,random=Math.random){
  // All seven children play. One guest completes the second team.
  const others=FAMILY.filter((_,i)=>i!==choice)
  for(let i=others.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[others[i],others[j]]=[others[j],others[i]]}
  const guest={name:GUESTS[Math.floor(random()*GUESTS.length)],year:0,look:Math.floor(random()*6),number:1+Math.floor(random()*8)}
  const roster=[FAMILY[choice],...others.slice(0,3),...others.slice(3),guest]
  const field=world(MAPS[map].id)
  const m={map,level,random,field,phase:'ready',wait:3*HZ,ticks:0,total:0,round:1,results:[],score:[0,0],balls:[],events:[],winner:null,threat:new Float32Array(field.size)}
  m.players=roster.map((d,i)=>({...d,i,team:i<4?0:1,skill:i===0?null:i<4?MATE:LEVELS[level],
    x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,grounded:true,out:0,shield:0,cool:0,ammo:AMMO,refill:0,mend:0,guard:0,moved:0,duck:false,low:0,
    stats:{outs:0,gone:0,shots:0,hits:0,run:0,best:0}}))
  for(const p of m.players){
    p.full=p.i===0?LEVELS[level].drops:DROPS
    p.ai=p.i===0?null:{role:p.i%4,path:null,at:0,goal:null,plan:0,look:random()*.3,foe:null,seen:0,since:0,memory:null,burst:0,gap:0,side:1,sway:0,errX:0,errY:0,stuck:0,lastX:0,lastZ:0,jump:0}
    spawn(m,p)
  }
  return m
}
function emit(m,type,data={}){m.events.push({type,...data})}
function spawn(m,p){
  // Places at the base change from round to round.
  const s=m.field.bases[p.team][(p.i+m.round-1)%4]
  Object.assign(p,{x:s.x,z:s.z,y:0,ox:s.x,oy:0,oz:s.z,vx:0,vy:0,vz:0,yaw:p.team?Math.PI/2:-Math.PI/2,pitch:0,out:0,shield:p.full,cool:.3,ammo:AMMO,refill:0,mend:0,guard:0,duck:false,low:0,grounded:true})
  if(p.ai)Object.assign(p.ai,{role:(p.i+m.round-1)%4,path:null,foe:null,memory:null,goal:null,plan:0,burst:0,stuck:0,hide:0,rise:0,flee:0})
}

// ------------------------------------------------------------------ paint
function shoot(m,p,dx,dy,dz){
  const from=muzzle(p,dx,dy,dz)
  m.balls.push({x:from.x,y:from.y,z:from.z,vx:dx*BALL,vy:dy*BALL,vz:dz*BALL,by:p.i,team:p.team,t:0})
  p.cool=FIRE;p.ammo--;p.stats.shots++
  if(p.ammo<=0){p.refill=1.5*HZ;emit(m,'refill',{who:p.i})}
  emit(m,'shot',{who:p.i,x:from.x,y:from.y,z:from.z})
}
/** The marker sits at the right shoulder. Never start a ball behind a wall. */
export function muzzle(p,dx,dy,dz){
  const l=Math.hypot(dx,dz)||1,fx=dx/l,fz=dz/l
  return {x:p.x+fx*.42-fz*.13,y:gun(p)+dy*.4,z:p.z+fz*.42+fx*.13}
}
function safeMuzzle(m,p,dx,dy,dz){
  const s=muzzle(p,dx,dy,dz)
  return m.field.clear(p.x,gun(p),p.z,s.x,s.y,s.z)
}
/** Direction that hits a moving target, with the ball's fall taken into account. */
export function intercept(p,q,height=middle(q)){
  let t=0,dx,dy,dz,l
  const sy=gun(p)
  for(let i=0;i<3;i++){
    dx=q.x+q.vx*t-p.x;dz=q.z+q.vz*t-p.z
    dy=q.y+height-sy+.5*DROP*t*t
    l=Math.hypot(dx,dy,dz)||1
    t=l/BALL
  }
  return {x:dx/l,y:dy/l,z:dz/l,l}
}
export function visible(m,p,q){
  const f=m.field,h=eye(p)
  return f.clear(p.x,h,p.z,q.x,q.y+middle(q),q.z)||f.clear(p.x,h,p.z,q.x,q.y+tall(q)-.26,q.z)
}
/** The rival nearest to the line of sight, if the help of this level covers the gap. */
export function assist(m,p,yaw,pitch,reach){
  let best=null,low=reach
  for(const q of m.players){
    if(q.team===p.team||q.out)continue
    const d=dist(p,q)
    if(d>42)continue
    const a=intercept(p,q),ey=wrap(Math.atan2(-a.x,-a.z)-yaw),ep=Math.asin(a.y)-pitch
    const gap=Math.hypot(ey*Math.cos(pitch),ep*.8)-Math.min(.2,.42/d)
    if(gap<low&&visible(m,p,q)){low=gap;best={who:q,aim:a,yaw:ey,pitch:ep,gap}}
  }
  return best
}
function hit(m,q,by,x,y,z){
  const p=m.players[by]
  if(q.out||m.phase!=='play')return
  // After a mark the same child cannot be marked again for a moment, long enough to run for cover.
  if(q.guard){m.players[by].stats.hits++;return}
  p.stats.hits++
  q.shield--;q.mend=0;q.guard=Math.round(GUARD*HZ)
  emit(m,'hit',{who:q.i,by,x,y,z,left:q.shield})
  if(q.shield>0){if(q.ai){q.ai.flee=2.6*HZ;q.ai.plan=0;q.ai.memory={x:p.x,z:p.z,t:m.ticks}}return}
  q.out=1;q.vx=q.vz=0;q.stats.gone++;q.stats.run=0
  p.stats.outs++;p.stats.run++;p.stats.best=Math.max(p.stats.best,p.stats.run)
  emit(m,'out',{who:q.i,by,run:p.stats.run})
  // Rivals remember where the paint came from.
  for(const f of m.players)if(f.ai&&f.team===q.team&&!f.out&&dist(f,q)<22)f.ai.memory={x:p.x,z:p.z,t:m.ticks}
}
const contact={}
function flyBalls(m){
  const {field,players}=m
  for(let i=m.balls.length-1;i>=0;i--){
    const b=m.balls[i]
    b.t+=DT;b.vy-=DROP*DT
    const v=Math.hypot(b.vx,b.vy,b.vz),len=v*DT,dx=b.vx/v,dy=b.vy/v,dz=b.vz/v
    field.ray(b.x,b.y,b.z,dx,dy,dz,len,contact)
    let t=contact.t,who=null
    for(const q of players){
      if(q.team===b.team||q.out)continue
      // A standing capsule: closest point of the flight to the body axis.
      const rx=b.x-q.x,rz=b.z-q.z,A=dx*dx+dz*dz
      const k=clamp(A>1e-6?-(rx*dx+rz*dz)/A:0,0,len)
      const h=b.y+dy*k-q.y
      if(k<=t&&h>.05&&h<tall(q)&&Math.hypot(rx+dx*k,rz+dz*k)<(h>tall(q)-.5?.3:.38)){t=k;who=q}
    }
    const x=b.x+dx*t,y=b.y+dy*t,z=b.z+dz*t
    if(who){
      emit(m,'splat',{x,y,z,nx:-dx,ny:-dy,nz:-dz,team:b.team,body:who.i,size:1})
      hit(m,who,b.by,x,y,z)
      m.balls.splice(i,1)
    }else if(contact.shape!==null){
      emit(m,'splat',{x,y,z,nx:contact.nx,ny:contact.ny,nz:contact.nz,team:b.team,size:1,shape:contact.shape})
      m.balls.splice(i,1)
    }else if(b.t>BALL_LIFE||Math.abs(x)>field.X+6||Math.abs(z)>field.Z+6)m.balls.splice(i,1)
    else{b.x=x;b.y=y;b.z=z}
  }
}

// ---------------------------------------------------------------- movement
/** wx and wz: wanted direction in the world, length up to 1. */
function move(m,p,wx,wz,speed,jump){
  const f=m.field,k=p.grounded?1-Math.exp(-14*DT):1-Math.exp(-3.5*DT)
  p.vx+=(wx*speed-p.vx)*k;p.vz+=(wz*speed-p.vz)*k
  if(jump&&p.grounded){p.vy=JUMP;p.grounded=false;emit(m,'jump',{who:p.i})}
  const ox=p.x,oz=p.z
  p.x+=p.vx*DT;p.z+=p.vz*DT
  f.push(p,p.y)
  const g=f.ground(p.x,p.z,p.y)
  if(p.grounded&&p.vy<=0){
    if(p.y-g>.55){p.grounded=false;p.vy=0}
    else p.y+=(g-p.y)*Math.min(1,DT*18)
  }
  if(!p.grounded){
    p.vy-=GRAVITY*DT;p.y+=p.vy*DT
    if(p.vy<=0&&p.y<=g){p.y=g;p.grounded=true;if(p.vy<-4)emit(m,'land',{who:p.i});p.vy=0}
  }
  // Report the real speed, so animation never runs on the spot against a wall.
  const rx=(p.x-ox)/DT,rz=(p.z-oz)/DT
  if(Math.hypot(rx,rz)<Math.hypot(p.vx,p.vz)*.98){p.vx=rx;p.vz=rz}
  p.moved+=Math.hypot(rx,rz)*DT
}
function upkeep(m,p){
  p.cool=Math.max(0,p.cool-DT)
  p.low=clamp(p.low+(p.duck?1:-1)*DT*6,0,1)
  if(p.refill&&!--p.refill){p.ammo=AMMO;emit(m,'full',{who:p.i})}
  // One drop comes back after ten quiet seconds.
  if(p.guard)p.guard--
  if(p.shield<p.full&&++p.mend>10*HZ){p.shield++;p.mend=0;emit(m,'mend',{who:p.i})}
}

// ------------------------------------------------------------------- hero
function hero(m,p,input){
  p.yaw=wrap(input.yaw);p.pitch=clamp(input.pitch,-1.2,1.2);p.duck=!!input.duck
  const r=Math.min(1,Math.hypot(input.x,input.y)),a=Math.atan2(input.x,input.y)
  // input.y is forward, input.x is right.
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw),fx=-s,fz=-c,rx=c,rz=-s
  const wx=r?(fx*Math.cos(a)+rx*Math.sin(a))*r:0,wz=r?(fz*Math.cos(a)+rz*Math.sin(a))*r:0
  move(m,p,wx,wz,SPEED*(p.low>.5?CRAWL:input.y<-.3?.82:1),input.jump&&!p.duck)
  const free=m.phase==='play'
  if(free&&input.fire&&!p.cool&&!p.refill&&p.ammo>0){
    const d=aimLine(m,p,LEVELS[m.level].aid)
    if(safeMuzzle(m,p,d.x,d.y,d.z)){
      const e=p.low>.5?.003:.007 // A crouching player holds the marker steadier.
      shoot(m,p,d.x+(m.random()-.5)*e,d.y+(m.random()-.5)*e,d.z+(m.random()-.5)*e)
    }else{p.cool=FIRE;emit(m,'splat',{x:p.x+d.x*.45,y:gun(p),z:p.z+d.z*.45,nx:-d.x,ny:0,nz:-d.z,team:p.team,size:1});p.ammo--;if(p.ammo<=0){p.refill=1.5*HZ;emit(m,'refill',{who:p.i})}}
  }
}
/** Where a ball of the player goes: towards a helped target or the point under the crosshair. */
export function aimLine(m,p,reach){
  const help=assist(m,p,p.yaw,p.pitch,reach)
  if(help)return help.aim
  const d=heading(p.yaw,p.pitch)
  m.field.ray(p.x,eye(p),p.z,d.x,d.y,d.z,45,contact)
  const x=p.x+d.x*contact.t-p.x,y=eye(p)+d.y*contact.t-gun(p),z=p.z+d.z*contact.t-p.z,l=Math.hypot(x,y,z)
  // Lift the line a little, so the paint lands under the crosshair in spite of gravity.
  const t=l/BALL,up=y+.5*DROP*t*t,n=Math.hypot(x,up,z)
  return n>.5?{x:x/n,y:up/n,z:z/n}:d
}

// ------------------------------------------------------------------- bots
const HUNT=35
export const alive=(m,team)=>m.players.reduce((n,p)=>n+(p.team===team&&!p.out),0)
function choose(m,p){
  // Roles: 0 centre, 1 and 2 the flanks, 3 stays behind and guards.
  const {field:f,random}=m,ai=p.ai,side=p.team?1:-1
  let goal=ai.memory&&m.ticks-ai.memory.t<8*HZ?ai.memory:null
  // The longer the round, the closer everybody goes: nobody has to search for the last rival.
  if(!goal&&m.ticks>HUNT*HZ){
    const q=m.players.filter(q=>q.team!==p.team&&!q.out).sort((a,b)=>dist(a,p)-dist(b,p))[0]
    if(q){const w=Math.max(3,14-(m.ticks/HZ-HUNT)*.25);goal={x:q.x+(random()-.5)*w,z:q.z+(random()-.5)*w}}
  }
  const lane=[0,-13,13,0][ai.role]*(p.team?-1:1)
  const push=alive(m,p.team)>alive(m,1-p.team)?6:0
  const early=m.ticks<12*HZ?9:0 // Nobody storms the middle in the first seconds.
  const front=goal?null:{x:side*(([5,2,2,16][ai.role])+early-push-random()*22),z:lane+(random()-.5)*14}
  const target=goal||front
  let best=null,high=-Infinity
  for(let k=0;k<14;k++){
    const c=f.covers[Math.floor(random()*f.covers.length)],d=Math.hypot(c.x-target.x,c.z-target.z),own=dist(c,p)
    const want=ai.flee?Math.max(0,16-d)+own*.9:goal?Math.abs(d-13):d
    let v=-want*1.1-own*.28+random()*5
    // Prefer something solid between the place and the rivals.
    const a=Math.atan2(target.x-c.x,target.z-c.z)
    if(c.sides&1<<(Math.round(a/(Math.PI/4))+8)%8)v+=5
    for(const q of m.players)if(q!==p&&q.team===p.team&&!q.out&&dist(q,c)<4)v-=7
    if(v>high){high=v;best=c}
  }
  ai.goal=best
  ai.path=f.path(p.x,p.z,best.x,best.z,i=>m.threat[i]>0?m.threat[i]*1.4:0)
  ai.at=0
  ai.plan=(2.2+random()*3.4)*HZ
}
function look(m,p){
  const ai=p.ai,s=p.skill
  let best=null,low=Infinity
  for(const q of m.players){
    if(q.team===p.team||q.out)continue
    const d=dist(p,q)
    if(d>s.sight)continue
    const off=Math.abs(wrap(Math.atan2(-(q.x-p.x),-(q.z-p.z))-p.yaw))
    // Something very close is noticed even from behind.
    if(off>1.15&&d>5&&q!==ai.foe)continue
    if(!visible(m,p,q))continue
    const v=d+(q===ai.foe?-6:0)+(q.i===0?m.level*-1+1.5:0)
    if(v<low){low=v;best=q}
  }
  if(best!==ai.foe){ai.since=0;ai.sway=m.random()*6}
  ai.foe=best
  if(best){ai.memory={x:best.x,z:best.z,t:m.ticks};ai.seen=m.ticks}
}
/** Something in front hides a crouching child but lets a standing one shoot over it. */
function behindLow(m,p,yaw){
  const x=-Math.sin(yaw),z=-Math.cos(yaw)
  return m.field.ray(p.x,p.y+.72,p.z,x,0,z,1.9,contact)&&!m.field.ray(p.x,p.y+1.4,p.z,x,0,z,2.2,contact)
}
function bot(m,p){
  const ai=p.ai,s=p.skill,{random,field:f}=m
  if((ai.look-=DT)<=0){look(m,p);ai.look=.14+random()*.12}
  let wx=0,wz=0,speed=s.speed,jump=false,yaw=p.yaw,pitch=0
  if(ai.flee)ai.flee--
  if(--ai.plan<=0||!ai.path)choose(m,p)
  const way=ai.path?.[ai.at]
  if(way){
    const dx=way.x-p.x,dz=way.z-p.z,d=Math.hypot(dx,dz)
    if(d<.55){ai.at++;if(ai.at>=ai.path.length)ai.plan=Math.min(ai.plan,(.8+random()*2)*HZ)}
    else{wx=dx/d;wz=dz/d;yaw=Math.atan2(-wx,-wz)}
  }else if(ai.memory)yaw=Math.atan2(-(ai.memory.x-p.x),-(ai.memory.z-p.z))
  else yaw=(p.team?Math.PI/2:-Math.PI/2)+Math.sin(m.ticks/90+p.i)*.9
  const foe=ai.foe&&!ai.foe.out?ai.foe:null
  if(foe){
    ai.since+=DT
    const a=intercept(p,foe),d=dist(p,foe)
    // The error drifts smoothly and shrinks while the target stays in view.
    const calm=Math.max(.45,1.25-ai.since*.3),wide=s.miss/20*calm*(1-.25*p.low)
    ai.sway+=DT
    ai.errX+=((Math.sin(ai.sway*2.3+p.i)+Math.sin(ai.sway*3.9))*.62*wide-ai.errX)*DT*5
    ai.errY+=((Math.sin(ai.sway*2.9+2+p.i))*.55*wide-ai.errY)*DT*5
    yaw=Math.atan2(-a.x,-a.z)+ai.errX;pitch=Math.asin(a.y)+ai.errY
    // Side steps in the open, steady feet behind cover, a step back when crowded.
    const fx=-Math.sin(yaw),fz=-Math.cos(yaw)
    if(random()<DT*.9)ai.side*=-1
    const step=Math.sin(ai.sway*1.7)>-.25?ai.side:0,back=d<9?-.8:d>21?.5:0
    const sx=-fz*step*.8+fx*back,sz=fx*step*.8+fz*back
    if(ai.path&&ai.at<ai.path.length&&(p.refill||ai.flee)){speed*=1.12}
    else{wx=sx;wz=sz;speed*=.72}
    if(m.phase==='play'&&!p.refill&&!ai.flee&&ai.since>s.think){
      ai.gap-=DT
      if(ai.gap<=0&&ai.burst<=0)ai.burst=2+Math.floor(random()*3)
      const off=Math.abs(wrap(yaw-p.yaw))
      if(ai.burst>0&&!p.cool&&off<.12){
        const h=heading(p.yaw,p.pitch)
        if(safeMuzzle(m,p,h.x,h.y,h.z))shoot(m,p,h.x,h.y,h.z)
        else ai.side*=-1
        p.cool=FIRE*1.35
        if(--ai.burst<=0)ai.gap=s.rate*(.7+random()*.7)
      }
    }
  }
  // Behind low cover a bot hides while it refills, after a hit and now and then between bursts.
  if(ai.hide>0){ai.hide--;if(!ai.hide)ai.rise=(1.6+random()*2)*HZ}
  else if(ai.rise>0)ai.rise--
  else if((p.refill||p.mend&&p.mend<20&&p.shield<p.full||random()<DT*(foe?.55:.25))&&behindLow(m,p,yaw))ai.hide=(.9+random()*1.5)*HZ
  p.duck=ai.hide>0
  if(p.duck){wx=wz=0}
  const turn=wrap(yaw-p.yaw),most=(foe?s.turn:5)*DT
  p.yaw=wrap(p.yaw+clamp(turn*DT*9,-most,most))
  p.pitch+=clamp(pitch-p.pitch,-3*DT,3*DT)
  // Stay apart from team mates.
  for(const q of m.players)if(q!==p&&!q.out){
    const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz)
    if(d<1.3&&d>.01){wx+=dx/d*(1.3-d);wz+=dz/d*(1.3-d)}
  }
  const l=Math.hypot(wx,wz)
  if(l>1){wx/=l;wz/=l}
  // Leave a corner: jump first, then ask for a new way.
  if(m.ticks%30===p.i){
    if(l>.4&&Math.hypot(p.x-ai.lastX,p.z-ai.lastZ)<.35){if(++ai.stuck===1)jump=!p.duck;else if(ai.stuck>1){ai.path=null;ai.stuck=0;ai.side*=-1}}
    else ai.stuck=0
    ai.lastX=p.x;ai.lastZ=p.z
  }
  move(m,p,wx,wz,speed,jump)
}
function danger(m){
  // Paint in the air makes the area less attractive for the next path.
  const t=m.threat
  for(let i=0;i<t.length;i++)if(t[i])t[i]=t[i]<.05?0:t[i]*.8
  for(const p of m.players)if(p.out){const f=m.field,i=f.cell(p.x,p.z);for(const j of [i,i+1,i-1,i+f.W,i-f.W])if(j>=0&&j<t.length)t[j]=Math.min(4,t[j]+1.5)}
}
/** Closes the round. winner: 0, 1 or null for a draw. */
function close(m,winner){
  m.results.push(winner)
  if(winner!==null)m.score[winner]++
  m.phase='round';m.wait=PAUSE*HZ
  emit(m,'round',{round:m.round,winner})
}
function next(m){
  if(m.round>=ROUNDS){
    m.phase='end'
    m.winner=m.score[0]===m.score[1]?null:Number(m.score[1]>m.score[0])
    emit(m,'end')
    return
  }
  m.round++;m.phase='ready';m.wait=3*HZ;m.ticks=0
  m.balls.length=0
  m.threat.fill(0)
  for(const p of m.players)spawn(m,p)
  emit(m,'ready',{round:m.round})
}
export function step(m,input){
  if(m.phase==='end')return
  if(m.phase==='ready'){
    if(--m.wait<=0){m.phase='play';m.ticks=0;emit(m,'start',{round:m.round})}
    else if(m.wait%HZ===0)emit(m,'count',{n:m.wait/HZ})
    const p=m.players[0];p.yaw=wrap(input.yaw);p.pitch=clamp(input.pitch,-1.2,1.2)
    return
  }
  m.ticks++;m.total++
  for(const p of m.players){p.ox=p.x;p.oy=p.y;p.oz=p.z}
  if(m.ticks%30===0)danger(m)
  for(const p of m.players){
    if(p.out){
      p.out++;p.vy-=GRAVITY*DT
      const g=m.field.ground(p.x,p.z,p.y)
      p.y+=p.vy*DT
      if(p.y<=g){p.y=g;p.vy=0}
      continue
    }
    if(m.phase==='round'){move(m,p,0,0,0,false);continue}
    upkeep(m,p)
    if(p.ai)bot(m,p);else hero(m,p,input)
  }
  flyBalls(m)
  if(m.phase==='round'){if(--m.wait<=0)next(m);return}
  const us=alive(m,0),them=alive(m,1)
  if(!us||!them)close(m,us?0:them?1:null)
  else if(m.ticks>=TIME*HZ)close(m,null)
}
export const left=m=>m.phase==='ready'?TIME:Math.max(0,TIME-m.ticks/HZ)
export const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
export const accuracy=p=>p.stats.shots?Math.min(100,Math.round(p.stats.hits/p.stats.shots*100)):0
/** Table of the result: most rivals marked first, then fewer own exits. */
export const table=(m,team)=>m.players.filter(p=>team===undefined||p.team===team).sort((a,b)=>b.stats.outs-a.stats.outs||a.stats.gone-b.stats.gone)
export {STEP_UP,TALL,BODY,wrap,clamp}
