import * as T from 'three'
import {loadPlayers,footballer,stadiumLights} from './players.js'
import {createMatch,direction,clockText,step,DT,HZ,FAMILY,LEVELS} from './match.js'
import {createPitch} from './stadium.js'
import {setupInput} from './input.js'
import {sound} from '../effects.js'

const $=id=>document.getElementById(id)
const show=(node,visible)=>node.classList.toggle('hidden',!visible)
function label(node,text){
  if(node.textContent!==text)node.textContent=text
}

function changingRoom(renderer,choose){
  const stage=new T.Scene()
  stadiumLights(stage)
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
  const canvas=$('locker').querySelector('canvas')
  const context=canvas.getContext('2d')
  const viewport=new T.Vector2()
  let figure,angle=0,desired=0,time=0,last=-1,drag
  function render(icon){
    const w=icon?176:336,h=icon?176:462
    if(renderer.getSize(viewport).x!==w||viewport.y!==h)renderer.setSize(w,h,false)
    const half=icon?.492:1.084,center=icon?1.556:1
    camera.top=half;camera.bottom=-half
    camera.right=half*w/h;camera.left=-camera.right
    camera.position.set(0,center+.17,5)
    camera.lookAt(0,center,0)
    camera.updateProjectionMatrix()
    renderer.render(stage,camera)
    if(!icon){
      context.clearRect(0,0,canvas.width,canvas.height)
      context.drawImage(renderer.domElement,0,0,canvas.width,canvas.height)
    }
  }
  function clear(){
    figure?.dispose()
    figure=drag=null
    renderer.setSize(innerWidth,innerHeight)
  }
  function select(i){
    clear()
    const squad=$('squad')
    if(!squad.children.length){
      FAMILY.forEach((p,n)=>{
        const f=footballer(p,true)
        stage.add(f.root)
        f.pose(0,0,0)
        f.root.rotation.y=Math.PI+.18
        render(true)
        const btn=document.createElement('button')
        btn.innerHTML='<img alt=""><span>'+p.name+'</span><small>'+p.year+'</small>'
        btn.querySelector('img').src=renderer.domElement.toDataURL()
        btn.onclick=()=>choose(n)
        squad.append(btn)
        f.dispose()
      })
    }
    for(const [n,btn] of [...squad.children].entries())btn.setAttribute('aria-pressed',String(n===i))
    figure=footballer(FAMILY[i],true)
    stage.add(figure.root)
    desired=angle=Math.PI+.17
    time=0;last=-1
  }
  $('turn-player').onclick=()=>{desired+=Math.PI}
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,angle}
  }
  canvas.onpointermove=e=>{
    if(drag?.id===e.pointerId)desired=drag.angle+(e.clientX-drag.x)*5/canvas.clientWidth
  }
  canvas.onlostpointercapture=()=>{drag=null}
  function draw(dt,still){
    time+=dt
    if(last>=0&&(time-last<1/25||still&&angle===desired))return
    angle=still?desired:angle+(desired-angle)*(1-Math.exp(-12*(time-last)))
    figure.root.rotation.y=angle
    figure.pose(still?0:time,0,0)
    render(false)
    last=time
  }
  return {select,draw,clear}
}

