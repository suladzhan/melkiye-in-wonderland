// Menus, cooking, hands and balance of the café. Runs without a browser.
import assert from 'node:assert/strict'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import * as R from '../cafe/rules.js'

const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
// Simulated children. chaos: taps anything at random half of the time.
const KIDS={small:{pause:2.4,miss:.35},school:{pause:1.15,miss:.12},fast:{pause:.6,miss:.03},chaos:{pause:1.1,miss:0,wild:.5},idle:{pause:1e9,miss:0}}
const everything=g=>[...g.k.front.map(id=>({kind:'front',id})),...g.k.back.filter(id=>g.k.stock[id]).map(id=>({kind:'stock',id})),
  ...Object.keys(g.cookers).flatMap(id=>g.cookers[id].map((_,i)=>({kind:'cook',id,i}))),...g.plates.map((_,i)=>({kind:'plate',i})),...g.piles.map((_,i)=>({kind:'coins',i}))]
function play(kitchen,kind,seed,limit=60){
  const r=rng(seed),g=R.createShift(kitchen,seed%7,r),K=KIDS[kind],all=everything(g),lost=[]
  let t=0,refused=0,taps=0,steps=0,stuck=0,worst=0
  while(g.phase!=='over'&&g.day<limit){
    if(g.phase==='evening'){lost.push(g.dayLost);for(const o of R.offers(g))R.buy(g,o.id);R.startDay(g);all.length=0;all.push(...everything(g))}
    R.step(g);steps++
    // With somebody waiting and nothing on the fire there is always a good tap.
    // Three looks a second are enough to notice it.
    if(steps%10===0){
      const cooking=Object.values(g.cookers).flat().some(s=>s&&!s.done&&!s.burnt),dry=Object.values(g.stock).some(s=>!s.n)
      if(g.guests.some(q=>q.state==='wait')&&!cooking&&!dry&&!R.advice(g))stuck++;else stuck=0
      worst=Math.max(worst,stuck)
    }
    if((t-=R.DT)<=0){
      t=K.pause*(.7+r()*.6)
      if(r()<(K.wild||0)){R.tap(g,all[Math.floor(r()*all.length)]);continue}
      const a=R.advice(g)
      if(r()>=K.miss&&a){taps++;if(!R.tap(g,a))refused++}
    }
    assert(g.hearts<=R.HEARTS&&g.coins>=0&&g.guests.length<=R.SPOTS*2,'State')
    g.events.length=0
  }
  return {day:g.day,minutes:g.time/60,coins:g.earned,served:g.served,lost,refused,taps,worst,steps}
}
if(!isMainThread){
  const {kitchen,kind,games}=workerData
  parentPort.postMessage({kitchen,kind,runs:Array.from({length:games},(_,s)=>play(kitchen,kind,s*77+5))})
}else{
  const {KITCHENS,FAMILY}=R
  assert.deepEqual(KITCHENS.map(k=>k.id),['japan','italy','russia','turkey','america'])
  assert.equal(FAMILY.length,7);assert(!FAMILY.some(p=>p.name==='Амина'),'Amina does not cook')
  for(const k of KITCHENS){
    const shown=new Set([...k.front,...Object.keys(k.stock)]),opened=k.days.flat()
    assert.equal(new Set(opened).size,opened.length,k.id+' opens everything once')
    assert(Object.keys(k.dishes).length>=5&&Object.values(k.dishes).reduce((n,d)=>n+(d.sets?.length||1),0)>=8,k.id+' has a real menu')
    for(const [id,d] of Object.entries(k.dishes)){
      assert(d.name&&opened.includes(id),`${k.id} never opens ${id}`)
      assert(d.sets||d.direct||d.stock,`${k.id}: ${id} cannot be cooked`)
      for(const p of [...(d.sets||[]).flat(),d.direct,d.stock].filter(Boolean)){
        assert(shown.has(p),`${k.id}: ${p} is not on the table`)
        assert(opened.includes(p)||k.stock[p],`${k.id} never opens ${p}`)
      }
      for(const s of d.sets||[])assert(new Set(s).size===s.length&&s[0]===d.sets[0][0],`${k.id}: ${id} starts with one base`)
      if(d.bake)assert(k.cookers[d.bake])
    }
    for(const c of Object.values(k.raw))assert(k.cookers[c])
    // Every day something can be ordered, and new food comes in the first days.
    const g=R.createShift(k.id,0,rng(1));let before=0
    for(let day=1;day<=k.days.length;day++){
      const list=R.menu(g);assert(list.length>=2&&list.length>=before,`${k.id}, day ${day}`);before=list.length
      g.phase='evening';R.startDay(g)
    }
    const total=Object.values(k.dishes).reduce((n,d)=>n+(d.sets?.length||1),0)
    assert.equal(before,total,k.id+' offers the whole menu')
  }
  // Hands: one burger, step by step, with a mistake on the way.
  {
    const g=R.createShift('america',1,rng(9)),wait=s=>{for(let i=0;i<s*R.HZ;i++)R.step(g)},names=()=>g.events.splice(0).map(e=>e.type)
    g.left=0;g.guests=[{id:1,spot:1,state:'wait',t:0,items:[{dish:'burger',parts:['bun','patty'],done:false}],max:80,patience:80,look:0,side:1}];names()
    assert(!R.tap(g,{kind:'front',id:'cheese'})&&names()[0]==='no','Closed food stays closed')
    assert(!R.tap(g,{kind:'plate',i:0}),'An empty plate does nothing');names()
    const stock=Object.keys(g.k.stock)[0]
    assert(!R.tap(g,{kind:'stock',id:stock})&&g.stock[stock].n===g.stock[stock].size,'Nobody ordered a drink');names()
    assert(R.tap(g,{kind:'front',id:'bun'})&&R.tap(g,{kind:'front',id:'patty'}));assert.deepEqual(names(),['plate','raw'])
    assert(!R.tap(g,{kind:'plate',i:0}));assert.deepEqual(g.events.pop().missing,['patty']);names()
    assert(!R.tap(g,{kind:'cook',id:g.k.raw.patty,i:0}),'Raw meat stays on the grill');names()
    wait(R.cookTime(g,g.k.raw.patty)+.1);assert(names().includes('done'))
    assert(R.tap(g,{kind:'cook',id:g.k.raw.patty,i:0}));assert.deepEqual(g.plates[0].parts,['bun','patty']);names()
    assert(R.tap(g,{kind:'plate',i:0}));assert.deepEqual(names(),['serve','pay'])
    assert(g.piles[1].coins>=16&&!g.coins&&R.tap(g,{kind:'coins',i:1})&&g.coins===g.earned&&g.coins>=16)
    // Two pieces that nobody wants do not block the grill for ever.
    const cooker=g.k.raw.patty
    g.guests=[{id:2,spot:1,state:'wait',t:0,items:[{dish:stock&&Object.keys(g.k.dishes).find(d=>g.k.dishes[d].stock===stock),parts:[],done:false}],max:80,patience:80,look:0,side:1}]
    R.tap(g,{kind:'front',id:'patty'});R.tap(g,{kind:'front',id:'patty'});wait(R.cookTime(g,cooker)+.1)
    assert(g.cookers[cooker].every(s=>s.done&&!s.burnt),'Nothing burns on the first day')
    names();assert(R.tap(g,{kind:'cook',id:cooker,i:0}));assert.deepEqual(names(),['trash'])
    assert(!R.tap(g,{kind:'cook',id:cooker,i:1}),'One free place is enough')
  }
  // Every hour is harder than the one before.
  for(let d=1;d<40;d++){const a=R.dayPlan(d),b=R.dayPlan(d+1);assert(b.gap<a.gap&&b.patience<a.patience&&b.guests>=a.guests&&b.more>=a.more)}
  const jobs=KITCHENS.flatMap((_,kitchen)=>[['small',10],['school',8],['fast',4],['chaos',6],['idle',1]].map(([kind,games])=>({kitchen,kind,games})))
  const results=await Promise.all(jobs.map(data=>new Promise((done,fail)=>{const w=new Worker(new URL(import.meta.url),{workerData:data});w.on('message',done);w.on('error',fail)})))
  const mean=(a,f)=>a.reduce((n,x)=>n+f(x),0)/a.length
  for(const {kitchen,kind,runs} of results){
    const id=KITCHENS[kitchen].id+' '+kind,day=mean(runs,r=>r.day),minutes=mean(runs,r=>r.minutes),early=mean(runs,r=>(r.lost[0]??5)+(r.lost[1]??5))
    if(kind!=='idle')console.log(id.padEnd(15),`day ${day.toFixed(1)}, ${minutes.toFixed(1)} min, ${mean(runs,r=>r.coins).toFixed(0)} coins, lost on days 1 and 2: ${early.toFixed(1)}`)
    assert(runs.every(r=>r.day<60),id+' ends one day')
    assert.equal(Math.max(...runs.map(r=>r.refused)),0,id+': the hint is always a good tap')
    assert(Math.max(...runs.map(r=>r.worst))<=3,id+' never gets stuck')
    if(kind==='small')assert(day>=4&&minutes>=6&&early<=1.6,id+' is fair to small children')
    if(kind==='school')assert(day>=8&&minutes>=11&&early<=.3,id+' lasts')
    if(kind==='fast')assert(day>=12&&minutes<45&&early===0,id+' is still finite')
    if(kind==='chaos')assert(day>=3&&runs.every(r=>r.lost[0]<=2),id+': wild taps do not break a day')
    if(kind==='idle')assert(runs[0].day===1&&runs[0].minutes>1,id+' closes')
  }
  console.log('Café rules passed: five menus, hands, balance of',results.reduce((n,r)=>n+r.runs.length,0),'runs')
}
