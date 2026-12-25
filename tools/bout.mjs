import assert from 'node:assert/strict'
import {createBout,step,skip,canSkip,clock,distance,HZ,DT,ROUND,ROUNDS,REST,RING,LEVELS,MOVES} from '../boxing/rules.js'
import {FIGHTERS,RIVALS} from '../boxing/roster.js'

const seeded=s=>()=>((s=Math.imul(s^s>>>15,1|s),s^=s+Math.imul(s^s>>>7,61|s),(s^s>>>14)>>>0)/4294967296)
const calm=m=>Object.assign(m.ai,{gap:99,act:null,hold:0,plan:[],turn:0,turnT:9,punished:m.fighters[0].seq})
const run=(m,ticks,controls,quiet=true)=>{for(let i=0;i<ticks;i++){if(quiet)calm(m);step(m,controls);controls=controls&&{...controls,attack:null,dodge:null}}}
const until=(m,phase,limit=60*HZ)=>{while(m.phase!==phase&&limit-->0)step(m);assert.equal(m.phase,phase)}
function fight(choice=0,level=1,rival=0,random=()=>.5){
  const m=createBout(choice,level,rival,random)
  while(canSkip(m))skip(m)
  until(m,'fight')
  m.events.length=0
  return m
}
const place=(m,gap)=>{const [a,b]=m.fighters;Object.assign(a,{x:-gap/2,z:0,vx:0,vz:0,kx:0,kz:0});Object.assign(b,{x:gap/2,z:0,vx:0,vz:0,kx:0,kz:0});run(m,1);m.events.length=0}
let strolls=0
const types=m=>m.events.map(e=>e.type)

// Roster: only the four boys, four different opponents on every level.
assert.deepEqual(FIGHTERS.map(f=>f.name),['Мухаммад','Осман','Арслан','Абдулла'])
assert.equal(RIVALS.length,LEVELS.length)
assert.ok(RIVALS.every(list=>list.length===4))
assert.equal(new Set(RIVALS.flat().map(r=>r.name)).size,16)
assert.equal(new Set(RIVALS.flat().map(r=>JSON.stringify(r.look??r.head??r.name))).size,16)

// The opponent is introduced first, then the hero, then the gloves touch.
{
  const m=createBout(1,3,1,seeded(4)),order=[m.phase+m.who]
  let ticks=0
  while(m.phase!=='fight'&&ticks++<60*HZ){step(m);for(const e of m.events)order.push(e.type+(e.who??''));m.events.length=0}
  assert.deepEqual(order,['walk1','present1','walk0','present0','touch','bell','fight'])
  assert.equal(clock(m),'1:00')
}

// Movement stays inside the ropes, and bodies never overlap.
{
  const m=fight()
  place(m,2)
  run(m,60,{x:0,y:1});assert.ok(distance(m)<1.75)
  run(m,240,{x:0,y:1});assert.ok(distance(m)>.78)
  for(const [x,y] of [[1,0],[0,-1],[-1,0],[.7,-.7]]){
    run(m,400,{x,y})
    for(const f of m.fighters)assert.ok(Math.abs(f.x)<=RING&&Math.abs(f.z)<=RING)
  }
}

// Every technique lands in range, misses out of range and is weaker on a guard.
for(const id of Object.keys(MOVES)){
  const time=Math.ceil((MOVES[id].start+.12)*HZ)
  const hit=fight(),air=fight(),guard=fight()
  place(hit,1);run(hit,time,{attack:id})
  assert.ok(types(hit).includes('hit'),id)
  const loss=hit.fighters[1].maxHp-hit.fighters[1].hp
  assert.ok(loss>1,id)
  place(air,3.4);run(air,time,{attack:id})
  assert.ok(types(air).includes('miss'),id)
  assert.equal(air.fighters[1].hp,air.fighters[1].maxHp)
  place(guard,1)
  for(let i=0;i<time;i++){calm(guard);guard.ai.hold=1;guard.ai.gap=99;step(guard,{attack:i===6?id:null})}
  assert.ok(types(guard).includes('block'),id+' guard')
  assert.ok(guard.fighters[1].maxHp-guard.fighters[1].hp<loss*.62,id+' leak')
  assert.equal(hit.fighters[0].stats.kicks,MOVES[id].kick?1:0)
}

// The rival's attack: guard, slip and counter-attack.
const attacked=(id,controls,early=.12)=>{
  const m=fight()
  place(m,1)
  const f=m.fighters[1]
  f.next=id;f.nextT=.3
  run(m,1)
  assert.equal(f.move?.id,id)
  const wait=Math.round((f.move.start-early)*HZ)
  run(m,wait,{block:controls.block})
  run(m,Math.round((early+.06)*HZ),controls)
  return m
}
assert.ok(types(attacked('cross',{})).includes('hit'))
assert.ok(types(attacked('cross',{block:true})).includes('block'))
const slipped=attacked('cross',{dodge:'left'})
assert.ok(types(slipped).includes('evade'))
assert.equal(slipped.fighters[0].hp,100)
assert.ok(slipped.fighters[0].counter>0)
assert.ok(types(attacked('low',{dodge:'left'})).includes('hit'),'A side slip does not save the leg')
assert.ok(!types(attacked('low',{dodge:'back'})).includes('hit'),'A step back does')
{
  const m=fight();place(m,1);m.fighters[0].counter=1
  run(m,40,{attack:'cross'})
  const e=m.events.find(e=>e.type==='hit')
  assert.ok(e.counter&&e.heavy)
  const low=fight();place(low,1);run(low,60,{attack:'low'})
  assert.ok(low.fighters[1].legs>0)
}

