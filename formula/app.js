import {loadFatima} from '../football/players.js'
import {sound,motor} from '../effects.js'
import {circuit,TRACKS,clamp,EDGE} from './tracks.js'
import {newRace,step,DT,LAPS,clock,gear} from './race.js'
import {loadCourse,model} from './models.js'
import {raceView} from './view.js'
import {garage,mapTrack} from './garage.js'
import {bindDrive} from './input.js'

const $=id=>document.getElementById('gp-'+id)
const show=(element,visible)=>element.classList.toggle('hidden',!visible)
function label(id,value){
  const node=$(id)
  if(node.textContent!==value)node.textContent=value
}

function dashboard(race){
  const map=$('map'),locate=mapTrack(race.track,map),board=$('board')
  board.replaceChildren()
  const rows=Array.from({length:3},()=>{
    const row=document.createElement('div')
    board.append(row)
    return row
  })
  const dots=race.cars.map(car=>{
    const dot=document.createElementNS(map.namespaceURI,'circle')
    dot.setAttribute('r',car===race.player?6:3.5)
    dot.setAttribute('fill',car===race.player?'#5ef4ce':car.driver.color)
    dot.setAttribute('stroke','#101828')
    map.append(dot)
    return dot
  })
  map.append(dots[race.player.slot])
  const touch=!matchMedia('(hover:hover) and (pointer:fine)').matches
  const tip=touch?'Удерживай «Газ»':'W / ↑  Газ     S / ↓  Тормоз     A D / ← →  Руль     C  Камера'
  let last=-1
  return (state,gas)=>{
    const {cars,order,player:p,countdown,time,track}=state
    const g=gear(p.speed)
    const power=g===1?p.speed/22:.64+(p.speed-12-(g-1)*10)*.036
    label('speed',String(Math.round(p.speed*3.6)))
    label('gear',String(g))
    $('dash').style.setProperty('--rpm',Math.round(clamp(power,0,1)*100)+'%')
    label('clock',clock(time))
    label('lap','Круг '+p.lap+' / '+LAPS)
    const place=order.indexOf(p)
    label('place',place+1+' / '+cars.length)
    const start=clamp(place-1,0,order.length-3)
    rows.forEach((node,i)=>{
      const c=order[start+i],text=(start+i+1)+'  '+c.driver.name
      if(node.textContent===text)return
      node.textContent=text
      node.classList.toggle('current',c===p)
      node.style.setProperty('--paint',c.driver.color)
    })
    if(time-last>.065||!time){
      last=time
      cars.forEach((c,i)=>{
        const [x,y]=locate(track.sample(c.s))
        dots[i].setAttribute('cx',x)
        dots[i].setAttribute('cy',y)
        dots[i].style.display=c.finish&&c!==p?'none':''
      })
    }
    let message='',alert=false
    if(countdown>0)message='● '.repeat(4-Math.ceil(countdown))+'  '+Math.ceil(countdown)+'\n'+tip
    else if(!gas&&p.speed<.8)message=tip
    else if(time<1)message='Старт!'
    else if(Math.abs(p.offset)>EDGE+.55)message=p.offset>0?'← На трассу':'На трассу →'
    else if(p.speed>p.ahead.limit*.96&&p.ahead.limit<85){
      message=state.mode.brake?'Автотормоз':'Тормози'
      alert=true
    }else if(p.lastLap&&time-p.lapStart<3)message='Круг  '+clock(p.lastLap)
    label('message',message)
    $('message').classList.toggle('alert',alert)
    return 2200+9400*clamp(power,0,1)
  }
}

