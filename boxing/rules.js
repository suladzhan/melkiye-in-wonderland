// Kickboxing without grappling. Metres and seconds, ring centre at the origin.
// The hero starts from the red corner (-x, +z), the rival from blue (+x, -z).
import {FIGHTERS,RIVALS} from './roster.js'

export const HZ=120,DT=1/HZ,ROUNDS=10,ROUND=60*HZ,REST=15*HZ
export const RING=2.58 // How close to the ropes a body can stand.
export const LEVELS=[
  {name:'Лёгкий',react:.42,defend:.26,dodge:.12,gap:1.6,tell:1.8,power:.72,hp:100,speed:1.3,combo:2,heart:0},
  {name:'Нормальный',react:.32,defend:.44,dodge:.2,gap:1.22,tell:1.42,power:1.05,hp:108,speed:1.55,combo:3,heart:1},
  {name:'Тяжёлый',react:.25,defend:.6,dodge:.3,gap:.9,tell:1.18,power:1.4,hp:114,speed:1.78,combo:3,heart:2},
  {name:'Очень тяжёлый',react:.19,defend:.72,dodge:.4,gap:.74,tell:1.04,power:1.42,hp:114,speed:1.95,combo:4,heart:3}
]
// start: wind-up before contact, end: recovery. Reach is measured centre to centre.
export const MOVES={
  jab:{name:'Джеб',start:.13,end:.2,reach:1.42,damage:1.7,cost:3,side:-1,at:'head',push:.35},
  cross:{name:'Кросс',start:.18,end:.27,reach:1.46,damage:3.1,cost:5,side:1,at:'head',push:.75},
  hook:{name:'Хук',start:.21,end:.3,reach:1.2,damage:3.9,cost:6,side:-1,at:'head',push:.8},
  upper:{name:'Апперкот',start:.23,end:.34,reach:1.1,damage:4.6,cost:7,side:1,at:'head',push:.6},
  low:{name:'Лоу-кик',start:.25,end:.35,reach:1.6,damage:2.7,cost:5,side:1,at:'leg',push:.3,kick:true},
  high:{name:'Хай-кик',start:.36,end:.48,reach:1.62,damage:6.6,cost:9,side:1,at:'head',push:1.25,kick:true}
}
// The player only chooses a hand or a leg. The boxer picks the technique.
const CHAIN={hand:['jab','cross','hook','upper'],leg:['low','high']}
const COMBOS={
  boxer:[['jab'],['jab','cross'],['jab','jab','cross'],['jab','cross','hook'],['jab','cross','hook','cross'],['cross','hook'],['jab','low']],
  kicker:[['low'],['jab','low'],['jab','cross','low'],['high'],['jab','high'],['cross','low'],['jab','cross','high']],
  brawler:[['hook'],['cross','hook'],['hook','upper'],['jab','upper'],['cross','hook','upper'],['hook','cross','hook','upper'],['low','cross']],
  counter:[['jab'],['jab','cross'],['cross'],['low'],['jab','hook'],['cross','hook','low']]
}
const SIEGE=[['low'],['low','hook'],['cross','low'],['hook','upper','low'],['low','cross','low']]
const HOME={boxer:1.38,kicker:1.52,brawler:1.12,counter:1.45}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const other=(m,f)=>m.fighters[1-f.i]
export const distance=m=>Math.hypot(m.fighters[0].x-m.fighters[1].x,m.fighters[0].z-m.fighters[1].z)