// A hand or a leg button turns into a varied series that fits the distance.
{
  const series=(kind,gap,n)=>{
    const m=fight(),seen=[]
    for(let i=0;i<n;i++){
      m.fighters[1].hp=100;m.fighters[0].stamina=100;place(m,gap)
      run(m,70,{attack:kind})
      seen.push(m.events.find(e=>e.type==='swing').id)
    }
    return seen
  }
  assert.deepEqual(series('hand',.95,5),['jab','cross','hook','upper','jab'])
  assert.deepEqual(series('hand',1.4,4),['jab','cross','jab','cross'])
  assert.deepEqual(series('leg',1.2,3),['low','high','low'])
}
// Raising the guard just in time is rewarded. Holding it all the time is only a guard.
{
  const guard=early=>{
    const m=fight();place(m,1)
    const f=m.fighters[1];f.next='cross';f.nextT=.3
    run(m,1,{block:early})
    run(m,Math.round((f.move.start-.12)*HZ),{block:early})
    run(m,Math.round(.2*HZ),{block:true})
    return m.events.find(e=>e.type==='block')
  }
  assert.equal(guard(false).perfect,true)
  assert.equal(guard(true).perfect,false)
}

// Repeating one punch and fighting out of breath both cost power.
{
  const once=fight(),worn=fight()
  place(once,1);run(once,40,{attack:'cross'})
  place(worn,1);worn.fighters[0].stamina=12;run(worn,60,{attack:'cross'})
  const damage=m=>m.events.find(e=>e.type==='hit').damage
  assert.ok(damage(worn)<damage(once)*.75)
}

const knock=(m,who,id='cross')=>{
  const [a,b]=[m.fighters[1-who],m.fighters[who]]
  while(m.phase==='up')step(m)
  place(m,1)
  Object.assign(b,{hp:.1,safe:0,guarding:false});Object.assign(a,{stamina:100,move:null,stun:0})
  a.next=id;a.nextT=.3
  run(m,60)
}
// Knockdown, count, getting up, knock-out and technical knock-out.
{
  const m=fight(2,1)
  knock(m,1)
  assert.equal(m.phase,'down')
  m.events.length=0
  until(m,'up')
  const counts=m.events.filter(e=>e.type==='count').map(e=>e.n)
  assert.ok(counts.length>=4&&counts.every((n,i)=>n===i+1))
  until(m,'fight');assert.ok(m.fighters[1].hp>20)
  knock(m,1);until(m,'up');until(m,'fight')
  knock(m,1)
  assert.equal(m.phase,'stop');assert.equal(m.method,'ТКО');assert.equal(m.winner,0)
  until(m,'result')
}
{
  const m=fight()
  knock(m,0)
  assert.equal(m.phase,'down')
  let ticks=0
  while(m.phase==='down'&&ticks++<20*HZ)step(m,{effort:ticks%24===0?1:0}) // Five presses a second.
  assert.equal(m.phase,'up');assert.ok(m.count<=5)
  until(m,'fight')
  knock(m,0)
  until(m,'stop');assert.equal(m.count,11);assert.equal(m.method,'Нокаут');assert.equal(m.winner,1)
}

// While the referee counts, the winner finishes the punch and strolls about. He never
// steps on the fallen boxer, and he faces the opponent again when the bout goes on.
for(const loser of [0,1])for(const [x,z] of [[0,0],[1.9,1.9],[-1.9,1.2],[.3,-2.1]])for(const turn of [0,1,2,3]){
  const m=fight(),f=m.fighters[loser],o=m.fighters[1-loser],angle=turn*Math.PI/2
  Object.assign(f,{x,z});Object.assign(o,{x:Math.max(-2.5,Math.min(2.5,x+Math.cos(angle))),z:Math.max(-2.5,Math.min(2.5,z+Math.sin(angle)))})
  Object.assign(f,{hp:.1,safe:0,guarding:false});Object.assign(o,{stamina:100,move:null,stun:0,next:'cross',nextT:.3})
  let n=0;while(m.phase==='fight'&&n++<90){calm(m);step(m)}
  if(m.phase!=='down')continue // The corner left no room for a clean punch.
  let path=0,close=9
  for(let i=0;i<4*HZ;i++){
    const was=[o.x,o.z];step(m);if(m.phase!=='down')break
    path+=Math.hypot(o.x-was[0],o.z-was[1])
    if(i>1.2*HZ){assert.equal(o.move,null);close=Math.min(close,Math.hypot(o.x-(f.x-f.fx*.7),o.z-(f.z-f.fz*.7)))}
    assert.ok(Math.max(Math.abs(o.x),Math.abs(o.z))<=RING)
  }
  strolls++
  assert.ok(path>1.5&&close>.75,JSON.stringify({loser,x,z,turn,path,close}))
  if(!loser)continue
  while(m.phase==='down')step(m)
  if(m.phase!=='up')continue
  until(m,'fight')
  const d=distance(m);assert.ok(((f.x-o.x)*o.fx+(f.z-o.z)*o.fz)/d>.9)
}
assert.ok(strolls>=20,strolls)