export async function setupFormula(renderer,exit,audio,save){
  const [source]=await Promise.all([model('player'),loadFatima(),document.fonts.ready])
  const root=document.getElementById('formula'),dialog=$('dialog')
  const tracks=TRACKS.map(circuit)
  const selection={driver:0,track:0,level:1,key(){return 'formula_'+this.track+'_'+this.level}}
  let refresh,hud,view,race,engine,paused=false,onboard=false,acc=0,skip=false,loading=false
  const active=()=>!!race&&!paused&&!race.finished
  const controls=bindDrive(active,()=>{
    if(root.classList.contains('hidden')||loading)return
    if(!race)leave()
    else if(!race.finished)pause(!paused)
  },camera)
  function camera(){if(active())onboard=!onboard}
  function clear(){
    controls.reset()
    engine?.stop();engine=null
    view?.dispose();view=null
    race=hud=null
    paused=false
    show(dialog,false)
    show($('race'),false)
  }
  function open(){
    clear()
    show(root,true);show($('setup'),true)
    if(!refresh)refresh=garage(renderer,source,tracks,selection,save)
    refresh()
    label('status',matchMedia('(pointer:coarse)').matches?'Держи газ справа, поворачивай слева':'WASD или стрелки · C — камера · P — пауза')
  }
  function leave(){
    if(loading)return
    clear()
    show(root,false)
    exit()
  }
  function restart(){
    race=newRace(tracks[selection.track],selection.driver,selection.level)
    resetGrid()
  }
  function resetGrid(){
    controls.reset()
    engine?.stop()
    engine=motor()
    skip=true;acc=0;paused=false
    document.activeElement?.blur()
    hud=dashboard(race)
    show($('setup'),false);show(dialog,false);show($('race'),true)
    view.render(race,0,true,onboard)
    hud(race,false)
    sound('slide')
  }
  async function start(){
    if(loading)return
    loading=true
    const buttons=$('setup').querySelectorAll('button')
    buttons.forEach(b=>{b.disabled=true})
    label('status','Загружаем трассу…')
    try{
      const track=tracks[selection.track]
      const assets=await loadCourse(track.config,(i,n)=>label('status','Загружаем трассу · '+Math.round(i/n*100)+'%'))
      race=newRace(track,selection.driver,selection.level)
      view=raceView(renderer,race,assets)
      resetGrid()
    }catch(error){
      console.error(error)
      clear()
      show($('setup'),true)
      label('status','Не удалось загрузить трассу. Попробуй ещё раз.')
    }finally{
      buttons.forEach(b=>{b.disabled=false})
      loading=false
    }
  }
  function muteText(){label('mute',audio.muted?'Включить звук':'Выключить звук')}
  function panel(final){
    const {player:p,time,order,track}=race
    const rank=order.indexOf(p)+1
    engine?.update(2000,0)
    controls.reset()
    dialog.querySelector('h2').textContent=final?(rank===1?'Победа!':rank+'-е место'):'Пауза'
    let details=p.driver.name+' · '+track.config.name+'\n'+clock(time)
    if(final){
      const key=selection.key(),record=save.best(key),ms=Math.round(time*1000)
      const improved=!record||record>ms
      if(improved)save.setItem(key,ms)
      details+=' · '+(improved?'Новый рекорд!':'Рекорд '+clock(record/1000))+'\nЛучший круг '+clock(p.bestLap)
      sound('pickup')
    }
    dialog.querySelector('p').textContent=details
    muteText()
    show($('resume'),!final)
    show(dialog,true)
    $(final?'restart':'resume').focus({preventScroll:true})
  }
  function pause(value=true){
    if(!race||race.finished||value===paused)return
    paused=value;skip=true
    if(value)panel(false)
    else{show(dialog,false);document.activeElement?.blur()}
  }
  $('back').onclick=$('leave').onclick=leave
  $('start').onclick=start
  $('pause').onclick=()=>pause()
  $('camera').onclick=camera
  $('resume').onclick=()=>pause(false)
  $('restart').onclick=restart
  $('change').onclick=open
  $('mute').onclick=()=>{
    audio.setMuted(!audio.muted)
    document.getElementById('mute-checkbox').checked=audio.muted
    muteText()
  }
  window.addEventListener('resize',()=>{if(race&&!active())view.render(race,0,true,onboard)})
  function frame(dt,still){
    if(!active())return
    dt=skip?0:Math.min(dt,.25);skip=false
    acc+=dt
    const countdown=Math.ceil(race.countdown),contact=race.contact
    while(acc>=DT&&!race.finished){
      step(race,controls.input)
      acc-=DT
    }
    if(Math.ceil(race.countdown)!==countdown)sound('click',race.countdown?1:1.6)
    if(!contact&&race.contact)sound('crash',.8,.48)
    const rpm=hud(race,controls.input.gas)
    engine?.update(rpm,controls.input.gas?1:.45)
    view.render(race,dt,still,onboard)
    if(race.finished)panel(true)
  }
  return {open,pause,frame}
}
