import {FAMILY,LEVELS} from '../football/match.js'
import {clamp,grip,EDGE,WALL} from './tracks.js'

export const DT=1/120,LAPS=3
const paints=['#e30d2b','#145aff','#ff9911','#9952ff','#05b495','#ed4792','#10b6ee']
// Use the football roster. The runner's passenger is not a driver.
export const DRIVERS=FAMILY.map(({name,year,head,number},i)=>({name,year,head,number,color:paints[i]}))
export const MODES=LEVELS.map(({name},i)=>({
  name,pace:[.69,.82,.9,.97][i],assist:[.9,.64,.54,.38][i],brake:[.91,0,0,0][i]
}))
export function newRace(track,choice,level){
  const grid=DRIVERS.filter((_,i)=>i!==choice)
  grid.splice(3,0,DRIVERS[choice])
  const cars=grid.map((driver,i)=>({
    driver,slot:i,s:-4-i*7,offset:i%2?-2.9:2.9,speed:0,heading:0,steer:0,
    pace:MODES[level].pace*(1-i*.011),road:{},ahead:{},finish:0,spin:0,
    lap:1,lapStart:0,lastLap:0,bestLap:0,side:0
  }))
  return {cars,player:cars[3],order:cars.slice(),track,mode:MODES[level],level,
    countdown:3,time:0,contact:0,finished:false}
}

export function clock(time){
  const ms=Math.round(time*1000)
  return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
export function gear(speed){
  return Math.min(8,1+Math.floor(Math.max(0,speed-12)/10))
}
function accelerate(car,gas,brake,traction=1){
  const v=car.speed
  const engine=Math.min(14,785/Math.max(v,1))
  const force=(gas*engine-brake*(21+.003*v*v))*traction
  const drag=.00104*v*v+.66+(gas?0:1.8)+9.81*car.road.grade
  car.speed=clamp(v+(force-drag)*DT,0,90)
}
function drive(race,c,input){
  const {mode}=race, v=c.speed,off=Math.abs(c.offset)>EDGE+.55
  const turn=(input.right?1:0)-(input.left?1:0)
  c.steer+=(turn-c.steer)*Math.min(1,DT*(turn?5.8:9))
  const brake=input.brake||mode.brake&&v>c.ahead.limit*mode.brake
  accelerate(c,input.gas&&!brake?1:0,brake?1:0,off?.56:1)
  if(off)c.speed=Math.max(0,c.speed-(3+v*.38)*DT)
  // Integrate yaw relative to the tangent of the road. At speed the available
  // lateral force limits how tightly the car can turn, even with steering assist.
  const roadYaw=c.road.bend*v/Math.max(.62,1-c.offset*c.road.bend)
  const maxYaw=Math.min(v*.111,grip(v)*(off?.61:1)/Math.max(1,v))
  const correcting=mode.assist*(turn?0:clamp(c.offset*.048,-.22,.22))
  const yaw=mode.assist*roadYaw+c.steer*Math.min(1.18,maxYaw*1.45)-c.heading*3.1-correcting
  c.heading=clamp(c.heading+(clamp(yaw,-maxYaw,maxYaw)-roadYaw)*DT,-.68,.68)
  c.offset+=Math.sin(c.heading)*v*DT
  if(Math.abs(c.offset)>WALL-1.1){
    c.offset=Math.sign(c.offset)*(WALL-1.1)
    c.heading=-Math.sign(c.offset)*.13
    c.speed*=.59
    race.contact=.35
  }
}
function separation(a,b,length){
  const delta=b.s-a.s
  return delta-Math.round(delta/length)*length
}

function opponent(race,c){
  const {track,cars}=race
  const v=c.speed
  let target=c.ahead.limit*c.pace
  let line=clamp(c.ahead.bend*182,-3.5,3.5)
  // Look ahead for a slower car, then commit to the free side until clear.
  let gap=38,leader=null
  for(const other of cars){
    if(other===c||other.finish)continue
    const d=separation(c,other,track.length)
    if(d>0&&d<gap&&Math.abs(other.offset-c.offset)<2.9){leader=other;gap=d}
  }
  if(leader&&leader.speed<v+3){
    if(!c.side||Math.abs(leader.offset+c.side*3.4)>5.6)c.side=leader.offset>0?-1:1
    line=clamp(leader.offset+c.side*3.4,-5.6,5.6)
    // Leave enough crawl speed to steer around a stopped car on the grid.
    if(gap<10&&Math.abs(c.offset-leader.offset)<2.25)target=Math.min(target,Math.max(5,leader.speed*.93))
  }else c.side=0
  const diff=target-v
  accelerate(c,clamp(diff*.6,0,1)*(.48+.52*c.pace),clamp(-diff*.48,0,1))
  const lateral=clamp((line-c.offset)*1.8,-4.3,4.3)*Math.min(1,v/11)
  c.heading=Math.atan2(lateral,Math.max(1,v))
  c.offset+=lateral*DT
  c.steer=clamp(c.road.bend*15+c.heading,-1,1)
}

function contact(race,a,b){
  const d=separation(a,b,race.track.length),x=b.offset-a.offset
  if(Math.abs(d)>=5.05||Math.abs(x)>=1.99)return
  const front=d>0?b:a,back=d>0?a:b
  const crash=back.speed-front.speed
  if(Math.abs(d)>3.7&&Math.abs(x)<1.7){
    if(crash>0){
      front.speed+=crash*.28
      back.speed=front.speed*.94
    }
    back.s-=5.05-Math.abs(d)
  }else{
    const push=(x<0?-1:1)*(1.995-Math.abs(x))*.5
    a.offset=clamp(a.offset-push,-WALL+1,WALL-1)
    b.offset=clamp(b.offset+push,-WALL+1,WALL-1)
    a.heading=Math.min(.24,Math.max(-.24,a.heading-push*.32))
    b.heading=Math.min(.24,Math.max(-.24,b.heading+push*.32))
  }
  if((a===race.player||b===race.player)&&race.contact<=0)race.contact=.22
}

export function step(race,input={}){
  if(race.finished)return
  if(race.countdown>0){
    race.countdown=Math.max(0,race.countdown-DT)
    return
  }
  const {track,cars,player}=race
  race.time+=DT
  race.contact=Math.max(0,race.contact-DT)
  for(const c of cars){
    if(c.finish)continue
    track.sample(c.s,0,c.road)
    track.sample(c.s+c.speed*.28,0,c.ahead)
    if(c===player)drive(race,c,input)
    else opponent(race,c)
    c.s+=c.speed*Math.cos(c.heading)*DT/Math.max(.62,1-c.road.bend*c.offset)
    c.spin=(c.spin+c.speed*DT/.36)%(2*Math.PI)
    if(c.s>=c.lap*track.length){
      c.lastLap=race.time-c.lapStart
      c.bestLap=Math.min(c.bestLap||Infinity,c.lastLap)
      c.lapStart=race.time
      if(c.lap===LAPS)c.finish=race.time
      else c.lap++
    }
  }
  for(let i=0;i<cars.length;i++)for(let j=0;j<i;j++){
    if(!cars[i].finish&&!cars[j].finish)contact(race,cars[i],cars[j])
  }
  race.order.sort((a,b)=>a.finish||b.finish?(a.finish||Infinity)-(b.finish||Infinity)||b.s-a.s:b.s-a.s)
  race.finished=!!player.finish
}
