// Fields, movement, rounds and balance of paintball. Runs without a browser.
import assert from 'node:assert/strict'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {MAPS,PROPS,layout,world,WIDTH,DEPTH} from '../paintball/maps.js'
import * as R from '../paintball/rules.js'

const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
// Simulated children. calm: slow and inaccurate, able: quick, idle: only stands and looks around.
function child(kind){
  let yaw=-Math.PI/2,pitch=0,seen=0,err=0,t=0,path=null,at=0,plan=0
  const K={calm:{react:.75,turn:2.2,err:.16,speed:.75},able:{react:.35,turn:4,err:.07,speed:1},idle:{react:9e9,turn:1,err:0,speed:0}}[kind]
  return m=>{
    const p=m.players[0],input={x:0,y:0,yaw,pitch,fire:false,jump:false,duck:false}
    t+=R.DT
    if(p.out||m.phase!=='play'){yaw=-Math.PI/2;path=null;return {...input,yaw}}
    let foe=null,low=30,want=yaw
    for(const q of m.players)if(q.team&&!q.out){
      const d=Math.hypot(q.x-p.x,q.z-p.z),off=Math.abs(R.wrap(Math.atan2(p.x-q.x,p.z-q.z)-yaw))
      if(d<low&&off<.9&&R.visible(m,p,q)){low=d;foe=q}
    }
    if(foe){
      seen+=R.DT
      const a=R.intercept(p,foe)
      err+=(Math.sin(t*2.1)*K.err*1.6-err)*R.DT*4
      want=Math.atan2(-a.x,-a.z)+err;pitch+=(Math.asin(a.y)-pitch)*R.DT*4
      if(seen>K.react)input.fire=Math.abs(R.wrap(want-yaw))<.3
      if(K.speed)input.x=Math.sin(t*1.3)>0?.5:-.5
    }else if(K.speed){
      seen=0
      if(--plan<0||!path||at>=path.length){
        const q=m.players.filter(q=>q.team&&!q.out).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]||{x:0,z:0}
        path=m.field.path(p.x,p.z,q.x,q.z);at=0;plan=150
      }
      const w=path?.[at]
      if(w){
        const dx=w.x-p.x,dz=w.z-p.z
        if(Math.hypot(dx,dz)<.7)at++
        else{want=Math.atan2(-dx,-dz);input.y=Math.abs(R.wrap(want-yaw))<1?K.speed:0}
      }
      pitch*=.97
    }
    yaw=R.wrap(yaw+R.clamp(R.wrap(want-yaw)*.12,-K.turn*R.DT,K.turn*R.DT))
    return {...input,yaw,pitch}
  }
}
function play(kind,level,map,seed,choice){
  const m=R.createMatch(choice,level,map,rng(seed)),drive=child(kind)
  let longest=0
  while(m.phase!=='end'){
    R.step(m,drive(m));m.events.length=0
    for(const p of m.players)if(!Number.isFinite(p.x+p.y+p.z+p.yaw+p.pitch)||Math.abs(p.x)>WIDTH/2||Math.abs(p.z)>DEPTH/2||p.y<0||p.y>6)throw Error('Lost player '+p.name)
    longest=Math.max(longest,m.balls.length)
  }
  return {m,longest}
}
if(!isMainThread){
  const {kind,level,games}=workerData,r={kind,level,n:0,win:0,draw:0,rounds:0,own:0,drawn:0,outs:0,gone:0,seconds:0,steps:0,ms:0}
  for(let map=0;map<MAPS.length;map++)for(let k=0;k<games;k++){
    const t=performance.now(),{m}=play(kind,level,map,1000*map+77*k+level,(k*5+map)%7),p=m.players[0]
    r.ms+=performance.now()-t;r.steps+=m.total
    r.n++;r.win+=m.winner===0;r.draw+=m.winner===null
    r.rounds+=m.results.length;r.own+=m.results.filter(x=>x===0).length;r.drawn+=m.results.filter(x=>x===null).length
    r.outs+=p.stats.outs;r.gone+=p.stats.gone;r.seconds+=m.total/R.HZ
  }
  parentPort.postMessage(r)
}else{
  // ---------------------------------------------------------------- fields
  assert.equal(MAPS.length,5)
  for(const {id} of MAPS){
    const w=world(id),list=layout(id)
    for(const p of list)assert(PROPS[id][p.kind],id+' has no '+p.kind)
    assert.equal(w.bases.flat().length,8)
    for(const b of w.bases.flat())assert(w.reach[w.cell(b.x,b.z)]&&w.free(b.x,b.z,0),id+' base is blocked')
    // Both halves are equal, so no team has the better side.
    for(let i=0;i<400;i++){
      const x=(i*7.31%1-.5)*WIDTH*.98,z=(i*3.77%1-.5)*DEPTH*.98
      if(Math.hypot(x,z)<6)continue
      assert(Math.abs(w.ground(x,z,9)-w.ground(-x,-z,9))<.02,id+' is not symmetric at '+x+' '+z)
    }
    const there=w.path(-31.4,0,31.4,0),back=w.path(31.4,0,-31.4,0)
    assert(there&&back&&there.length>2,id+' has no way across')
    for(const p of list.filter(p=>PROPS[id][p.kind].some(s=>s.k==='ramp'))){
      const deck=w.path(0,-10,p.x,p.z)||w.path(0,10,p.x,p.z)
      assert(deck&&w.height[w.cell(p.x,p.z)]>1,id+' platform cannot be reached')
    }
    let area=0
    for(const v of w.reach)area+=v
    assert(area/w.size>.75&&w.covers.length>300,id+' has too few places')
  }
  // ------------------------------------------------- crouching and jumping
  {
    const m=R.createMatch(0,1,3,rng(3)),f=m.field,[a,b]=[m.players[0],m.players[4]]
    m.phase='play'
    for(const p of m.players)if(p!==a&&p!==b)p.out=1
    // Behind a road barrier of the port: 1.05 m high.
    const wall=f.shapes.find(o=>o.kind==='barrier'&&Math.abs(o.x)<20&&f.free(o.x+o.s*.8,o.z+o.c*.8,0)&&f.free(o.x-o.s*5,o.z-o.c*5,0)&&f.clear(o.x-o.s*5,1.5,o.z-o.c*5,o.x+o.s*.8,1.5,o.z+o.c*.8))
    Object.assign(a,{x:wall.x+wall.s*.8,z:wall.z+wall.c*.8});Object.assign(b,{x:wall.x-wall.s*5,z:wall.z-wall.c*5})
    assert(R.visible(m,b,a),'A standing child looks over the barrier')
    a.low=1
    assert(!R.visible(m,b,a),'A crouching child hides behind the barrier')
    b.ai.look=1e9
    const input={x:0,y:0,yaw:0,pitch:0,fire:false,jump:false,duck:true}
    for(let i=0;i<30;i++)R.step(m,input)
    assert(a.low===1&&a.duck)
    a.low=0;a.duck=false;input.duck=false
    let top=0;input.jump=true
    for(let i=0;i<70;i++){R.step(m,input);input.jump=false;top=Math.max(top,a.y)}
    assert(top>.95&&top<1.3&&a.grounded&&a.y===0,'Jump height '+top)
    // Running and crouching speed.
    const pace=duck=>{Object.assign(a,{x:-31,z:-20,vx:0,vz:0});input.yaw=-Math.PI/2;input.y=1;input.duck=duck;for(let i=0;i<60;i++)R.step(m,input);return Math.hypot(a.vx,a.vz)}
    assert(pace(false)>4.8&&pace(true)<2.8)
  }
  // ---------------------------------------------------------------- rounds
  {
    const m=R.createMatch(2,0,1,rng(8)),still={x:0,y:0,yaw:0,pitch:0,fire:false,jump:false,duck:false}
    assert.deepEqual([m.players.length,m.players.filter(p=>p.team===0).length],[8,4])
    assert.equal(new Set(m.players.map(p=>p.name)).size,8)
    assert(!m.players.some(p=>p.name==='Амина')&&R.FAMILY.every(f=>m.players.some(p=>p.name===f.name)),'All seven children play')
    const to=phase=>{for(let i=0;i<20000&&m.phase!==phase;i++){R.step(m,still);m.events.length=0}assert.equal(m.phase,phase)}
    const clear=team=>{for(const p of m.players)if(team===undefined||p.team===team)p.out=1}
    to('play');clear(1);R.step(m,still);assert.deepEqual([m.phase,...m.score],['round',1,0])
    to('ready');assert(m.round===2&&m.players.every(p=>!p.out&&p.shield===p.full),'Everybody returns')
    to('play');clear(0);R.step(m,still);assert.deepEqual(m.score,[1,1])
    to('ready');to('play');clear();R.step(m,still);assert.deepEqual([m.results.at(-1),...m.score],[null,1,1])
    to('ready');to('play');m.ticks=R.TIME*R.HZ-1;R.step(m,still);assert.equal(m.results.at(-1),null,'Time is up: a draw')
    to('ready');to('play');clear(1);R.step(m,still);to('end')
    assert.deepEqual([m.results.length,m.winner,...m.score],[5,0,2,1])
  }
  // --------------------------------------------------- balance in parallel
  const cases=[]
  for(let level=0;level<4;level++)for(const kind of ['calm','able'])cases.push({kind,level,games:3})
  cases.push({kind:'idle',level:0,games:1})
  const all=await Promise.all(cases.map(workerData=>new Promise((done,fail)=>{
    const w=new Worker(new URL(import.meta.url),{workerData})
    w.on('message',done);w.on('error',fail)
  })))
  for(const r of all)console.log(r.kind.padEnd(5),R.LEVELS[r.level].name.padEnd(14),`matches won ${r.win}/${r.n}, rounds ${r.own}/${r.rounds}, drawn ${r.drawn}, marks ${(r.outs/r.n).toFixed(1)} : ${(r.gone/r.n).toFixed(1)}, ${(r.seconds/r.rounds).toFixed(0)} s a round, ${(r.ms/r.steps).toFixed(3)} ms a step`)
  const get=(kind,level)=>all.find(r=>r.kind===kind&&r.level===level)
  for(const level of [0,1])assert.equal(get('calm',level).win,get('calm',level).n,'The first two levels can always be won')
  assert(get('calm',2).win>=get('calm',2).n*.6)
  assert(get('able',3).win>=2&&get('able',3).win<=get('able',3).n-2,'The last level is hard but possible')
  for(const r of all){assert.equal(r.rounds,r.n*5);if(r.kind!=='idle')assert(r.seconds/r.rounds>22&&r.seconds/r.rounds<100,'Round length')}
  assert(all.every(r=>r.ms/r.steps<1))
  console.log('Paintball rules passed')
}