export function createBout(choice=0,level=1,rival=0,random=Math.random){
  const L=LEVELS[level]
  const make=(i,data,hp,power,speed,tell)=>({i,data,name:data.name,x:0,z:0,vx:0,vz:0,kx:0,kz:0,fx:0,fz:0,hp,maxHp:hp,
    stamina:100,legs:0,power,speed,tell,move:null,seq:0,next:null,nextT:0,block:0,guarding:false,dodge:null,dodgeWait:0,
    stun:0,safe:0,counter:0,rest:9,last:'',repeat:0,recent:[],chain:0,lastAt:-9,guardT:0,downs:0,falls:0,down:null,score:[0,0,0],
    stats:{thrown:0,landed:0,kicks:0,blocked:0,perfect:0,evaded:0,power:0},round:{damage:0,hits:0,thrown:0}})
  const foe=RIVALS[level][rival]
  const m={choice,level,rival,random,phase:'walk',who:1,wait:4.4*HZ,round:1,ticks:0,elapsed:0,freeze:0,events:[],
    fighters:[make(0,FIGHTERS[choice],100,1.42,1.95,1),make(1,foe,L.hp,L.power,L.speed,L.tell)],
    ai:{seen:0,act:null,actAt:0,hold:0,wall:0,plan:[],gap:1,turn:1,turnT:0,range:HOME[foe.type]},
    ref:{x:0,z:-1.9,fx:0,fz:1,side:1},cards:[],count:0,effort:0,winner:null,method:''}
  corners(m)
  return m
}
function emit(m,type,data={}){m.events.push({type,...data})}
function setPhase(m,phase,seconds,data){
  m.phase=phase
  m.wait=Math.round(seconds*HZ)
  emit(m,phase,data)
}
function still(f){
  Object.assign(f,{vx:0,vz:0,kx:0,kz:0,move:null,next:null,block:0,guarding:false,dodge:null,dodgeWait:0,stun:0,safe:0,counter:0})
}
function corners(m,d=2.22){
  const [a,b]=m.fighters
  still(a);still(b)
  a.x=-d;a.z=d;b.x=d;b.z=-d
  face(m)
}
function face(m){
  const [a,b]=m.fighters
  const x=b.x-a.x,z=b.z-a.z,r=Math.hypot(x,z)||1
  a.fx=x/r;a.fz=z/r;b.fx=-a.fx;b.fz=-a.fz
}
function announce(m){
  corners(m,.82)
  for(const f of m.fighters){
    f.downs=0
    f.round={damage:0,hits:0,thrown:0}
  }
  m.ticks=0
  Object.assign(m.ref,{x:-1.35,z:-1.35,side:-1})
  m.ai.plan=[];m.ai.gap=.9;m.ai.act=null;m.ai.hold=0
  setPhase(m,'bell',2.1)
}
/** Skip introductions and the break. Everything else has to be fought out. */
export function skip(m){
  if(m.phase==='walk'||m.phase==='present'){corners(m,.62);setPhase(m,'touch',2.6)}
  else if(m.phase==='touch')announce(m)
  else if(m.phase==='rest'){m.round++;announce(m)}
}
export const canSkip=m=>['walk','present','touch','rest'].includes(m.phase)

