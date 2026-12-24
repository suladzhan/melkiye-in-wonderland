import assert from 'node:assert/strict'
import {createTrack,createSave,STEP,MAX_SPEED,SPACING,lanes} from '../runner.js'
const offline=createSave(()=>{throw Error('storage disabled')})
assert.equal(offline.finish('best',5),5)
assert.equal(offline.finish('best',3),5)
assert.equal(offline.best('other'),0)
const db=new Map([['old','42']])
const get=()=>({getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)})
assert.equal(createSave(get).finish('old',4),42)
assert.equal(createSave(get).finish('old',53),53)
assert.equal(createSave(get).best('old'),53)
const a=createTrack(987,false),b=createTrack(987,false)
for(let i=0;i<100;i++)assert.deepEqual(a(),b())
// Integrate a worst-case one-lane turn after the rear of a long car clears.
let x=0,v=0
const windowSeconds=(SPACING-3-2.46)/MAX_SPEED
for(let t=0;t+STEP<=windowSeconds-.22;t+=STEP){
 v+=(441*(lanes[2]-x)-42*v)*STEP
 x+=v*STEP
}
assert.ok(x>(1.55+1.7)/2)
assert.ok(MAX_SPEED*STEP<.4)
let rows=0
for(const car of [false,true]){
 for(let seed=0;seed<5000;seed++){
   const next=createTrack(seed,car)
   let lane=1
   for(let i=0;i<160;i++){
     const {safe,blocks,count,ramp}=next()
     if(ramp!==null)assert.ok(car&&blocks[ramp]==='wide'&&ramp!==safe)
     assert.ok(Math.abs(safe-lane)<=1 && blocks[safe]===null)
     assert.ok(blocks.some(Boolean))
     assert.ok(!car||blocks.every(t=>!t||t==='wide'))
     assert.ok(count<=5)
     lane=safe
     rows++
   }
 }
}
console.log({rows,tracks:10000,impossible:0,windowSeconds,turnDistance:x})
