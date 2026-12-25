import {KITCHENS,UPGRADES} from './kitchens.js'
import {FAMILY} from '../football/match.js'

export {KITCHENS,UPGRADES,FAMILY}
export const HEARTS=5, SPOTS=4, HZ=30, DT=1/HZ
const COINS_LIE=7

// ------------------------------------------------------------------- curves
/** A day in numbers. Patience falls and guests hurry in for ever, so every run ends one day. */
export function dayPlan(d){
  return {
    guests:Math.min(18,4+d),
    spots:d<2?2:d<4?3:4,
    gap:9.5*.88**(d-1)+1.1*.94**(d-1),
    patience:62*.86**(d-1)+18*.95**(d-1),
    // Chance of a second and a third dish in one order.
    more:Math.min(.8,.14*(d-1)),
    third:Math.max(0,Math.min(.75,.08*(d-5))),
    burns:d>2
  }
}
export const priceOf=(k,item)=>{
  const dish=k.dishes[item.dish]
  if(dish.price)return dish.price
  return 7+3*item.parts.length+(item.parts.some(p=>k.raw[p])?3:0)+(dish.bake?4:0)
}
const same=(a,b)=>a.length===b.length&&a.every(p=>b.includes(p))
const within=(a,b)=>a.every(p=>b.includes(p))

export function createShift(kitchen,hero,rng=Math.random){
  const k=typeof kitchen==='number'?KITCHENS[kitchen]:KITCHENS.find(q=>q.id===kitchen)
  const g={
    k,hero:FAMILY[hero],heroIndex:hero,rng,time:0,day:0,phase:'day',hearts:HEARTS,coins:0,earned:0,served:0,lost:0,combo:0,
    open:new Set(),fresh:[],guests:[],piles:Array.from({length:SPOTS},()=>({coins:0,t:0})),
    plates:[],cookers:{},stock:{},bought:Object.fromEntries(UPGRADES.map(u=>[u.id,0])),events:[],next:0,left:0,id:0,dayEarned:0,dayServed:0,dayLost:0,looks:[]
  }
  for(const id in k.cookers)g.cookers[id]=[null,null]
  for(const id in k.stock)g.stock[id]={n:k.stock[id].size,t:0,size:k.stock[id].size}
  g.plates=[null,null]
  startDay(g)
  return g
}
const say=(g,type,data={})=>{g.events.push({type,...data})}
export function startDay(g){
  g.day++
  g.phase='day'
  g.fresh=(g.k.days[g.day-1]||[]).filter(id=>g.k.dishes[id]||g.k.parts[id])
  for(const id of g.k.days[g.day-1]||[])g.open.add(id)
  g.plan=dayPlan(g.day)
  g.left=g.plan.guests
  g.next=1.2
  g.dayEarned=g.dayServed=g.dayLost=0
  for(const id in g.cookers)g.cookers[id].fill(null)
  g.plates.fill(null)
  for(const id in g.stock)g.stock[id].n=g.stock[id].size
  say(g,'day',{day:g.day,fresh:g.fresh})
}

