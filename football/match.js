// Metres, seconds, +X to the right and +Z towards the near touchline.
export const HZ=120, DT=1/HZ, HALF=300*HZ, BREAK=30*HZ, LIMIT=5
export const X=20, Z=11.5, GOAL=3.25, BAR=2.45, R=.245
export const FAMILY=[
  {name:'Абдулла',year:2016,head:4,number:9},
  {name:'Арслан',year:2018,head:5,number:7},
  {name:'Осман',year:2017,head:3,number:10},
  {name:'Аклима',year:2020,head:1,number:11},
  {name:'Мухаммад',year:2021,head:0,number:8},
  {name:'Аниса',year:2023,head:2,number:5},
  {name:'Фатима',year:2011,head:7,number:17}
]
export const LEVELS=[
  {name:'Лёгкий',speed:4.2,think:.61,spread:2.15,tackle:.63,save:.83},
  {name:'Нормальный',speed:4.95,think:.38,spread:1.45,tackle:.46,save:1.1},
  {name:'Тяжёлый',speed:5.5,think:.24,spread:.95,tackle:.34,save:1.31},
  {name:'Очень тяжёлый',speed:5.95,think:.14,spread:.55,tackle:.24,save:1.48}
]
const rivals=['Лев','Рома','Ян','Марк','Даня','Тимур','Костя','Адам','Макс','Карим','Али','Лука','Саша','Эмиль','Никита','Илья']
const formations=[[0,0],[-4,-7],[-4,7],[-11,-4],[-11,4],[-18.5,0]]
const clamp=(v,n)=>Math.min(n,Math.max(-n,v))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const direction=(m,team=0)=>(team===0?1:-1)*(m.half===1?1:-1)
export function clockText(m){
  const s=(m.half-1)*2700+Math.floor(m.ticks*9/HZ)
  return [Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export function createMatch(choice=0,level=1,random=Math.random){
  const squad=[FAMILY[choice],...FAMILY.filter((_,i)=>i!==choice)]
  // Keep the selected player on the pitch. Rotate the substitute between matches.
  squad.splice(1+Math.floor(random()*(squad.length-1)),1)
  const pool=[...rivals]
  const players=Array.from({length:12},(_,i)=>{
    const team=Number(i>=6), role=i%6
    const data=team?{name:pool.splice(Math.floor(random()*pool.length),1)[0],number:role+1,
      look:Math.floor(random()*6),hair:Math.floor(random()*4)}:squad[i]
    return {...data,i,team,role,keeper:role===5,skill:LEVELS[team?level:1],stride:0}
  })
  const m={players,level,choice,random,half:1,ticks:0,wait:0,phase:'play',score:[0,0],ball:{},
    event:0,elapsed:0,passes:0,shots:0,call:0,cooldown:0,lastGoal:null}
  kickOff(m,0)
  return m
}
function place(p,x,z,dir){
  Object.assign(p,{x,z,vx:0,vz:0,fx:dir,fz:0,tx:x,tz:z,think:0,duel:0,kick:0,dive:0,stun:0})
}
function control(m,p){
  Object.assign(m.ball,{owner:p,last:p,target:null,vx:0,vz:0,vy:0,y:R,shot:false,lock:0})
  m.held=0
  m.opening=false
  if(!p.team)m.call=0
}
function kickOff(m,team){
  for(const p of m.players){
    const [x,z]=formations[p.role], d=direction(m,p.team)
    place(p,(p.role?x:p.team===team?-.62:-3.6)*d,z,d)
  }
  m.phase='play'
  m.call=0
  m.cooldown=0
  m.wait=0
  control(m,m.players[team*6])
  m.opening=true
  Object.assign(m.ball,{x:0,z:0})
}
function emit(m,event){
  m.event++
  m.action=event
}
function finish(m){
  m.phase='end'
  m.winner=m.score[0]===m.score[1]?null:Number(m.score[1]>m.score[0])
  emit(m,'end')
}
function score(m,team){
  m.score[team]++
  m.lastGoal={team,player:m.ball.last.name,own:m.ball.last.team!==team}
  m.ball.owner=null
  m.ball.target=null
  m.ball.x=direction(m,team)*(X+.69)
  m.ball.y=R
  if(m.score[team]===LIMIT)return finish(m)
  m.phase='goal'
  m.wait=HZ*2
  emit(m,'goal')
}
function stoppage(m,side){
  const b=m.ball
  const team=1-b.last.team
  const d=direction(m,team)
  const corner=!side&&d*b.x>0
  const x=side?clamp(b.x,X-1):corner?d*(X-.5):-d*(X-2)
  const z=side?Math.sign(b.z)*(Z-.4):corner?(b.z<0?-1:1)*(Z-.45):0
  m.restart=side?'Аут':corner?'Угловой':'От ворот'
  const spot={x,z}
  let taker=m.players[team*6+5]
  if(side||corner){
    taker=m.players.filter(p=>p.team===team&&!p.keeper).sort((a,b)=>dist(a,spot)-dist(b,spot))[0]
  }
  place(taker,x,z,d)
  // Move the defence back a few steps before the ball is put back into play.
  for(const p of m.players)if(p!==taker&&dist(p,spot)<3){
    p.x=clamp(p.x-Math.sign(x||1)*2.5,X-.45)
    p.z=clamp(p.z-Math.sign(z||1)*2,Z-.45)
  }
  control(m,taker)
  Object.assign(b,spot)
  m.phase='restart'
  m.wait=HZ
  emit(m,'restart')
}

// An open passing lane is worth more than a nearby, tightly marked teammate.
export function passTarget(m,from,dx=0,dz=0){
  let best=null,high=-Infinity
  for(const p of m.players){
    if(p.team!==from.team||p===from)continue
    const x=p.x-from.x,z=p.z-from.z,r=Math.hypot(x,z)||.01
    let space=5
    for(const q of m.players)if(q.team!==from.team){
      const t=Math.min(1,Math.max(.18,((q.x-from.x)*x+(q.z-from.z)*z)/(r*r)))
      space=Math.min(space,Math.hypot(q.x-from.x-x*t,q.z-from.z-z*t))
    }
    const aimed=dx||dz
    const rank=(aimed?11*(dx*x+dz*z)/r:0)+.22*x*direction(m,p.team)-.16*r+
      Math.min(3,space)*(aimed?.43:1.55)-(p.keeper?4:0)-(r<2?5:0)+
      (p.i===0?(m.call?50:1.85):0)
    if(rank>high){high=rank;best=p}
  }
  return best
}
function launch(m,p,x,z,speed,vy,target){
  const b=m.ball
  const length=Math.hypot(x-p.x,z-p.z)||1
  p.fx=(x-p.x)/length
  p.fz=(z-p.z)/length
  p.kick=.32
  Object.assign(b,{x:p.x+p.fx*.55,z:p.z+p.fz*.55,y:R,vx:p.fx*speed,vz:p.fz*speed,vy,
    owner:null,last:p,target,shot:!target,lock:.22})
  if(target)m.passes++
  else m.shots++
  m.call=0
  m.opening=false
  emit(m,target?'pass':'shot')
}
function pass(m,p,target){
  const length=dist(target,p)
  const speed=Math.min(22,11+length*.45)
  const lead=Math.min(.44,length/speed*.64)
  launch(m,p,clamp(target.x+target.vx*lead,X-.5),clamp(target.z+target.vz*lead,Z-.5),
    speed,p.keeper?Math.max(3.2,.25*length):Math.min(3.6,.18*length),target)
}
function shoot(m,p,aim=0){
  const dir=direction(m,p.team)
  const keeper=m.players[p.team?5:11]
  const distance=X-dir*p.x
  const error=(m.random()-.5)*2*(p.i===0?1.06:p.skill.spread)*Math.max(.3,distance/10)
  const side=Math.abs(aim)>.2?Math.sign(aim):keeper.z>0?-1:1
  const target=side*(p.i===0?2.32:1.93)+error
  const speed=p.i===0?25:20+m.random()*3
  const t=Math.hypot(distance,target-p.z)/speed
  launch(m,p,dir*(X+.2),target,speed,Math.min(6,4.9*t+.75),null)
}
function action(m,input){
  const p=m.players[0]
  if(m.ball.owner===p){
    if(input.shot)shoot(m,p,input.z)
    else if(input.pass)pass(m,p,passTarget(m,p,input.x,input.z))
  }else if(input.pass&&!m.ball.owner?.team){
    m.call=1.8
  }else if(input.shot&&m.cooldown<=0&&!p.stun){
    const b=m.ball
    const r=dist(b,p)||1
    p.vx=8*(b.x-p.x)/r
    p.vz=8*(b.z-p.z)/r
    p.kick=.31
    m.cooldown=1.1
    if(r<1.85&&b.owner?.team===1){
      b.owner.stun=.42
      control(m,p)
      emit(m,'tackle')
    }
  }
}

function plan(m,p,chaser){
  const b=m.ball,d=direction(m,p.team),skill=p.skill
  const possession=b.owner?.team===p.team
  const opponents=m.players.slice(p.team?0:6,p.team?6:12)
  p.think=skill.think*(.7+.45*m.random())
  if(b.owner===p){
    const gap=X-d*p.x
    const pressure=Math.min(...opponents.map(q=>dist(q,p)))
    if(m.opening){
      // Restart via either wing before the forward can be tackled at the centre spot.
      pass(m,p,m.players[p.team*6+(m.random()<.5?1:2)])
      return
    }
    if(m.held>skill.think*.8){
      if(!p.team&&m.call){pass(m,p,m.players[0]);return}
      if(!p.keeper&&gap<11&&Math.abs(p.z)<7&&(gap<6.2||m.held>1||pressure<2)){
        shoot(m,p)
        return
      }
      const target=passTarget(m,p)
      if(p.keeper||pressure<2.05||m.held>3.5||
        (m.held>.73&&d*(target.x-p.x)>2.7&&m.random()<.55)){
        pass(m,p,target)
        return
      }
    }
    p.tx=d*(X-1.1)
    p.tz=clamp(p.z*.18,2)
  }else if(p.keeper){
    const shot=b.shot&&!b.owner&&b.vx*d<0
    p.tx=-d*(X-(shot?1.03:Math.max(.86,3-(X+d*b.x)*.12)))
    const predicted=shot?b.z+b.vz*(p.tx-b.x)/b.vx:b.z*.57
    p.tz=clamp(predicted,GOAL-.44)
    if(shot&&Math.abs(p.tx-b.x)<6)p.dive=.36
  }else if(p===chaser||b.target===p){
    const lead=b.owner?.2:Math.min(.55,dist(p,b)/14)
    p.tx=b.x+b.vx*lead
    p.tz=b.z+b.vz*lead
  }else{
    const [x,z]=formations[p.role]
    // Width in possession, narrow lines behind the ball when defending.
    const shift=possession?9:1
    p.tx=d*clamp(x+shift+.54*b.x*d,X-2.4)
    p.tz=z*(possession?1.14:.79)+b.z*.21+Math.sin(m.elapsed*.9+p.i)*.82
    if(!possession&&p.role>=3){
      if(b.owner&&p.role===(b.z<0?3:4)){
        // One defender covers the direct run while the other screens the far wing.
        p.tx=clamp(b.x-d*3.4,X-2)
        p.tz=b.z*.76+b.vz*.29
      }else{
        const mark=opponents[p.role-2]
        p.tx=(p.tx+mark.x-d*2)/2
        p.tz=(p.tz+mark.z)/2
      }
    }
  }
}
function movePlayers(m,input){
  const b=m.ball
  for(let team=0;team<2;team++){
    const base=team*6
    let chaser=null,near=Infinity
    if(b.owner?.team!==team){
      for(let i=base;i<base+5;i++){
        const p=m.players[i]
        if(!i)continue
        const range=dist(p,b)
        if(range<near){near=range;chaser=p}
      }
    }
    for(let i=base;i<base+6;i++){
      const p=m.players[i]
      p.kick=Math.max(0,p.kick-DT)
      p.stun=Math.max(0,p.stun-DT)
      p.dive=Math.max(0,p.dive-DT)
      p.think-=DT
      if(i&&p.think<=0)plan(m,p,chaser)
      let x=i?p.tx-p.x:input.x||0,z=i?p.tz-p.z:input.z||0
      const length=Math.hypot(x,z)
      const speed=(i?p.skill.speed:6.3)*(b.owner===p?.87:1)*(p.stun?0:1)
      const drive=speed/Math.max(1,length)
      if(!p.kick||i||m.cooldown<.97){
        p.vx+=clamp(x*drive-p.vx,DT*29)
        p.vz+=clamp(z*drive-p.vz,DT*29)
      }
      if(length>.1&&p.kick<.16){p.fx=x/length;p.fz=z/length}
      else if(length<.1&&i&&b.owner!==p){
        const r=dist(b,p)||1
        p.fx=(b.x-p.x)/r
        p.fz=(b.z-p.z)/r
      }
      p.x+=p.vx*DT
      p.z+=p.vz*DT
      p.stride+=Math.hypot(p.vx,p.vz)*DT*2.6
    }
  }
  for(let i=0;i<12;i++){
    const p=m.players[i]
    for(let j=i+1;j<12;j++){
      const q=m.players[j],dx=q.x-p.x,dz=q.z-p.z
      const r=Math.hypot(dx,dz)
      if(r<.96){
        const push=(.96-r)*.5/(r||1)
        const x=(dx||(!r?1:0))*push,z=dz*push
        p.x-=x;p.z-=z;q.x+=x;q.z+=z
      }
    }
    p.x=clamp(p.x,X-.42)
    p.z=clamp(p.z,Z-.42)
  }
}
function moveBall(m){
  const b=m.ball,p=b.owner
  if(p){
    m.held+=DT
    const reach=.57+.09*Math.sin(p.stride*2)
    b.x=p.x+p.fx*reach
    b.z=p.z+p.fz*reach
    b.y=R+.044*Math.abs(Math.sin(p.stride))
    b.vx=p.vx;b.vz=p.vz
    for(const q of m.players){
      const close=q.team!==p.team&&!q.stun&&m.held>.36&&dist(q,b)<1.17
      q.duel=close?q.duel+DT:0
      if(q.duel>(q.i?q.skill.tackle:.22)){
        q.duel=0;p.stun=.38;q.kick=.24
        control(m,q)
        emit(m,'tackle')
        return
      }
    }
  }else{
    b.lock-=DT
    b.x+=b.vx*DT
    b.z+=b.vz*DT
    b.y+=b.vy*DT
    b.vy-=9.81*DT
    if(b.y<R){b.y=R;b.vy=b.vy<-.75?-b.vy*.49:0}
    const drag=Math.exp(-(b.y>R?.18:.87)*DT)
    b.vx*=drag;b.vz*=drag
    let closest=null,range=Infinity
    for(const q of m.players){
      if(q.stun||(b.lock>0&&(q===b.last||b.last.keeper&&q.team!==b.last.team)))continue
      const keeper=q.keeper&&X+q.x*direction(m,q.team)<5
      const reach=keeper?q.skill.save:q===b.target?1.24:b.shot?.64:.84
      const r=dist(q,b)
      if(r<reach&&r<range&&b.y<(keeper?1.92:1.16)){closest=q;range=r}
    }
    if(closest){
      if(closest.keeper&&b.shot){
        closest.dive=.36
        b.last.stun=.8
        emit(m,'save')
      }
      control(m,closest)
      closest.think=closest.skill.think
      return
    }
  }
  if(Math.abs(b.z)>Z+R)return stoppage(m,true)
  const end=Math.abs(b.x)-X
  const upright=Math.abs(b.z)-GOAL
  if(!p&&end>-.35&&end<=R&&((Math.hypot(end,upright)<R+.07&&b.y<BAR)||
    (upright<0&&Math.hypot(end,b.y-BAR)<R+.07))){
    b.vx=-Math.sign(b.x)*Math.abs(b.vx)*.66
    b.x=Math.sign(b.x)*(X-.36)
    b.target=null
    emit(m,'post')
  }
  if(end>R){
    if(upright<-R&&b.y<BAR-R)return score(m,b.x*direction(m)>0?0:1)
    stoppage(m,false)
  }
}
export function step(m,input={}){
  if(m.phase==='end')return
  m.elapsed+=DT
  if(m.phase==='break'){
    if(--m.wait===0){m.half=2;m.ticks=0;kickOff(m,1);emit(m,'kickoff')}
    return
  }
  if(m.phase==='play'){
    m.call=Math.max(0,m.call-DT)
    m.cooldown=Math.max(0,m.cooldown-DT)
    action(m,input)
    movePlayers(m,input)
    moveBall(m)
  }else if(--m.wait===0){
    if(m.phase==='goal')kickOff(m,1-m.lastGoal.team)
    else m.phase='play'
    emit(m,'kickoff')
  }
  if(++m.ticks===HALF&&m.phase!=='end'){
    if(m.half===2)return finish(m)
    m.phase='break'
    m.wait=BREAK
    emit(m,'break')
  }
}