// ------------------------------------------------------------------ fighters
function choose(m,f,kind){
  const list=CHAIN[kind],gap=distance(m)-.12
  if(m.elapsed-f.lastAt>1.3||!list.includes(f.last))f.chain=0
  for(let i=0;i<list.length;i++){
    const id=list[(f.chain+i)%list.length]
    if(MOVES[id].reach>=gap){f.chain+=i+1;return id}
  }
  f.chain=1
  return list[0]
}
function begin(m,f,id){
  if(CHAIN[id])id=choose(m,f,id)
  f.lastAt=m.elapsed
  const spec=MOVES[id],foe=other(m,f)
  if(f.stamina<spec.cost*.6)return false
  f.repeat=f.last===id?f.repeat+1:0
  f.last=id
  f.recent.push(id)
  if(f.recent.length>7)f.recent.shift()
  f.stamina=Math.max(0,f.stamina-spec.cost)
  const tired=1+.3*clamp((35-f.stamina)/35,0,1)
  f.move={id,t:0,start:spec.start*f.tell*tired,end:spec.end*(.75+.25*f.tell)*tired,done:false,seq:++f.seq,result:''}
  f.next=null
  f.stats.thrown++
  f.round.thrown++
  emit(m,'swing',{who:f.i,id})
  if(f.i===0&&foe.i===1)m.ai.seen=0
  return true
}
function strike(m,f){
  const spec=MOVES[f.move.id],foe=other(m,f)
  f.move.done=true
  const gap=distance(m)
  if(gap>spec.reach){f.move.result='miss';emit(m,'miss',{who:f.i,id:f.move.id});return}
  const slip=foe.dodge&&foe.dodge.t>.03&&foe.dodge.t<.34&&(spec.at!=='leg'||foe.dodge.back)
  if(slip){
    f.move.result='evaded'
    foe.counter=1
    foe.stats.evaded++
    foe.stamina=Math.min(100,foe.stamina+5)
    emit(m,'evade',{who:foe.i,id:f.move.id})
    return
  }
  const vigour=.55+.45*f.stamina/100
  const opened=foe.move&&!foe.move.done
  let damage=spec.damage*f.power*vigour*(.9+.2*m.random())*(1-.16*Math.min(f.repeat,4))
  if(f.counter>0)damage*=1.55
  if(opened)damage*=1.2
  const guarded=foe.guarding&&foe.stun<=0
  const nx=f.fx,nz=f.fz
  if(guarded){
    const leak=spec.at==='leg'?.5:spec.kick?.3:.18
    // A child who raises the guard just in time gets a free, stronger reply.
    const perfect=foe.i===0&&foe.guardT<Math.min(.34,f.move.t)
    if(perfect){foe.counter=1;foe.stats.perfect++}
    foe.stamina-=(damage*1.5+1)*(perfect?.3:1)
    foe.hp=Math.max(1,foe.hp-damage*leak*(perfect?.3:1))
    foe.kx+=nx*spec.push*.9;foe.kz+=nz*spec.push*.9
    foe.stats.blocked++
    f.move.result='blocked'
    f.round.damage+=damage*leak
    emit(m,'block',{who:foe.i,id:f.move.id,damage,perfect})
    if(foe.stamina<=0){
      foe.stamina=22;foe.stun=.75;foe.guarding=false
      emit(m,'break',{who:foe.i})
    }
    return
  }
  if(foe.safe>0)damage*=.62
  foe.hp-=damage
  foe.rest=0
  if(spec.at==='leg')foe.legs=Math.min(1,foe.legs+.15*f.power)
  const heavy=damage>=4.1||f.counter>0
  if(foe.safe<=0){
    foe.stun=clamp(.13+damage*.045,.16,.46)*(1-.17*Math.min(f.repeat,5))
    foe.safe=foe.stun+.42
    // Only a clean head shot interrupts what the other fighter was doing.
    if(spec.at==='head'&&f.repeat<2||heavy)foe.move=null
    foe.next=null
  }
  foe.guarding=false
  foe.dodge=null
  const push=spec.push*(heavy?1.35:1)
  foe.kx+=nx*push;foe.kz+=nz*push
  f.stats.landed++
  if(spec.kick)f.stats.kicks++
  if(heavy)f.stats.power++
  f.round.damage+=damage
  f.round.hits++
  f.move.result='hit'
  const counter=f.counter>0
  f.counter=0
  m.freeze=Math.round((heavy?.075:.03)*HZ)
  const flash=damage>7&&foe.hp<foe.maxHp*.4&&m.random()<.3
  emit(m,'hit',{who:foe.i,by:f.i,id:f.move.id,damage,heavy,counter,at:spec.at,side:spec.side})
  if(foe.hp<=0||flash)knock(m,foe,f)
}
function knock(m,f,by){
  f.hp=0
  f.downs++;f.falls++
  const id=by.move.id
  still(f)
  Object.assign(by,{lap:0,lapT:0,kx:0,kz:0,next:null,block:0,guarding:false,dodge:null})
  f.down={t:0,rise:0,back:MOVES[id].at!=='leg'}
  m.count=0
  m.effort=0
  m.beat=1.35*HZ
  // The computer decides here whether the champion's heart is big enough.
  const heart=f.i?LEVELS[m.level].heart:0
  const rise=2.6+f.falls*1.9+m.random()*3.4-heart*.75+(f.falls>4?3:0)
  f.down.up=f.i?Math.max(4,Math.ceil(rise)):99
  // Slide far enough from the ropes to lie flat and leave space for the referee.
  f.x=clamp(f.x,-1.6,1.6);f.z=clamp(f.z,-1.6,1.6)
  // The referee counts on the side where he already stands, unless the ropes are too close.
  const spot=s=>Math.max(Math.abs(f.x-f.fz*.88*s-f.fx*.35),Math.abs(f.z+f.fx*.88*s-f.fz*.35))
  const side=(m.ref.x-f.x)*-f.fz+(m.ref.z-f.z)*f.fx<0?-1:1
  m.ref.side=spot(side)>2.35&&spot(-side)<spot(side)?-side:side
  if(f.downs>=3){
    finish(m,by.i,'ТКО',f.i)
    return
  }
  setPhase(m,'down',99,{who:f.i,id})
}
// While the referee counts, the winner strolls behind him with raised arms.
function stroll(m,f,o){
  if(o.move){ // First the punch that did it is carried through.
    o.move.t+=DT
    if(o.move.t>=o.move.start+o.move.end*.8)o.move=null
    o.vx=o.vz=0
    return
  }
  const s=m.ref.side,bx=f.x-f.fx*.7,bz=f.z-f.fz*.7
  const spot=o.lap%2?[1.9,.35]:[1.45,1.75]
  const tx=clamp(f.x+f.fx*spot[0]-f.fz*s*spot[1],-2.4,2.4),tz=clamp(f.z+f.fz*spot[0]+f.fx*s*spot[1],-2.4,2.4)
  let x=tx-o.x,z=tz-o.z
  const d=Math.hypot(x,z)||1
  o.lapT+=DT
  if(d<.2||o.lapT>2.6){o.lap++;o.lapT=0}
  x/=d;z/=d
  // Around the fallen boxer and the referee, never over them.
  for(const [px,pz,r] of [[bx,bz,1.3],[m.ref.x,m.ref.z,.8]]){
    const ax=o.x-px,az=o.z-pz,q=Math.hypot(ax,az)||1
    if(q<r){x+=ax/q*(r-q)*4;z+=az/q*(r-q)*4}
  }
  const n=Math.max(1,Math.hypot(x,z))
  o.vx+=(x/n*1.15-o.vx)*.05;o.vz+=(z/n*1.15-o.vz)*.05
  o.x=clamp(o.x+o.vx*DT,-RING,RING);o.z=clamp(o.z+o.vz*DT,-RING,RING)
  const speed=Math.hypot(o.vx,o.vz)
  if(speed>.25){o.fx+=(o.vx/speed-o.fx)*.05;o.fz+=(o.vz/speed-o.fz)*.05}
}
function finish(m,winner,method,loser){
  m.winner=winner
  m.method=method
  m.last=loser
  setPhase(m,'stop',method==='Нокаут'||method==='ТКО'?5:2.4,{winner,method})
}
function fighter(m,f,want){
  const foe=other(m,f)
  f.stun=Math.max(0,f.stun-DT)
  f.safe=Math.max(0,f.safe-DT)
  f.counter=Math.max(0,f.counter-DT)
  f.dodgeWait=Math.max(0,f.dodgeWait-DT)
  f.legs=Math.max(0,f.legs-DT*.035)
  f.rest+=DT
  if(f.next){f.nextT-=DT;if(f.nextT<=0)f.next=null}
  if(want.attack){f.next=want.attack;f.nextT=.28}
  const busy=f.stun>0
  if(f.move){
    const v=f.move
    v.t+=DT
    if(!v.done&&v.t>=v.start)strike(m,f)
    if(m.phase!=='fight')return
    if(f.move===v){
      // A new technique may start half-way through recovery, so combinations flow.
      if(v.done&&f.next&&v.t>=v.start+v.end*.5&&f.next!==v.id)f.move=null
      else if(v.t>=v.start+v.end)f.move=null
    }
  }
  if(f.dodge){
    f.dodge.t+=DT
    if(f.dodge.t>=.42)f.dodge=null
  }
  if(!busy&&!f.move&&!f.dodge&&f.next)begin(m,f,f.next)
  if(want.dodge&&!busy&&!f.dodge&&f.dodgeWait<=0&&f.stamina>=6&&(!f.move||f.move.done)){
    f.move=null;f.next=null
    f.dodge={t:0,side:want.dodge==='back'?0:want.dodge==='left'?-1:1,back:want.dodge==='back'}
    f.dodgeWait=.62
    f.stamina-=6
    emit(m,'dodge',{who:f.i})
  }
  f.guarding=!!want.block&&!busy&&!f.move&&!f.dodge
  f.guardT=want.block?f.guardT+DT:0 // Counts from the press, so holding the button is never perfect.
  f.block+=((f.guarding?1:0)-f.block)*.12
  // Movement is relative to the opponent, as both boxers always face each other.
  let ahead=busy?0:want.y||0,side=busy?0:want.x||0
  const r=Math.hypot(ahead,side)
  if(r>1){ahead/=r;side/=r}
  let pace=f.speed*(1-.38*f.legs)*(f.stamina<20?.82:1)*(f.guarding?.55:1)*(f.move?.32:1)
  if(ahead<0)pace*=.86
  let vx=(f.fx*ahead-f.fz*side)*pace,vz=(f.fz*ahead+f.fx*side)*pace
  if(f.dodge){
    const kick=Math.sin(Math.min(1,f.dodge.t/.36)*Math.PI)
    const d=f.dodge
    vx+=(-f.fz*d.side*1.5-(d.back?f.fx*2.9:0))*kick
    vz+=(f.fx*d.side*1.5-(d.back?f.fz*2.9:0))*kick
  }
  // A committed punch carries the body forward until it lands.
  if(f.move&&!f.move.done&&distance(m)>.98){vx+=f.fx*.85;vz+=f.fz*.85}
  f.vx+=(vx-f.vx)*.16;f.vz+=(vz-f.vz)*.16
  f.x+=(f.vx+f.kx)*DT;f.z+=(f.vz+f.kz)*DT
  f.kx*=.945;f.kz*=.945
  if(!f.move)f.stamina=Math.min(100,f.stamina+DT*(f.guarding?3.6:f.rest<1?7:10.5))
  // Staying out of trouble slowly brings a hurt fighter round.
  if(f.rest>3&&f.hp<f.maxHp*.6)f.hp+=DT*.7
}
function separate(m){
  const [a,b]=m.fighters
  let x=b.x-a.x,z=b.z-a.z,r=Math.hypot(x,z)
  if(r<.001){x=1;z=0;r=1}
  if(r<.8){
    const push=(.8-r)/2
    a.x-=x/r*push;a.z-=z/r*push;b.x+=x/r*push;b.z+=z/r*push
  }
  for(const f of m.fighters){f.x=clamp(f.x,-RING,RING);f.z=clamp(f.z,-RING,RING)}
  face(m)
}

