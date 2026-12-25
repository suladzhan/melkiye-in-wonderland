import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {loadFigures,boxerFigure} from './figure.js'
import {actor} from './poses.js'
import {loadArena,createRing} from './ring.js'
import {createBout,step,skip,canSkip,clock,DT,HZ,ROUND,ROUNDS,REST,LEVELS} from './rules.js'
import {FIGHTERS,RIVALS,TYPES} from './roster.js'
import {setupInput} from './input.js'
import {ringAudio} from './audio.js'

const $=id=>document.getElementById(id)
const show=(node,visible)=>node.classList.toggle('hidden',!visible)
const label=(node,text)=>{if(node.textContent!==text)node.textContent=text}
const total=f=>f.score.reduce((a,b)=>a+b,0)

// One small stage renders every portrait and the turning figure in the menus.
function showroom(renderer,shine){
  const stage=new T.Scene()
  const key=new T.DirectionalLight(0xfff0dc,2.5),rim=new T.DirectionalLight(0xffc56b,2.4),cool=new T.DirectionalLight(0x86b4ff,1.8)
  key.position.set(-3,5,5);rim.position.set(4,4,-4);cool.position.set(-4,3,-4)
  stage.add(key,rim,cool,new T.HemisphereLight(0xe3efff,0xb98d78,1.15))
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,12),size=new T.Vector2(),photos=new Map()
  let current,canvas,context,angle=0,desired=0,time=0,last=-1,drag,routine=[]
  function render(w,h,half,center){
    if(renderer.getSize(size).x!==w||size.y!==h)renderer.setSize(w,h,false)
    camera.top=half;camera.bottom=-half;camera.right=half*w/h;camera.left=-camera.right
    camera.position.set(0,center+.35,6);camera.lookAt(0,center,0)
    camera.updateProjectionMatrix()
    renderer.render(stage,camera)
  }
  function build(data){
    const f=boxerFigure(data)
    shine(f)
    const a=actor(f,data.build==='Kid'?1.08:1)
    stage.add(f.root)
    return {f,a}
  }
  function photo(data){
    if(photos.has(data.name))return photos.get(data.name)
    if(current)current.f.root.visible=false
    const {f,a}=build(data)
    a.update(.016,{x:0,z:0,fx:.22,fz:1,pose:'stance',snap:true,adjust:P=>{P[16]-=.34;P[24]-=.34;P[15]-=.06;P[23]+=.06}})
    render(192,192,.42,data.build==='Kid'?1.66:1.68)
    const src=renderer.domElement.toDataURL()
    f.dispose()
    if(current)current.f.root.visible=true
    renderer.setSize(innerWidth,innerHeight)
    photos.set(data.name,src)
    return src
  }
  function clear(){
    current?.f.dispose()
    current=drag=null
    renderer.setSize(innerWidth,innerHeight)
  }
  function present(data,node){
    clear()
    canvas=node;context=canvas.getContext('2d')
    current=build(data)
    current.a.reset()
    angle=desired=.3;time=0;last=-1
    routine=data.type==='kicker'||data.head!==undefined?['jab','cross','high']:['jab','cross','hook','upper']
    canvas.onpointerdown=e=>{
      if(!e.isPrimary)return
      canvas.setPointerCapture(e.pointerId)
      drag={id:e.pointerId,x:e.clientX,angle:desired}
    }
    canvas.onpointermove=e=>{if(drag?.id===e.pointerId)desired=drag.angle+(e.clientX-drag.x)*6/canvas.clientWidth}
    canvas.onlostpointercapture=()=>{drag=null}
  }
  function draw(dt,still){
    if(!current)return
    time+=dt
    if(last>=0&&time-last<1/40)return
    const passed=last<0?.016:Math.min(.05,time-last)
    last=time
    angle+=(desired-angle)*(still?1:1-Math.exp(-10*passed))
    const cycle=time%5.4,n=Math.floor((cycle-2.4)/.5)
    const move=!still&&cycle>2.4&&routine[n]?{id:routine[n],t:((cycle-2.4)/.5-n)*2}:null
    current.a.update(still?0:passed,{x:0,z:0,fx:Math.sin(angle),fz:Math.cos(angle),turn:60,pose:'stance',move})
    render(384,528,1.14,1.03)
    context.clearRect(0,0,canvas.width,canvas.height)
    context.drawImage(renderer.domElement,0,0,canvas.width,canvas.height)
  }
  return {photo,present,draw,clear,turn(){desired+=Math.PI}}
}