// ------------------------------------------------------------------- orders
/** Every set that can be cooked with what is open today. */
export function menu(g){
  const list=[]
  for(const id in g.k.dishes){
    if(!g.open.has(id))continue
    const dish=g.k.dishes[id]
    if(dish.sets){for(const parts of dish.sets)if(parts.every(p=>g.open.has(p)||g.k.stock[p]))list.push({dish:id,parts})}
    else list.push({dish:id,parts:[]})
  }
  return list
}
function newOrder(g){
  const all=menu(g),n=1+(g.rng()<g.plan.more?1:0)+(g.rng()<g.plan.third?1:0),items=[]
  for(let i=0;i<n;i++){
    // The first dish is a real one, drinks and sweets go along with it.
    let pool=all.filter(o=>!items.some(q=>q.dish===o.dish))
    const real=pool.filter(o=>!g.k.dishes[o.dish].stock)
    if(!i&&real.length&&g.rng()<.8)pool=real
    if(!pool.length)break
    // What opened today is ordered more often, so that children meet it at once.
    const news=pool.filter(o=>g.fresh.includes(o.dish)||o.parts.some(p=>g.fresh.includes(p)))
    if(g.day>1&&news.length&&g.rng()<.45)pool=news
    const o=pool[Math.floor(g.rng()*pool.length)]
    items.push({dish:o.dish,parts:o.parts,done:false})
  }
  return items
}
const waiting=g=>g.guests.filter(q=>q.state==='wait')
/** Open wishes, the most impatient guest first. */
export function wishes(g){
  const list=[]
  for(const q of waiting(g))for(const item of q.items)if(!item.done)list.push({guest:q,item})
  return list.sort((a,b)=>a.guest.patience/a.guest.max-b.guest.patience/b.guest.max)
}
const wanted=(g,dish,parts)=>wishes(g).find(w=>w.item.dish===dish&&same(w.item.parts,parts))
/** Shares the plates out between the wishes. Baked dishes in a cooker count as well. */
export function assign(g){
  const plates=g.plates.map((p,i)=>p&&{p,i}).filter(Boolean),used=new Set(),jobs=[]
  const baking=[]
  for(const id in g.cookers)for(const s of g.cookers[id])if(s?.dish&&!s.burnt)baking.push(s)
  const list=wishes(g).filter(w=>w.item.parts.length)
  for(const w of list){
    const b=baking.findIndex(s=>s.dish===w.item.dish&&same(s.parts,w.item.parts))
    if(b>=0){baking.splice(b,1);continue}
    jobs.push({...w,plate:-1,missing:w.item.parts})
  }
  // The fullest plate that still fits goes first.
  for(const pass of [0,1])for(const j of jobs){
    if(j.plate>=0)continue
    let best
    for(const c of plates)if(!used.has(c.i)&&c.p.parts[0]===j.item.parts[0]&&within(c.p.parts,j.item.parts)&&(pass||same(c.p.parts,j.item.parts))&&(!best||c.p.parts.length>best.p.parts.length))best=c
    if(best){used.add(best.i);j.plate=best.i;j.missing=j.item.parts.filter(p=>!best.p.parts.includes(p))}
  }
  return {jobs,spare:plates.filter(c=>!used.has(c.i)).map(c=>c.i)}
}
const isBase=(g,id)=>Object.values(g.k.dishes).some(d=>d.sets?.some(s=>s[0]===id))
const dishOf=(g,parts)=>Object.keys(g.k.dishes).find(id=>g.k.dishes[id].sets?.some(s=>s[0]===parts[0]&&within(parts,s)))

// -------------------------------------------------------------------- hands
function deliver(g,dish,parts,from){
  const w=wanted(g,dish,parts)
  if(!w)return false
  const q=w.guest
  w.item.done=true
  q.patience=Math.min(q.max,q.patience+q.max*.18)
  say(g,'serve',{from,dish,parts,guest:q.id,spot:q.spot,item:q.items.indexOf(w.item)})
  if(q.items.every(i=>i.done)){
    const mood=q.patience/q.max,sum=q.items.reduce((n,i)=>n+priceOf(g.k,i),0),tip=Math.round(sum*.5*mood)
    q.state='happy';q.t=0
    g.combo++;g.served++;g.dayServed++
    const pile=g.piles[q.spot]
    pile.coins+=sum+tip;pile.t=COINS_LIE
    say(g,'pay',{guest:q.id,spot:q.spot,coins:sum+tip,tip})
  }
  return true
}
/** Puts a part where the open orders need it. Returns the plate or -1. */
function layOn(g,part,from){
  const {jobs}=assign(g)
  let i=-1
  const job=jobs.find(j=>j.plate>=0&&j.missing.includes(part))
  if(job)i=job.plate
  else if(isBase(g,part)){
    i=g.plates.indexOf(null)
    if(i>=0){
      g.plates[i]={parts:[part]}
      say(g,'plate',{part,plate:i,from})
      return i
    }
  }else{
    // Nobody asked for more, but the main part of a dish may be laid on ahead of time.
    i=g.plates.findIndex(p=>p&&!p.parts.includes(part)&&Object.values(g.k.dishes).some(d=>d.sets?.[0][0]===p.parts[0]&&d.sets[0].includes(part)))
  }
  if(i<0)return -1
  g.plates[i].parts.push(part)
  say(g,'top',{part,plate:i,from})
  return i
}
/**
 * One tap. What: {kind:'front',id} · {kind:'plate',i} · {kind:'cook',id,i} · {kind:'stock',id} · {kind:'coins',i}
 * Returns true when something happened.
 */