// ------------------------------------------------------------------ opponent
function think(m){
  const f=m.fighters[1],foe=m.fighters[0],L=LEVELS[m.level],a=m.ai,type=f.data.type
  const want={x:0,y:0,attack:null,block:false,dodge:null}
  const gap=distance(m),rnd=m.random
  const tired=clamp((40-f.stamina)/40,0,1),hurt=f.hp<f.maxHp*.28
  // Read the punch only once, after a human-like delay.
  if(foe.move&&!foe.move.done&&a.seen!==foe.move.seq){
    a.seen=foe.move.seq
    const spec=MOVES[foe.move.id]
    // One punch over and over, or the same two in turn, are easy to read.
    const same=foe.recent.filter(id=>id===foe.move.id).length
    const pair=foe.recent.length>5&&new Set(foe.recent.slice(-6)).size<3?2.4:0
    // Fists only, or legs only, are just as easy to read.
    const legs=foe.recent.filter(id=>MOVES[id].kick).length
    const mono=foe.recent.length>6&&(legs===0||legs===7)?1.6:0
    const habit=Math.max(Math.min(foe.repeat,5),pair,same-3,mono)*[.1,.4,.85,1][m.level]
    const chance=clamp(L.defend+.15*habit-.35*tired+(type==='counter'?.09:0)+(hurt?.1:0),0,.94)
    if(gap<spec.reach+.12&&rnd()<chance){
      a.act=rnd()<L.dodge+(type==='counter'?.16:0)&&spec.at!=='leg'?(rnd()<.35?'back':rnd()<.5?'left':'right'):'block'
      a.actAt=L.react*(.75+.4*rnd())*(1-.18*habit)
      // A predictable rhythm invites a counter-attack.
      if(habit>2&&rnd()<.3+.12*m.level){a.gap=Math.min(a.gap,.12);if(spec.at!=='leg')a.act=rnd()<.5?'left':'right'}
    }
  }
  if(a.act){
    a.actAt-=DT
    if(a.actAt<=0){
      if(a.act==='block')a.hold=.3+.3*rnd()
      else want.dodge=a.act
      a.act=null
    }
  }
  a.hold=Math.max(0,a.hold-DT)
  // Punish a missed or blocked technique while the hero is still recovering.
  if(foe.move?.done&&foe.move.result!=='hit'&&a.punished!==foe.move.seq){
    a.punished=foe.move.seq
    if(rnd()<.18+.17*m.level&&f.stamina>25)a.gap=0
  }
  if(f.stun<=0)a.gap-=DT
  // A guard that never opens is broken with kicks to the leg and heavy hands.
  a.wall=clamp(a.wall+DT*(foe.guarding?1:-1.6),0,2)
  if(!a.plan.length&&a.gap<=0&&f.stamina>14){
    const list=a.wall>.9&&m.level&&rnd()<.35+.2*m.level?SIEGE.filter(c=>c.length<=L.combo):COMBOS[type].filter(c=>c.length<=L.combo)
    a.plan=[...list[Math.floor(rnd()*list.length)]]
    a.gap=L.gap*(.65+.7*rnd())*(1+1.3*tired)*(hurt?1.25:1)
    a.patience=1.5
  }
  if(a.plan.length){
    const spec=MOVES[a.plan[0]]
    a.patience-=DT
    if(gap<spec.reach-.08){
      if(!f.next&&(!f.move||f.move.done)&&f.stun<=0&&a.hold<=0){
        want.attack=a.plan.shift()
        a.patience=1.2
      }
    }else want.y=1
    if(a.patience<=0)a.plan=[]
  }else{
    const goal=a.range+(tired>.5||hurt?.42:0)
    want.y=clamp((gap-goal)*3.4,-1,1)
    if(tired>.6||hurt&&rnd()<.4)want.block=gap<1.5
  }
  a.turnT-=DT
  if(a.turnT<=0){a.turn=rnd()<.5?-1:1;a.turnT=.9+1.6*rnd()}
  want.x=a.turn*.42
  // Walk out of a corner instead of backing into it again.
  const edge=Math.max(Math.abs(f.x),Math.abs(f.z))
  if(edge>2.2){
    const cross=-f.fz*-f.x+f.fx*-f.z
    want.x=Math.sign(cross||1)*.95
    if(want.y<0)want.y=.2
  }
  if(a.hold>0)want.block=true
  return want
}