// Ten one-minute rounds end with three complete score cards.
function distanceBout(rig,random=seeded(9)){
  const m=createBout(0,1,0,random)
  while(canSkip(m))skip(m)
  let ticks=0,rests=0,breaks=0
  while(m.phase!=='result'&&ticks++<20*60*HZ){
    if(m.phase==='rest'){if(!breaks++)assert.equal(m.wait,REST);rests++}
    if(m.phase==='fight'){calm(m);for(const f of m.fighters)f.hp=Math.max(f.hp,60);rig(m)}
    step(m,{attack:m.rig})
    m.rig=null
    m.events.length=0
  }
  return {m,rests}
}
{
  const {m,rests}=distanceBout(m=>{if(m.ticks%200===0){const n=m.ticks/200%3;place(m,1);m.rig=['jab','cross','low'][n]}})
  assert.equal(m.method,'Решение судей');assert.equal(m.round,ROUNDS);assert.equal(m.cards.length,ROUNDS)
  assert.equal(rests,(ROUNDS-1)*REST)
  assert.equal(m.winner,0);assert.equal(m.verdict,'Единогласное решение')
  for(const card of m.cards)for(const pair of card)assert.equal(Math.max(...pair),10)
  m.fighters.forEach((f,i)=>f.score.forEach((v,j)=>assert.equal(v,m.cards.reduce((n,c)=>n+c[j][i],0))))
  const even=distanceBout(()=>{}).m
  assert.equal(even.winner,null);assert.equal(even.verdict,'Ничья')
}

// Mindless patterns must not beat a legend: fists only, or a guard that never opens.
function pattern(play,level=3){
  let wins=0
  for(let s=0;s<8;s++){
    const m=createBout(s%4,level,s%4,seeded(900+s*7))
    for(let i=0,quiet=0;m.phase!=='result';i++){
      if(canSkip(m))skip(m)
      step(m,{...play(i,distance(m)<1.1),effort:i%24===0?1:0});m.events.length=0
      // A bout must never wait for a referee who cannot reach the boxer.
      quiet=m.phase==='down'&&!m.count?quiet+1:0
      assert.ok(quiet<=3.3*HZ,`No count: level ${level}, seed ${s}`)
    }
    wins+=m.winner===0
  }
  return wins
}
const fists=pattern((i,near)=>({x:0,y:near?0:1,attack:near&&i%30===5?'hand':null}))
const shell=pattern(i=>({x:0,y:0,block:true,attack:i%150===5?'hand':null}))
assert.ok(fists<=3&&shell<=3,fists+' '+shell)

// Three buttons are enough for a child: hands alone, or legs alone, beat the first two levels.
for(const level of [0,1])for(const kind of ['hand','leg'])
  assert.ok(pattern((i,near)=>({x:.2,y:near?0:1,attack:near&&i%40===5?kind:null}),level)>=6,level+kind)

// The same seed gives the same bout, and harder rivals are really harder.
function auto(level,seed){
  const random=seeded(seed),m=createBout(seed%4,level,seed%4,random)
  for(let i=0;i<30*60*HZ&&m.phase!=='result';i++){
    if(canSkip(m))skip(m)
    const near=distance(m)<1.1
    step(m,{x:.3,y:near?0:1,block:i%400<70,attack:near&&i%50===5?(i%150===5?'leg':'hand'):null,effort:i%24===0?1:0})
    m.events.length=0
    for(const f of m.fighters)assert.ok(Number.isFinite(f.x+f.z+f.hp+f.stamina)&&f.stamina<=100)
  }
  assert.equal(m.phase,'result')
  return m
}
const [a,b]=[auto(2,31),auto(2,31)]
assert.deepEqual([a.elapsed,a.winner,a.method,a.cards],[b.elapsed,b.winner,b.method,b.cards])
const wins=LEVELS.map((_,level)=>Array.from({length:8},(_,i)=>auto(level,50+i)).filter(m=>m.winner===0).length)
assert.ok(wins[0]>=7&&wins[3]<=4&&wins[0]>wins[2]&&wins[1]>wins[3],wins.join())
assert.equal(DT*HZ,1)
console.log('Bout rules passed. Simple player wins per level, out of 8:',wins.join(', '))