export async function setupBoxing(renderer,exit,audio,save){
  await Promise.all([loadFigures(),loadArena(),document.fonts.ready])
  const pmrem=new T.PMREMGenerator(renderer)
  const studio=pmrem.fromScene(new RoomEnvironment(),.04).texture
  pmrem.dispose()
  // Only leather reflects the studio, so skin and cloth keep the ring lighting.
  const shine=f=>f.gloves.forEach(g=>g.traverse(n=>{
    if(n.name.startsWith('Leather')){n.material.envMap=studio;n.material.envMapIntensity=.62}
  }))
  const room=showroom(renderer,shine),noise=ringAudio(audio)
  let page=null,level=1,choice=0,foe=0,m,ring,paused=false,blocked=false,skipFrame=false,acc=0,slow=[0,0]
  let ratio=renderer.getPixelRatio(),warned=false,toast=0,sting=0
  const ui=$('bx-fight'),dialog=$('bx-dialog'),notice=$('bx-notice'),intro=$('bx-intro'),rest=$('bx-rest'),count=$('bx-count'),result=$('bx-result')
  const sides=[...document.querySelectorAll('#bx-hud .bx-side')].map(n=>({
    name:n.querySelector('span'),face:n.querySelector('img'),hp:n.querySelector('.hp i'),lag:n.querySelector('.hp b'),
    energy:n.querySelector('.energy i'),falls:n.querySelector('small')}))
  const beaten=new Set((save.getItem('boxing_beaten')||'').split('|').filter(Boolean))

  const input=setupInput({surface:$('bx-touch'),stick:$('bx-stick'),actions:$('bx-actions'),rise:$('bx-rise'),
    active:()=>page==='bx-fight'&&!paused&&!blocked&&m.phase==='fight',
    down:()=>page==='bx-fight'&&!paused&&!blocked&&m.phase==='down'&&!!m.fighters[0].down,
    skip:()=>page==='bx-fight'&&!paused&&!blocked&&canSkip(m)&&(jump(),true),
    pause:()=>{
      if(!page||blocked)return
      if(page==='bx-levels')leave()
      else if(page==='bx-locker')setPage('bx-levels')
      else if(page==='bx-rivals')setPage('bx-locker')
      else if(m.phase!=='result')setPaused(!paused)
    }})
  function orientation(){
    if(!page)return
    const portrait=innerHeight>innerWidth&&(navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches)
    if(portrait!==blocked){
      blocked=portrait
      show($('bx-rotate'),blocked)
      noise.pause(blocked||paused)
      skipFrame=true
    }
    input.reset()
  }
  window.addEventListener('resize',orientation)
  window.addEventListener('orientationchange',orientation)

  function setPage(next){
    input.reset()
    room.clear()
    if(ring){
      ring.dispose();noise.stop()
      ring=m=null
      renderer.shadowMap.enabled=false
      renderer.setPixelRatio(ratio)
      renderer.setSize(innerWidth,innerHeight)
    }
    page=next
    for(const id of ['bx-levels','bx-locker','bx-rivals','bx-fight'])show($(id),page===id)
    show($('boxing'),!!page)
    if(page==='bx-locker')pickFighter(choice)
    if(page==='bx-rivals'){listRivals();pickRival(foe)}
    orientation()
  }
  function leave(){setPage(null);exit()}

  // ----------------------------------------------------------------- menus
  LEVELS.forEach((skill,i)=>{
    const btn=document.createElement('button')
    btn.innerHTML='<span class="rank">'+[1,2,3,4].map(n=>`<i style="height:${n*25}%;opacity:${n<=i+1?1:.18}"></i>`).join('')+'</span>'+
      `<span>${skill.name}<small>${RIVALS[i].map(r=>r.name.split(' ').at(-1)).join(' · ')}</small></span><b>›</b>`
    btn.onclick=()=>{if(level!==i)foe=0;level=i;setPage('bx-locker')}
    $('bx-levels-list').append(btn)
  })
  function pickFighter(i){
    choice=i
    const list=$('bx-squad')
    if(!list.children.length)FIGHTERS.forEach((p,n)=>{
      const btn=document.createElement('button')
      btn.innerHTML=`<img alt=""><span>${p.name}</span><small>${p.style}</small>`
      btn.querySelector('img').src=room.photo(p)
      btn.onclick=()=>pickFighter(n)
      list.append(btn)
    })
    ;[...list.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
    room.present(FIGHTERS[i],$('bx-locker').querySelector('canvas'))
  }
  function listRivals(){
    const list=$('bx-foes')
    list.replaceChildren(...RIVALS[level].map((p,n)=>{
      const btn=document.createElement('button')
      btn.innerHTML=`<img alt=""><span>${p.name}</span><small>${p.nick}</small>${beaten.has(p.name)?'<em aria-label="Побеждён">★</em>':''}`
      btn.querySelector('img').src=room.photo(p)
      btn.onclick=()=>pickRival(n)
      return btn
    }))
    label($('bx-rivals').querySelector('h3'),'Соперник · '+LEVELS[level].name)
  }
  function pickRival(i){
    foe=i
    const p=RIVALS[level][i]
    ;[...$('bx-foes').children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
    $('bx-traits').innerHTML=`<b>${TYPES[p.type]}</b>`+[['Сила',p.power],['Скорость',p.speed],['Защита',p.guard]]
      .map(([t,v])=>`<span>${t}<i><u style="width:${v*10}%"></u></i></span>`).join('')
    room.present(p,$('bx-rivals').querySelector('canvas'))
  }

  // ------------------------------------------------------------------ bout
  function start(){
    const faces=[room.photo(FIGHTERS[choice]),room.photo(RIVALS[level][foe])]
    setPage('bx-fight')
    ratio=renderer.getPixelRatio()
    renderer.setPixelRatio(Math.min(1.4,ratio))
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    m=createBout(choice,level,foe)
    ring=createRing(renderer,m,faces)
    ring.figures.slice(0,2).forEach(shine)
    m.fighters.forEach((f,i)=>{sides[i].face.src=faces[i];label(sides[i].name,f.name);sides[i].lag.style.width='100%'})
    paused=false;skipFrame=true;acc=0;warned=false;toast=0;slow=[0,0]
    for(const n of [dialog,rest,count,result,notice])show(n,false)
    noise.start()
    noise.event({type:'walk',who:1},m)
    document.activeElement?.blur()
    orientation()
  }
  function jump(){
    skip(m)
    input.reset()
    drain()
  }
  function setPaused(value){
    if(!ring||m.phase==='result')return
    paused=value
    skipFrame=true
    input.reset()
    noise.pause(value||blocked)
    show(dialog,value)
    if(value){
      label(dialog.querySelector('p'),`${m.fighters[0].name} — ${m.fighters[1].name} · раунд ${m.round} · ${clock(m)}`)
      label($('bx-sound'),audio.muted?'Включить звук':'Выключить звук')
    }else document.activeElement?.blur()
  }
  $('bx-sound').onclick=()=>{
    audio.setMuted(!audio.muted)
    $('mute-checkbox').checked=audio.muted
    label($('bx-sound'),audio.muted?'Включить звук':'Выключить звук')
  }
  $('bx-levels').querySelector('.fb-back').onclick=leave
  $('bx-locker').querySelector('.fb-back').onclick=()=>setPage('bx-levels')
  $('bx-rivals').querySelector('.fb-back').onclick=()=>setPage('bx-locker')
  $('bx-rotate').querySelector('button').onclick=leave
  $('bx-turn').onclick=$('bx-turn-foe').onclick=()=>room.turn()
  $('bx-next').onclick=()=>setPage('bx-rivals')
  $('bx-start').onclick=start
  $('bx-pause').onclick=()=>setPaused(true)
  $('bx-resume').onclick=()=>setPaused(false)
  $('bx-restart').onclick=$('bx-rematch').onclick=start
  $('bx-change').onclick=$('bx-other').onclick=()=>setPage('bx-rivals')
  $('bx-leave').onclick=$('bx-exit').onclick=leave
  $('bx-skip').onclick=$('bx-continue').onclick=()=>{if(canSkip(m))jump()}

  function flash(title,sub='',time=1.1,kind=''){
    label(notice.firstElementChild,title);label(notice.lastElementChild,sub)
    notice.className=kind
    toast=time
    notice.style.animation='none';void notice.offsetWidth;notice.style.animation=''
  }
  const advice=()=>{
    const [a,b]=m.fighters.map(f=>f.stats)
    if(a.blocked<4)return 'Замах соперника виден заранее. Успевай поднять блок.'
    if(a.thrown>12&&a.landed/a.thrown<.38)return 'Много ударов мимо. Подойди на шаг ближе.'
    if(a.perfect<2)return 'Подними блок прямо перед ударом и сразу бей. Ответ будет сильнее.'
    if(a.kicks<3)return 'Бей не только руками, но и ногами. Удар по ноге замедляет соперника.'
    if(m.fighters[0].legs>.3)return 'Береги ноги. От удара по ноге спасает шаг назад.'
    return b.landed>a.landed?'Чередуй руки и ноги. Повторы соперник угадывает.':'Отличный раунд. Продолжай сериями!'
  }
  function table(){
    const own=m.cards.map(c=>c.map(j=>j[0]).sort()[1]),his=m.cards.map(c=>c.map(j=>j[1]).sort()[1])
    const row=(name,list,cls)=>`<tr class="${cls}"><th>${name}</th>${Array.from({length:ROUNDS},(_,i)=>`<td>${list[i]??''}</td>`).join('')}<td>${list.reduce((a,b)=>a+b,0)}</td></tr>`
    return `<table><tr><th></th>${Array.from({length:ROUNDS},(_,i)=>`<td>${i+1}</td>`).join('')}<td>Σ</td></tr>${row(m.fighters[0].name,own,'red')}${row(m.fighters[1].name.split(' ').at(-1),his,'blue')}</table>`
  }
  const compare=list=>'<div class="bx-stats">'+list.map(([t,a,b])=>`<b>${a}</b><span>${t}</span><b>${b}</b>`).join('')+'</div>'
  function showRest(){
    const [a,b]=m.fighters
    $('bx-rest-body').innerHTML=table()+compare([['Точные удары',a.stats.landed,b.stats.landed],['Кики',a.stats.kicks,b.stats.kicks],['Нокдауны',b.falls,a.falls]])
    label($('bx-advice'),advice())
  }
  function showResult(){
    const [a,b]=m.fighters,win=m.winner===0
    if(win&&!beaten.has(b.name)){beaten.add(b.name);save.setItem('boxing_beaten',[...beaten].join('|'))}
    const early=m.method!=='Решение судей'
    label(result.querySelector('h2'),m.winner===null?'Ничья!':win?'Победа!':'Поражение')
    label(result.querySelector('p'),early?`${m.method==='ТКО'?'Технический нокаут':'Нокаут'} · раунд ${m.round} · ${clock(m)}`:
      m.verdict+' · '+a.score.map((v,j)=>v+':'+b.score[j]).join(', '))
    $('bx-result-body').innerHTML=(m.cards.length?table():'')+compare([['Точные удары',a.stats.landed,b.stats.landed],['Сильные',a.stats.power,b.stats.power],
      ['Кики',a.stats.kicks,b.stats.kicks],['Защита',a.stats.blocked+a.stats.evaded,b.stats.blocked+b.stats.evaded],['Нокдауны',b.falls,a.falls]])
    result.classList.toggle('won',win)
    show(result,true)
  }
  function drain(){
    for(const e of m.events){
      ring.event(e)
      noise.event(e,m)
      if(['bell','rest','down','stop','result','up'].includes(e.type))input.reset()
      if(e.type==='bell'){flash('Раунд '+m.round,m.round===ROUNDS?'Последний раунд':'Приготовься',2,'round');warned=false}
      if(e.type==='fight')flash('Бой!','',.8,'go')
      if(e.type==='block'&&e.perfect)flash('Отличный блок!','Бей в ответ',.8,'good')
      if(e.type==='hit'&&e.counter&&e.by===0)flash('Контрудар!','',.8,'good')
      if(e.who===0&&(e.type==='hit'||e.type==='block'))sting=e.type==='hit'?Math.min(.85,.4+e.damage*.07):.16
      if(e.type==='break')flash(e.who===0?'Блок пробит!':'Защита пробита!','',.9,e.who===0?'bad':'good')
      if(e.type==='down')flash('Нокдаун!',e.who===0?'':m.fighters[1].name,1.6,e.who===0?'bad':'good')
      if(e.type==='gong'&&m.round<=ROUNDS)flash('Гонг!','',1)
      if(e.type==='stop')flash(e.method==='Нокаут'?'Нокаут!':e.method==='ТКО'?'Технический нокаут!':'Решение судей','',e.method==='Решение судей'?2.4:4,e.winner===0?'good':'')
      if(e.type==='rest')showRest()
      if(e.type==='result')showResult()
    }
    m.events.length=0
  }
  function hud(dt){
    const p=m.phase,[a,b]=m.fighters
    const fighting=['bell','fight','down','up'].includes(p)
    show($('bx-hud'),fighting||p==='stop')
    m.fighters.forEach((f,i)=>{
      const s=sides[i],hp=Math.max(0,f.hp/f.maxHp*100)
      s.hp.style.width=hp+'%'
      const lag=parseFloat(s.lag.style.width)||0
      s.lag.style.width=(lag>hp?Math.max(hp,lag-dt*34):hp)+'%'
      s.hp.parentNode.classList.toggle('low',hp<28)
      s.energy.style.width=f.stamina+'%'
      s.energy.parentNode.classList.toggle('low',f.stamina<25)
      label(s.falls,'●'.repeat(Math.min(3,f.downs)))
    })
    label($('bx-clock'),clock(m));label($('bx-round'),'Раунд '+m.round+' / '+ROUNDS)
    const left=ROUND-m.ticks
    $('bx-clock').classList.toggle('last',p==='fight'&&left<=10*HZ)
    if(p==='fight'&&!warned&&left<=10*HZ){warned=true;noise.event({type:'last'},m)}
    show($('bx-touch'),['bell','fight','up','down'].includes(p))
    show($('bx-stick'),p==='bell'||p==='fight');show($('bx-actions'),p==='bell'||p==='fight')
    show($('bx-keys'),p==='bell'||p==='fight'&&m.round===1&&m.ticks<16*HZ)
    show($('bx-pause'),p!=='result')
    ui.style.setProperty('--hurt',String(p==='fight'?Math.max(sting,Math.max(0,(.42-a.hp/a.maxHp)*1.9)+Math.min(.5,a.stun)):p==='down'&&a.down?.55:0))
    // Introductions
    const who=(p==='walk'||p==='present')?m.who:null
    show(intro,who!==null)
    show($('bx-skip'),['walk','present','touch'].includes(p))
    if(who!==null){
      const d=m.fighters[who].data
      intro.classList.toggle('blue',who===1)
      label(intro.querySelector('small'),who?'Синий угол':'Красный угол')
      label(intro.querySelector('strong'),d.name)
      label(intro.querySelector('span'),who?`${d.nick} · ${TYPES[d.type]}`:`${d.style} · ${d.year} г. р.`)
      intro.classList.toggle('big',p==='present')
    }
    // Count over a fallen fighter
    show(count,p==='down'&&(m.count>0||!!a.down))
    if(p==='down'){
      if(m.count)toast=0
      label(count.querySelector('strong'),String(m.count))
      count.querySelector('strong').style.visibility=m.count?'':'hidden'
      count.classList.toggle('rival',!a.down) // The number stays clear of the winner.
      show($('bx-rise'),!!a.down);show(count.querySelector('.meter'),!!a.down)
      count.querySelector('.meter i').style.width=m.effort+'%'
      show(count.querySelector('span'),!a.down)
      label(count.querySelector('span'),b.name+(m.count>=b.down?.up-2?' поднимается…':' на настиле'))
    }
    show(rest,p==='rest')
    if(p==='rest')label($('bx-rest-title'),'Перерыв · '+Math.ceil(m.wait/HZ)+' с')
    toast-=dt;sting=Math.max(0,sting-dt*2.6)
    show(notice,toast>0)
  }
  // Drop resolution on slow phones instead of dropping frames.
  function adapt(dt){
    slow[0]+=dt
    if(++slow[1]<70)return
    const avg=slow[0]/slow[1],now=renderer.getPixelRatio()
    const next=T.MathUtils.clamp(now+(avg>.034?-.2:avg<.0175?.1:0),.7,Math.min(1.4,ratio))
    if(Math.abs(next-now)>.04)renderer.setPixelRatio(next)
    slow=[0,0]
  }
  function frame(dt,still){
    if(blocked)return
    if(page==='bx-locker'||page==='bx-rivals'){room.draw(dt,still);return}
    if(!ring)return
    if(paused){ring.draw(0,still);return}
    const delta=skipFrame?0:Math.min(dt,.25)
    skipFrame=false
    acc+=delta
    const raw=input.sample(),[y,x]=ring.steer(raw.x,raw.y)
    const controls={...raw,x,y}
    let used=false
    while(acc>=DT){
      step(m,controls)
      if(!used){input.used();controls.attack=null;controls.effort=0;used=true}
      acc-=DT
      if(m.events.length)drain()
    }
    ring.draw(Math.min(delta,.05),still)
    noise.frame(delta,m)
    hud(delta)
    if(delta)adapt(dt)
  }
  return {frame,pause:()=>setPaused(true),open:()=>setPage('bx-levels')}
}