// ------------------------------------------------------------------- referee
function referee(m){
  const r=m.ref,[a,b]=m.fighters
  let tx,tz,look
  if(m.phase==='down'||m.phase==='stop'&&m.method!=='Решение судей'){
    const f=m.phase==='down'?m.fighters.find(f=>f.down):m.fighters[m.last]
    const o=other(m,f)
    // Beside the shoulder of the fallen fighter, away from the winner.
    tx=f.x-f.fz*.88*r.side-f.fx*.35;tz=f.z+f.fx*.88*r.side-f.fz*.35
    look=f
    stroll(m,f,o)
  }else{
    const cx=(a.x+b.x)/2,cz=(a.z+b.z)/2
    let best=-9
    for(const s of [1,-1]){
      // Circle on the open side of the exchange, away from the camera, and never cross between them.
      const x=clamp(cx-a.fz*2.05*s,-2.62,2.62),z=clamp(cz+a.fx*2.05*s,-2.62,2.62)
      const room=Math.hypot(x-cx,z-cz)+(s===r.side?.5:0)+(s<0?1.1:0)
      if(room>best){best=room;tx=x;tz=z;r.pick=s}
    }
    r.side=r.pick
    look={x:cx,z:cz}
  }
  let x=tx-r.x,z=tz-r.z
  const d=Math.hypot(x,z)
  const speed=Math.min(2.3,d*2.6)
  if(d>.02){x/=d;z/=d}
  for(const f of m.fighters){
    const px=r.x-f.x,pz=r.z-f.z,q=Math.hypot(px,pz)||1,near=f.down?.86:m.phase==='fight'||m.phase==='bell'?1.05:.6
    if(q<near){x+=px/q*(near-q)*3;z+=pz/q*(near-q)*3}
  }
  r.vx=x*speed;r.vz=z*speed
  r.x=clamp(r.x+r.vx*DT,-2.7,2.7);r.z=clamp(r.z+r.vz*DT,-2.7,2.7)
  const lx=look.x-r.x,lz=look.z-r.z,q=Math.hypot(lx,lz)||1
  r.fx+=(lx/q-r.fx)*.06;r.fz+=(lz/q-r.fz)*.06
}