export function tap(g,what){
  if(g.phase!=='day')return false
  const no=(why,extra)=>{say(g,'no',{what,why,...extra});return false}
  if(what.kind==='coins')return collect(g,what.i)
  if(what.kind==='front'){
    const id=what.id
    if(!g.open.has(id))return no('closed')
    const cooker=g.k.raw[id]
    if(cooker){
      const slot=g.cookers[cooker].indexOf(null)
      if(slot<0)return no('full')
      g.cookers[cooker][slot]={id,t:0,done:false,burnt:false}
      say(g,'raw',{id,cooker,slot})
      return true
    }
    if(layOn(g,id,what)>=0)return true
    return no(isBase(g,id)?'plates':'order')
  }
  if(what.kind==='stock'){
    const s=g.stock[what.id]
    if(!g.open.has(what.id))return no('closed')
    if(!s.n)return no('empty')
    const dish=Object.keys(g.k.dishes).find(d=>g.k.dishes[d].stock===what.id)
    const ok=dish?deliver(g,dish,[],what):layOn(g,what.id,what)>=0
    if(!ok)return no('order')
    s.n--
    say(g,'take',{id:what.id})
    return true
  }
  if(what.kind==='cook'){
    const row=g.cookers[what.id],s=row[what.i]
    if(!s)return no('nothing')
    if(s.burnt){row[what.i]=null;say(g,'trash',{from:what});return true}
    if(!s.done)return no('raw')
    const ok=s.dish?deliver(g,s.dish,s.parts,what)
      :directDish(g,s.id)?deliver(g,directDish(g,s.id),[],what)
      :layOn(g,s.id,what)>=0
    if(!ok){
      // Food that nobody waits for may not block the last free place.
      if(!row.includes(null)&&!needed(g,s)){row[what.i]=null;say(g,'trash',{from:what});return true}
      return no(needed(g,s)?'plates':'order')
    }
    row[what.i]=null
    return true
  }
  if(what.kind==='plate'){
    const p=g.plates[what.i]
    if(!p)return no('nothing')
    const {jobs,spare}=assign(g)
    const job=jobs.find(j=>j.plate===what.i)
    if(job&&!job.missing.length){
      const oven=g.k.dishes[job.item.dish].bake
      if(oven){
        const slot=g.cookers[oven].indexOf(null)
        if(slot<0)return no('full')
        g.cookers[oven][slot]={dish:job.item.dish,parts:p.parts,t:0,done:false,burnt:false}
        say(g,'bake',{plate:what.i,cooker:oven,slot,dish:job.item.dish,parts:p.parts})
      }else deliver(g,job.item.dish,p.parts,what)
      g.plates[what.i]=null
      return true
    }
    if(job)return no('missing',{missing:job.missing})
    // Nobody will ever want this one today: tidy up.
    if(spare.includes(what.i)){g.plates[what.i]=null;say(g,'trash',{from:what,parts:p.parts});return true}
    return no('order')
  }
  return false
}
/** Does anybody wait for the food in this cooker? */
function needed(g,s){
  if(s.dish)return !!wanted(g,s.dish,s.parts)
  const dish=directDish(g,s.id)
  return dish?!!wanted(g,dish,[]):assign(g).jobs.some(j=>j.missing.includes(s.id))
}
export const directDish=(g,id)=>Object.keys(g.k.dishes).find(d=>g.k.dishes[d].direct===id)
function collect(g,i){
  const pile=g.piles[i]
  if(!pile.coins)return false
  g.coins+=pile.coins;g.earned+=pile.coins;g.dayEarned+=pile.coins
  say(g,'coins',{spot:i,coins:pile.coins})
  pile.coins=0
  return true
}
export function cost(g,id){const u=UPGRADES.find(u=>u.id===id);return Math.round(u.price*(1+g.bought[id]*1.1))}
/** Three offers for the evening, the cheapest first. */
export function offers(g){
  return UPGRADES.filter(u=>g.bought[u.id]<u.max&&(u.id!=='safe'||g.day>=2)).map(u=>({...u,cost:cost(g,u.id),level:g.bought[u.id]})).sort((a,b)=>a.cost-b.cost).slice(0,3)
}
export function buy(g,id){
  const u=UPGRADES.find(u=>u.id===id),price=cost(g,id)
  if(g.phase!=='evening'||g.bought[id]>=u.max||g.coins<price)return false
  g.coins-=price;g.bought[id]++
  if(id==='plates')g.plates.push(null)
  if(id==='slots')for(const c in g.cookers)g.cookers[c].push(null)
  say(g,'buy',{id})
  return true
}