export async function setupFootball(renderer,exit,audio){
  await Promise.all([loadPlayers(),document.fonts.ready])
  let page,level=1,choice=0,m,pitch,paused=false,blocked=false,skip=false,acc=0,ready=0
  let originalRatio=renderer.getPixelRatio()
  const room=changingRoom(renderer,i=>{choice=i;room.select(i)})
  const dialog=$('fb-dialog'),score=$('fb-score'),tag=$('fb-tag'),notice=$('fb-notice')
  const carrierTag=$('fb-carrier')
  const pass=$('fb-pass'),shot=$('fb-shot'),half=score.querySelector('small'),clock=score.querySelector('time')
  const goals=score.querySelectorAll('b')
  const active=()=>page==='match-ui'&&!blocked&&!paused&&m.phase==='play'
  const input=setupInput($('fb-touch'),$('fb-stick'),pass,shot,active,()=>pitch.cursor,()=>{
    if(!page||blocked)return
    if(page==='locker')setPage('difficulty')
    else if(page==='difficulty')leave()
    else if(m.phase!=='end')setPaused(!paused)
  })
  function orientation(){
    if(!page)return
    const portrait=innerHeight>innerWidth&&(navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches)
    if(portrait!==blocked){
      blocked=portrait
      show($('fb-rotate'),blocked)
      skip=true
    }
    input.reset()
  }
  window.addEventListener('resize',orientation)
  window.addEventListener('orientationchange',orientation)
  function setPage(next){
    input.reset()
    if(page==='locker')room.clear()
    if(pitch){
      pitch.dispose()
      pitch=m=null
      renderer.setPixelRatio(originalRatio)
      renderer.setSize(innerWidth,innerHeight)
    }
    page=next
    for(const id of ['difficulty','locker','match-ui'])show($(id),page===id)
    show($('football'),!!page)
    if(page==='locker')room.select(choice)
    orientation()
  }
  function leave(){
    setPage(null)
    exit()
  }
  function start(){
    setPage('match-ui')
    originalRatio=renderer.getPixelRatio()
    renderer.setPixelRatio(Math.min(1.4,originalRatio))
    m=createMatch(choice,level)
    pitch=createPitch(renderer,m)
    skip=true
    paused=false
    acc=0
    ready=3
    show(dialog,false)
    show($('fb-pause'),true)
    document.activeElement?.blur()
    sound('slide')
  }
  function setPaused(value){
    if(!pitch||m.phase==='end')return
    paused=value
    skip=true
    input.reset()
    show(dialog,value)
    if(value)showDialog(false)
    else document.activeElement?.blur()
  }
  function showDialog(final){
    const title=final?(m.winner===null?'Ничья':m.winner===0?'Победа!':'Победа сборной'):'Пауза'
    label(dialog.querySelector('h2'),title)
    label(dialog.querySelector('p'),'Мелкие  '+m.score[0]+' : '+m.score[1]+'  Сборная · '+clockText(m))
    label($('fb-restart').querySelector('span'),final?'Реванш':'Заново')
    label($('fb-sound'),audio.muted?'Включить звук':'Выключить звук')
    show($('fb-resume'),!final)
    show($('fb-pause'),!final)
    show(dialog,true)
  }
  $('fb-sound').onclick=()=>{
    audio.setMuted(!audio.muted)
    $('mute-checkbox').checked=audio.muted
    showDialog(m.phase==='end')
  }
  for(const [i,skill] of LEVELS.entries()){
    const btn=document.createElement('button')
    btn.innerHTML='<span class="rank">'+[1,2,3,4].map(n=>'<i style="height:'+n*25+'%;opacity:'+(n<=i+1?1:.18)+'"></i>').join('')+'</span>'+skill.name+'<b>›</b>'
    btn.onclick=()=>{level=i;setPage('locker')}
    $('fb-levels').append(btn)
  }
  $('difficulty').querySelector('.fb-back').onclick=leave
  $('locker').querySelector('.fb-back').onclick=()=>setPage('difficulty')
  $('fb-rotate').querySelector('button').onclick=leave
  $('kickoff').onclick=start
  $('fb-pause').onclick=()=>setPaused(true)
  $('fb-resume').onclick=()=>setPaused(false)
  $('fb-restart').onclick=start
  $('fb-leave').onclick=leave
  $('fb-change').onclick=()=>setPage('locker')

  function placeTag(node,name,pos,below){
    label(node,name)
    node.classList.toggle('below',below)
    node.style.left=pos.x+'px'
    node.style.top=(below?pos.z:pos.top)+'px'
  }
  function playerTags(){
    const playing=m.phase==='play'
    const owner=m.ball.owner
    const other=playing&&!!owner&&owner!==m.players[0]
    show(carrierTag,other)
    const {cursor,carrier}=pitch
    // Keep the score clear. During close challenges the ball carrier has priority.
    const size=Math.min(16,Math.max(10,innerHeight*.02))
    const margin=.135*innerHeight+2.3*size
    let below=cursor.top<margin,visible=playing
    if(other){
      const carrierBelow=carrier.top<margin
      carrierTag.classList.toggle('rival',owner.team===1)
      placeTag(carrierTag,owner.name,carrier,carrierBelow)
      if(Math.abs(cursor.x-carrier.x)<8*size){
        const y=carrierBelow?carrier.z+2*size:carrier.top-1.2*size
        if(Math.abs(cursor.top-1.2*size-y)<2.6*size)below=true
        if(below&&Math.abs(cursor.z+2*size-y)<2.6*size)visible=false
      }
    }
    show(tag,visible)
    if(visible)placeTag(tag,m.call?'Я открыт!':m.players[0].name,cursor,below)
  }

  function hud(){
    const rest=m.phase==='break',goal=m.phase==='goal',own=m.ball.owner===m.players[0]
    const waiting=m.phase==='restart'
    label(goals[0],String(m.score[0]))
    label(goals[1],String(m.score[1]))
    label(clock,clockText(m))
    label(half,rest?'Перерыв':m.half+'-й тайм')
    label($('fb-direction'),direction(m)>0?'Атака →':'← Атака')
    show($('fb-direction'),!rest)
    show($('fb-touch'),m.phase==='play')
    $('fb-keys').hidden=m.phase!=='play'
    label(pass.querySelector('span'),own?'Пас':'Попросить')
    label(shot.querySelector('span'),own?'Удар':'Отбор')
    shot.classList.toggle('cooling',!own&&m.cooldown>0)
    pass.classList.toggle('calling',m.call>0)
    playerTags()
    show(notice,goal||rest||waiting||ready>0)
    notice.classList.toggle('starting',ready>0)
    if(ready>0){
      label(notice.firstElementChild,'Старт через '+Math.ceil(ready))
      label(notice.lastElementChild,'Двигайся, чтобы начать')
    }else if(goal||rest||waiting){
      notice.classList.toggle('interval',rest)
      label(notice.firstElementChild,rest?'Перерыв · '+Math.ceil(m.wait/HZ)+' с':goal?'Гол!':m.restart)
      label(notice.lastElementChild,rest?'После перерыва атакуем влево':
        goal?m.lastGoal.player+(m.lastGoal.own?' · Автогол':''):m.ball.owner.name)
    }
  }
  function frame(dt,still){
    if(blocked)return
    if(page==='locker'){room.draw(dt,still);return}
    if(!pitch)return
    if(!paused&&m.phase!=='end'){
      const controls=input.sample(),event=m.event
      if(controls.x||controls.z||controls.pass||controls.shot)ready=0
      if(!skip){
        const delta=Math.min(dt,1)
        acc+=Math.max(0,delta-ready)
        ready=Math.max(0,ready-delta)
      }
      skip=false
      while(acc>=DT&&m.phase!=='end'){
        step(m,controls)
        controls.shot=controls.pass=false
        acc-=DT
      }
      if(m.event!==event){
        sound(({pass:'land',shot:'crash',tackle:'land',goal:'pickup',save:'jump',post:'crash',end:'pickup',break:'slide',kickoff:'slide'})[m.action]||'click')
        if(m.phase!=='play')input.reset()
        if(m.phase==='end')showDialog(true)
      }
    }
    pitch.draw(still,dt)
    hud()
  }
  return {frame,pause:()=>setPaused(true),open:()=>setPage('difficulty')}
}