// -------------------------------------------------------------------- judges
function judge(m){
  const [a,b]=m.fighters.map(f=>f.round)
  const downs=m.fighters.map(f=>f.downs)
  const views=[r=>r.damage,r=>r.hits*2.4+r.damage*.35,r=>r.damage*.7+r.hits+r.thrown*.16]
  const card=views.map(view=>{
    const p=view(a),q=view(b)
    const s=[10,10]
    if(Math.abs(p-q)>.06*(p+q)+.6)s[p>q?1:0]=9
    s[0]-=downs[0];s[1]-=downs[1]
    const lift=10-Math.max(...s)
    return s.map(v=>Math.max(6,v+lift))
  })
  m.cards.push(card)
  card.forEach((s,j)=>m.fighters.forEach((f,i)=>{f.score[j]+=s[i]}))
}
function decision(m){
  const [a,b]=m.fighters
  const votes=[0,0,0]
  a.score.forEach((v,j)=>votes[v>b.score[j]?0:v<b.score[j]?1:2]++)
  m.votes=votes
  const winner=votes[0]>=2?0:votes[1]>=2?1:null
  m.verdict=winner===null?'Ничья':votes[winner]===3?'Единогласное решение':votes[2]?'Решение большинства':'Раздельное решение'
  finish(m,winner,'Решение судей')
}
function closeRound(m){
  judge(m)
  emit(m,'gong')
  if(m.round===ROUNDS){decision(m);return}
  for(const f of m.fighters){
    f.hp=Math.min(f.maxHp*(1-.045*f.falls),f.hp+f.maxHp*.24)
    f.stamina=Math.min(100,f.stamina+65)
    f.legs*=.45
  }
  corners(m)
  Object.assign(m.ref,{x:0,z:0})
  setPhase(m,'rest',REST/HZ)
}

