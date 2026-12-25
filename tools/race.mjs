import assert from 'node:assert/strict'
import {circuit,TRACKS,WALL} from '../formula/tracks.js'
import {newRace,step,DRIVERS,LAPS,clock,gear,MODES,DT} from '../formula/race.js'

assert.deepEqual(DRIVERS.map(p=>p.name),['Абдулла','Арслан','Осман','Аклима','Мухаммад','Аниса','Фатима'])
assert.equal(new Set(DRIVERS.map(p=>p.head)).size,7)
assert.equal(DRIVERS[6].year,2011)
assert.equal(TRACKS.length,10)
assert.equal(MODES.length,4)
assert.equal(clock(69.567),'1:09.567')
assert.equal(gear(90),8)
const track=circuit(TRACKS[0])
const r=newRace(track,6,1)
for(let i=0;i<350;i++)step(r,{gas:true})
assert.equal(r.time,0)
assert.equal(r.player.speed,0)
for(let i=0;i<230;i++)step(r,{gas:true})
const {speed,offset}=r.player
assert.ok(speed>19)
for(let i=0;i<52;i++)step(r,{right:true,brake:true})
assert.ok(r.player.offset>offset&&r.player.speed<speed)
Object.assign(r.player,{speed:33,offset:WALL-1.101,heading:.48})
step(r,{right:true})
assert.ok(r.player.speed<20&&r.contact>0)
Object.assign(r.cars[0],{s:100,offset:0,speed:10})
Object.assign(r.player,{s:95.1,offset:0,speed:40})
step(r,{gas:true})
assert.ok(r.player.speed<30)
assert.ok(r.cars[0].s-r.player.s>=5)
const close=newRace(track,1,2)
close.countdown=0
close.cars.forEach((car,i)=>{
  car.lap=LAPS
  car.s=LAPS*track.length+(i===0?-.01:-12-i*14)
  car.speed=30
})
step(close)
assert.ok(close.cars[0].finish)
assert.ok(!close.finished)
close.player.s=LAPS*track.length-.01
step(close)
assert.equal(close.order[1],close.player)
assert.ok(close.finished)
let wins=0,runs=0
const lengths=new Set()
for(const config of TRACKS){
  const t=circuit(config)
  lengths.add(Math.round(t.length))
  assert.ok(t.length>1800)
  assert.deepEqual(t.sample(0),t.sample(t.length))
  for(const p of t.points){
    assert.ok(Number.isFinite(p.limit+p.y+p.x+p.z))
    assert.ok(Math.abs(p.bend)*WALL<.5)
    assert.ok(Math.abs(p.grade)<.2)
    assert.ok(p.limit>19&&p.limit<=90)
  }
  let previous=Infinity
  for(let level=0;level<4;level++){
    const race=newRace(t,(runs++)%DRIVERS.length,level)
    // Same throttle input tests the assist and barriers consistently on all 40 combinations.
    const input={gas:true}
    let ticks=0,max=0
    while(!race.finished&&ticks++<660/DT){
      step(race,input)
      max=Math.max(max,Math.abs(race.player.offset))
    }
    assert.ok(race.finished&&race.player.lap===LAPS,config.name+' '+level)
    assert.ok(max<WALL)
    assert.ok(race.player.bestLap>0)
    assert.ok(race.order.every(c=>Number.isFinite(c.speed+c.s+c.offset)))
    if(race.order[0]===race.player)wins++
    const end=race.time
    step(race,input)
    assert.equal(race.time,end)
    // Measure rival pace without obstructing them with a moving test driver.
    const idle=newRace(t,0,level)
    while(!idle.order[0].finish&&idle.time<480)step(idle)
    assert.ok(idle.order[0].finish>0&&idle.time<previous)
    previous=idle.time
  }
}
assert.equal(lengths.size,TRACKS.length)
assert.ok(wins>0&&wins<runs)
console.log('Formula 1:',runs,'finishes across 10 circuits and 4 difficulties,',wins,'throttle-only wins. Timing, contacts and AI pace passed.')