// --------------------------------------------------------------------- time
export function cookTime(g,cooker){return g.k.cookers[cooker].time*.84**g.bought.stove}
export function burnTime(g,cooker){return g.k.cookers[cooker].burn*1.45**g.bought.safe*Math.max(.6,1-.03*Math.max(0,g.day-3))}
function invite(g){
  const taken=new Set(g.guests.filter(q=>q.state!=='leave').map(q=>q.spot)),free=[]
  // The middle of the counter fills first.
  for(const s of [1,2,0,3].slice(0,g.plan.spots))if(!taken.has(s))free.push(s)
  if(!free.length)return false
  const max=g.plan.patience*1.14**g.bought.comfort
  const q={id:++g.id,spot:free[Math.floor(g.rng()*Math.min(2,free.length))],state:'walk',t:0,items:newOrder(g),max,patience:max,look:pickLook(g),side:g.rng()<.5?-1:1}
  // A long order takes a little longer to cook.
  q.max=q.patience=max*(1+.22*(q.items.length-1))
  g.guests.push(q)
  say(g,'arrive',{guest:q.id})
  return true
}
export const LOOKS=12
function pickLook(g){
  // A pack of cards: nobody comes twice before everyone has been here.
  if(!g.looks.length){
    g.looks=Array.from({length:LOOKS},(_,i)=>i)
    for(let i=LOOKS-1;i>0;i--){const j=Math.floor(g.rng()*(i+1));[g.looks[i],g.looks[j]]=[g.looks[j],g.looks[i]]}
  }
  const here=new Set(g.guests.map(q=>q.look)),i=g.looks.findIndex(l=>!here.has(l))
  return g.looks.splice(Math.max(0,i),1)[0]
}
export const WALK=1.6, HAPPY=1.5
export function step(g,dt=DT){
  if(g.phase!=='day')return
  g.time+=dt
  for(const id in g.cookers){
    const cook=cookTime(g,id),burn=burnTime(g,id)
    g.cookers[id].forEach((s,i)=>{
      if(!s||s.burnt)return
      s.t+=dt
      if(!s.done&&s.t>=cook){s.done=true;s.t=0;say(g,'done',{cooker:id,slot:i,id:s.id||s.dish})}
      else if(s.done&&g.plan.burns&&s.t>=burn){s.burnt=true;say(g,'burn',{cooker:id,slot:i})}
      s.p=s.done?1:s.t/cook;s.heat=s.done&&g.plan.burns?s.t/burn:0
    })
  }
  for(const id in g.stock){
    const s=g.stock[id]
    if(s.n>=s.size){s.t=0;continue}
    s.t+=dt
    if(s.t>=g.k.stock[id].refill*.72**g.bought.drinks){s.t=0;s.n++;say(g,'refill',{id})}
  }
  g.piles.forEach((p,i)=>{if(p.coins&&(p.t-=dt)<=0)collect(g,i)})
  for(const q of g.guests){
    q.t+=dt
    if(q.state==='walk'&&q.t>=WALK){q.state='wait';q.t=0;say(g,'order',{guest:q.id})}
    else if(q.state==='wait'){
      q.patience-=dt
      if(q.patience<=0){
        q.state='leave';q.angry=true;q.t=0
        g.hearts--;g.lost++;g.dayLost++;g.combo=0
        say(g,'angry',{guest:q.id,spot:q.spot,hearts:g.hearts})
        if(g.hearts<=0){
          for(let i=0;i<SPOTS;i++)collect(g,i)
          g.phase='over'
          say(g,'over')
          return
        }
      }
    }else if(q.state==='happy'&&q.t>=HAPPY){q.state='leave';q.t=0}
  }
  g.guests=g.guests.filter(q=>q.state!=='leave'||q.t<WALK)
  if(g.left){
    g.next-=dt
    if(g.next<=0&&invite(g)){g.left--;g.next=g.plan.gap*(.75+g.rng()*.5)}
    // An empty counter is dull: the next guest hurries.
    else if(!g.guests.length&&g.next>1.2)g.next=1.2
  }else if(!g.guests.length){
    for(let i=0;i<SPOTS;i++)collect(g,i)
    const heal=!g.dayLost&&g.hearts<HEARTS
    g.healed=heal
    if(heal)g.hearts++
    g.phase='evening'
    say(g,'evening',{heal})
  }
}