// ---------------------------------------------------------------------- step
const idle={x:0,y:0}
export function step(m,controls=idle){
  m.elapsed+=DT
  if(m.freeze>0){m.freeze--;return}
  const [hero,rival]=m.fighters
  switch(m.phase){
    case 'walk':
      if(--m.wait<=0)setPhase(m,'present',4.6,{who:m.who})
      break
    case 'present':
      if(--m.wait<=0){
        if(m.who===1){m.who=0;setPhase(m,'walk',4.4,{who:0})}
        else skip(m)
      }
      break
    case 'touch':
      if(--m.wait<=0)announce(m)
      break
    case 'bell':
      referee(m)
      if(--m.wait<=0)setPhase(m,'fight',99)
      break
    case 'rest':
      if(--m.wait<=0){m.round++;announce(m)}
      break
    case 'fight':{
      const want=think(m)
      fighter(m,hero,controls)
      if(m.phase!=='fight')break
      fighter(m,rival,want)
      if(m.phase!=='fight')break
      separate(m)
      referee(m)
      if(++m.ticks>=ROUND)closeRound(m)
      break
    }
    case 'down':{
      const f=m.fighters.find(f=>f.down)
      f.down.t+=DT
      referee(m)
      // The count starts within three seconds even if the way to the boxer is blocked.
      const near=Math.hypot(m.ref.x-f.x,m.ref.z-f.z)<1.35||m.count>0||f.down.t>1.8
      if(near&&--m.beat<=0){
        m.count++
        m.beat=1.08*HZ
        if(m.count>10){finish(m,1-f.i,'Нокаут',f.i);break}
        emit(m,'count',{n:m.count})
      }
      if(f.i===0){
        if(controls.effort)m.effort+=controls.effort*100/(7+4*f.falls)
        m.effort=clamp(m.effort-DT*9,0,100)
      }
      if(m.count>=1&&(f.i?m.count>=f.down.up&&m.count<=10:m.effort>=100)){
        f.down=null
        const o=other(m,f)
        Object.assign(o,{vx:0,vz:0,move:null})
        face(m)
        f.hp=Math.max(26,56-9*f.falls)*(f.i?f.maxHp/100:1)
        f.stamina=62
        setPhase(m,'up',1.7,{who:f.i})
      }
      break
    }
    case 'up':
      if(--m.wait<=0){
        const [a,b]=m.fighters
        still(a);still(b)
        // Restart from the centre, a safe distance apart.
        const x=(b.x-a.x),z=(b.z-a.z),r=Math.hypot(x,z)||1
        a.x=-x/r*.85;a.z=-z/r*.85;b.x=x/r*.85;b.z=z/r*.85
        a.safe=b.safe=.8
        Object.assign(m.ref,{x:z/r*1.95,z:-x/r*1.95,side:-1})
        m.ai.plan=[];m.ai.gap=.8
        face(m)
        setPhase(m,'fight',99,{again:true})
      }
      break
    case 'stop':
      if(m.last!==undefined&&m.fighters[m.last].down){m.fighters[m.last].down.t+=DT;referee(m)}
      if(--m.wait<=0){
        corners(m,.55)
        setPhase(m,'result',9999,{winner:m.winner})
      }
  }
}
export function clock(m){
  const left=Math.max(0,Math.ceil((ROUND-m.ticks)/HZ))
  return Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
}
