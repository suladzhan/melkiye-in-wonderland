import assert from 'node:assert/strict'
import {createMatch,step,clockText,passTarget,direction,HALF,HZ,BREAK,X,Z,R,FAMILY,LEVELS} from '../football/match.js'

const match=(id=0,level=1)=>createMatch(id,level,()=>.47)
const advance=(m,ticks)=>{for(let i=0;i<ticks;i++)step(m)}
assert.deepEqual(FAMILY.map(p=>p.year),[2016,2018,2017,2020,2021,2023,2011])
assert.equal(FAMILY[6].name,'Фатима')
assert.ok(createMatch(0,1,()=>0).players.some(p=>p.name==='Фатима'))
for(let i=0;i<FAMILY.length;i++){
  const m=match(i)
  assert.equal(m.players.length,12)
  assert.equal(new Set(m.players.slice(0,6).map(p=>p.name)).size,6)
  assert.equal(m.players[0].name,FAMILY[i].name)
  for(const p of m.players){
    const q=passTarget(m,p,.4,-.6)
    assert.equal(q.team,p.team)
    assert.notEqual(q,p)
  }
  step(m,{pass:true,z:1})
  assert.equal(m.ball.target.team,0)
  assert.equal(m.ball.owner,null)
  assert.ok(m.ball.vz>0)
}
const request=match()
request.ball.owner=request.players[1]
request.opening=false
request.held=1
step(request,{pass:true})
assert.equal(request.ball.target,request.players[0])
const s=match()
step(s,{shot:true})
assert.ok(s.ball.vx>20&&s.ball.vy>0)
const moving=match()
for(let i=0;i<60;i++)step(moving,{x:.6,z:.8})
assert.ok(moving.players[0].vx>2&&moving.players[0].vz>3)
function free(m,x,z,vx,vz,y=R){
  Object.assign(m.ball,{owner:null,x,z,vx,vz,y,vy:0,shot:true})
}
for(const team of [0,1]){
  const m=match()
  m.score[team]=4
  free(m,direction(m,team)*(X+.21),-1,24*direction(m,team),0)
  step(m)
  assert.equal(m.phase,'end')
  assert.equal(m.winner,team)
  assert.equal(m.score[team],5)
  const frozen=m.ticks
  advance(m,100)
  assert.equal(m.ticks,frozen)
}
const post=match()
free(post,X-.37,3.25,25,0)
step(post)
assert.ok(post.ball.vx<0)
const high=match()
free(high,X+.2,0,25,0,3.2)
step(high)
assert.equal(high.restart,'От ворот')
const out=match()
free(out,0,Z+.2,0,15)
step(out)
assert.equal(out.restart,'Аут')
assert.equal(out.ball.owner.team,1)
const minutes=match()
assert.equal(HALF/HZ,300)
assert.equal(BREAK/HZ,30)
minutes.ticks=HALF-1
step(minutes)
assert.equal(minutes.phase,'break')
assert.equal(clockText(minutes),'45:00')
advance(minutes,BREAK-1)
assert.equal(minutes.half,1)
step(minutes)
assert.equal(minutes.half,2)
assert.equal(direction(minutes),-1)
assert.equal(minutes.ball.owner.team,1)
for(const [score,winner] of [[[2,2],null],[[2,1],0],[[0,1],1]]){
  minutes.phase='play'
  minutes.score=score
  minutes.ticks=HALF-1
  step(minutes)
  assert.equal(clockText(minutes),'90:00')
  assert.equal(minutes.winner,winner)
  assert.equal(minutes.phase,'end')
}
for(let i=0;i<LEVELS.length;i++){
  const m=match(i,i)
  advance(m,HALF*2+BREAK)
  assert.equal(m.phase,'end')
  assert.ok(m.players.every(p=>Number.isFinite(p.x+p.z)))
  assert.ok(m.passes>0&&m.shots>0)
  if(i)assert.ok(m.players[6].skill.think<LEVELS[i-1].think)
}
console.log('Football: squads, 360° movement, assists, AI, goals, woodwork, restarts, halves and results passed')