// -------------------------------------------------------------------- advice
/** The best next tap. It drives the hint for children and the player of the tests. */
export function advice(g){
  if(g.phase!=='day')return null
  const list=wishes(g)
  if(!list.length)return null
  const {jobs,spare}=assign(g)
  const cooked=(id,test)=>{for(const c in g.cookers){const i=g.cookers[c].findIndex(s=>s&&s.done&&!s.burnt&&test(s));if(i>=0)return {kind:'cook',id:c,i}}}
  // Food that is ready and wanted.
  for(const w of list){
    const d=g.k.dishes[w.item.dish]
    if(d.direct){const c=cooked(0,s=>s.id===d.direct);if(c)return c}
    if(d.bake){const c=cooked(0,s=>s.dish===w.item.dish&&same(s.parts,w.item.parts));if(c)return c}
    if(d.stock&&g.stock[d.stock].n)return {kind:'stock',id:d.stock}
  }
  for(const j of jobs)if(j.plate>=0&&!j.missing.length){
    const oven=g.k.dishes[j.item.dish].bake
    if(!oven||g.cookers[oven].includes(null))return {kind:'plate',i:j.plate}
    const old=g.cookers[oven].findIndex(s=>s.burnt||s.done&&!needed(g,s))
    if(old>=0)return {kind:'cook',id:oven,i:old}
  }
  const free=g.plates.includes(null),supply={}
  for(const c in g.cookers)for(const s of g.cookers[c])if(s?.id&&!s.burnt)supply[s.id]=(supply[s.id]||0)+1
  const start=id=>{
    if(supply[id]>0){supply[id]--;return null}
    if(g.cookers[g.k.raw[id]].includes(null))return {kind:'front',id}
    const c=g.cookers[g.k.raw[id]].findIndex(s=>s.burnt||s.done&&!needed(g,s))
    return c>=0?{kind:'cook',id:g.k.raw[id],i:c}:null
  }
  // Start what takes long, then put the plates together.
  let later=null
  for(const w of list){
    const d=g.k.dishes[w.item.dish]
    if(d.direct){const a=start(d.direct);if(a)later=later||a}
  }
  for(const j of jobs){
    for(const p of j.plate>=0?j.missing:j.item.parts){
      if(p!==j.item.parts[0]&&j.plate<0&&!g.k.raw[p])continue
      if(g.k.raw[p]){
        const base=p===j.item.parts[0]
        const c=cooked(0,s=>s.id===p)
        if(c&&(base?free:j.plate>=0))return c
        const a=start(p);if(a)return a
      }else if(p===j.item.parts[0]){if(free)return {kind:'front',id:p}}
      else if(g.k.stock[p]){if(g.stock[p].n)return {kind:'stock',id:p}}
      else if(j.plate>=0)return {kind:'front',id:p}
    }
  }
  if(later)return later
  if(!free&&spare.length&&jobs.some(j=>j.plate<0))return {kind:'plate',i:spare[0]}
  for(const c in g.cookers){const i=g.cookers[c].findIndex(s=>s?.burnt);if(i>=0)return {kind:'cook',id:c,i}}
  return null
}
