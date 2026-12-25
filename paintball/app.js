import * as T from 'three'
import {loadKit,paintballer} from './figure.js'
import {createView} from './view.js'
import {createMatch,step,assist,alive,visible,left,clock,accuracy,table,FAMILY,LEVELS,ROUNDS,DT,HZ,AMMO} from './rules.js'
import {MAPS,WIDTH,DEPTH} from './maps.js'
import {setupInput} from './input.js'
import {matchAudio} from './audio.js'

const pictures=import.meta.glob('../assets/paintball/*.webp',{eager:true,query:'?url',import:'default'})
const $=id=>document.getElementById(id)
const show=(node,on)=>node.classList.toggle('hidden',!on)
const label=(node,text)=>{if(node.textContent!==text)node.textContent=text}
const SIDES=['Синие','Оранжевые'], HUNT=[4,7,30,40]

// A small stage for the portraits and the turning figure of the menu.
function showroom(renderer){
  const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,12),size=new T.Vector2(),photos=new Map()
  const key=new T.DirectionalLight(0xfff0dc,2.4),rim=new T.DirectionalLight(0xffe0a0,2),cool=new T.DirectionalLight(0x9fd0ff,1.6)
  key.position.set(-3,5,5);rim.position.set(4,4,-4);cool.position.set(-4,3,-4)
  stage.add(key,rim,cool,new T.HemisphereLight(0xeaf4ff,0xb9a58c,1.3))
  let current,canvas,context,angle=0,desired=0,time=0,last=-1,drag
  function render(w,h,half,center){
    if(renderer.getSize(size).x!==w||size.y!==h)renderer.setSize(w,h,false)
    camera.top=half;camera.bottom=-half;camera.right=half*w/h;camera.left=-camera.right
    camera.position.set(0,center+.3,6);camera.lookAt(0,center,0)
    camera.updateProjectionMatrix()
    renderer.render(stage,camera)
  }
  const still={vx:0,vz:0,yaw:0,pitch:0,low:0,up:0}
  function photo(p,team=0){
    const id=p.name+team
    if(photos.has(id))return photos.get(id)
    if(current)current.root.visible=false
    const f=paintballer(p,team,true)
    f.root.rotation.y=Math.PI+.3
    f.update(.4,{...still,yaw:f.root.rotation.y,low:0,up:0},true)
    f.marker.visible=false
    stage.add(f.root)
    render(160,160,.37*f.scale,1.52*f.scale)
    const src=renderer.domElement.toDataURL()
    f.dispose()
    if(current)current.root.visible=true
    renderer.setSize(innerWidth,innerHeight)
    photos.set(id,src)
    return src
  }
  function clear(){
    current?.dispose()
    current=drag=null
    renderer.setSize(innerWidth,innerHeight)
  }
  function present(p,node){
    clear()
    canvas=node;context=canvas.getContext('2d')
    current=paintballer(p,0,true)
    stage.add(current.root)
    angle=desired=.45;time=0;last=-1
    canvas.onpointerdown=e=>{if(e.isPrimary){canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,angle:desired}}}
    canvas.onpointermove=e=>{if(drag?.id===e.pointerId)desired=drag.angle+(e.clientX-drag.x)*6/canvas.clientWidth}
    canvas.onlostpointercapture=()=>{drag=null}
  }
  function draw(dt,calm){
    if(!current)return
    time+=dt
    if(last>=0&&time-last<1/40)return
    const passed=last<0?.4:Math.min(.05,time-last)
    last=time
    angle+=(desired-angle)*(calm?1:1-Math.exp(-10*passed))
    // Aim, crouch, then greet.
    const t=time%7.5,low=!calm&&t>2.4&&t<3.9?1:0,up=!calm&&t>5?1:0
    current.root.rotation.y=Math.PI+angle
    current.update(passed,{...still,yaw:current.root.rotation.y,low,up},calm)
    render(384,528,1.13,.98)
    context.clearRect(0,0,canvas.width,canvas.height)
    context.drawImage(renderer.domElement,0,0,canvas.width,canvas.height)
  }
  return {photo,present,draw,clear,turn(){desired+=Math.PI}}
}

export async function setupPaintball(renderer,exit,audio,save){
  await Promise.all([loadKit(),document.fonts.ready])
  const room=showroom(renderer),noise=matchAudio()
  let page=null,level=1,choice=0,map=0,m,view,paused=false,blocked=false,loading=false,skipFrame=false,acc=0,slow=[0,0]
  let ratio=renderer.getPixelRatio(),toast=0,fast=false,alone=0,hud_=0,seenAt=[],run=0
  const ui=$('pb-match'),dialog=$('pb-dialog'),notice=$('pb-notice'),result=$('pb-result'),feed=$('pb-feed'),paint=$('pb-paint'),cross=$('pb-cross'),hint=$('pb-hint')
  const won=new Set((save.getItem('paintball_won')||'').split('|').filter(Boolean))
  let first=save.getItem('paintball_view')==='first'

  const playing=()=>page==='pb-match'&&!!view&&!paused&&!blocked&&!loading&&m.phase!=='end'
  const input=setupInput({surface:$('pb-touch'),stick:$('pb-stick'),actions:$('pb-actions'),active:playing,camera:()=>switchView(),
    skip:()=>false,
    pause:()=>{
      if(!page||blocked||loading)return
      if(page==='pb-levels')leave()
      else if(page==='pb-squad')setPage('pb-levels')
      else if(page==='pb-maps')setPage('pb-squad')
      else if(m.phase!=='end')setPaused(!paused)
    }})
  function orientation(){
    if(!page)return
    const portrait=innerHeight>innerWidth&&(navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches)
    if(portrait!==blocked){blocked=portrait;show($('pb-rotate'),blocked);skipFrame=true}
    input.reset()
  }
  window.addEventListener('resize',orientation)
  window.addEventListener('orientationchange',orientation)
  function closeMatch(){
    if(!view)return
    view.dispose()
    view=m=null
    renderer.shadowMap.enabled=false
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth,innerHeight)
  }
  function setPage(next){
    run++;loading=false
    input.reset();input.release();room.clear();closeMatch()
    page=next
    for(const id of ['pb-levels','pb-squad','pb-maps','pb-match'])show($(id),page===id)
    show($('paintball'),!!page)
    if(page==='pb-squad')pickPlayer(choice)
    if(page==='pb-maps')listMaps()
    orientation()
  }
  function leave(){setPage(null);exit()}

  // ----------------------------------------------------------------- menus
  LEVELS.forEach((skill,i)=>{
    const btn=document.createElement('button')
    btn.innerHTML='<span class="rank">'+[1,2,3,4].map(n=>`<i style="height:${n*25}%;opacity:${n<=i+1?1:.18}"></i>`).join('')+'</span>'+
      `<span>${skill.name}<small>${skill.note}</small></span><b>›</b>`
    btn.onclick=()=>{level=i;setPage('pb-squad')}
    $('pb-levels-list').append(btn)
  })
  function pickPlayer(i){
    choice=i
    const list=$('pb-kids')
    if(!list.children.length)FAMILY.forEach((p,n)=>{
      const btn=document.createElement('button')
      btn.innerHTML=`<img alt=""><span>${p.name}</span><small>${p.year}</small>`
      btn.querySelector('img').src=room.photo(p)
      btn.onclick=()=>pickPlayer(n)
      list.append(btn)
    })
    ;[...list.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
    room.present(FAMILY[i],$('pb-squad').querySelector('canvas'))
  }
  function listMaps(){
    label($('pb-maps').querySelector('h3'),'Выбери место · '+LEVELS[level].name)
    $('pb-maps-list').replaceChildren(...MAPS.map((place,i)=>{
      const btn=document.createElement('button')
      btn.innerHTML=`<img src="${pictures['../assets/paintball/'+place.id+'.webp']||''}" alt=""><span>${place.name}</span>${won.has(level+':'+i)?'<em aria-label="Победа">★</em>':''}`
      btn.onclick=()=>{map=i;start()}
      return btn
    }))
  }

  // ----------------------------------------------------------------- match
  async function start(){
    setPage('pb-match')
    const mine=run
    loading=true
    ui.classList.remove('over')
    for(const n of [dialog,result,notice,hint])show(n,false)
    show($('pb-loading'),true);show($('pb-play'),false)
    label($('pb-loading').querySelector('strong'),MAPS[map].name)
    ratio=renderer.getPixelRatio()
    try{
      await new Promise(done=>setTimeout(done,40)) // Let the loading screen appear.
      const match=createMatch(choice,level,map)
      const faces=match.players.map(p=>room.photo(p,p.team))
      renderer.setPixelRatio(Math.min(1.4,ratio))
      const next=await createView(renderer,match,{first,still:matchMedia('(prefers-reduced-motion: reduce)').matches})
      if(mine!==run){next.dispose();renderer.setPixelRatio(ratio);renderer.shadowMap.enabled=false;return}
      m=match;view=next;m.faces=faces
      renderer.compile(view.scene,view.camera)
    }catch(error){
      console.error(error)
      if(mine===run){setPage('pb-maps');label($('pb-maps').querySelector('p'),'Не получилось открыть поле. Проверь интернет и попробуй ещё раз.')}
      return
    }
    label($('pb-maps').querySelector('p'),'')
    buildHud()
    input.reset()
    input.aim(m.players[0].yaw,0)
    paused=fast=false;skipFrame=true;acc=0;toast=0;alone=0;slow=[0,0];seenAt=[]
    feed.replaceChildren();paint.replaceChildren()
    loading=false
    show($('pb-loading'),false);show($('pb-play'),true)
    flash('Раунд 1','Выбейте всю команду соперников',2.4,'round')
    document.activeElement?.blur()
    orientation()
  }
  function switchView(){
    if(!view)return
    first=!first
    view.first=first
    save.setItem('paintball_view',first?'first':'third')
    $('pb-camera').setAttribute('aria-pressed',String(first))
    flash(first?'От первого лица':'От третьего лица','',.9,'small')
  }
  function setPaused(value){
    if(!view||m.phase==='end'||loading)return
    paused=value;skipFrame=true
    const {yaw,pitch}=input.state
    input.reset();input.aim(yaw,pitch)
    if(value){
      input.release()
      label(dialog.querySelector('p'),`${MAPS[map].name} · раунд ${m.round} из ${ROUNDS} · ${m.score[0]} : ${m.score[1]}`)
      label($('pb-sound'),audio.muted?'Включить звук':'Выключить звук')
      label($('pb-look'),first?'Вид от третьего лица':'Вид от первого лица')
    }else document.activeElement?.blur()
    show(dialog,value)
  }
  $('pb-sound').onclick=()=>{
    audio.setMuted(!audio.muted)
    $('mute-checkbox').checked=audio.muted
    label($('pb-sound'),audio.muted?'Включить звук':'Выключить звук')
  }
  $('pb-look').onclick=()=>{switchView();label($('pb-look'),first?'Вид от третьего лица':'Вид от первого лица')}
  $('pb-levels').querySelector('.fb-back').onclick=leave
  $('pb-squad').querySelector('.fb-back').onclick=()=>setPage('pb-levels')
  $('pb-maps').querySelector('.fb-back').onclick=()=>setPage('pb-squad')
  $('pb-rotate').querySelector('button').onclick=leave
  $('pb-turn').onclick=()=>room.turn()
  $('pb-next').onclick=()=>setPage('pb-maps')
  $('pb-pause').onclick=()=>setPaused(true)
  $('pb-camera').onclick=()=>{switchView();$('pb-camera').blur()}
  $('pb-resume').onclick=()=>setPaused(false)
  $('pb-restart').onclick=$('pb-again').onclick=start
  $('pb-change').onclick=$('pb-other').onclick=()=>setPage('pb-maps')
  $('pb-leave').onclick=$('pb-exit').onclick=leave
  $('pb-fast').onclick=()=>{fast=!fast;$('pb-fast').setAttribute('aria-pressed',String(fast));$('pb-fast').blur()}

  function flash(title,sub='',time=1.1,kind=''){
    label(notice.firstElementChild,title);label(notice.lastElementChild,sub)
    notice.className=kind
    toast=time
    notice.style.animation='none';void notice.offsetWidth;notice.style.animation=''
  }
  const plan=document.createElement('canvas')
  function buildHud(){
    for(const team of [0,1]){
      const box=ui.querySelector(team?'.pb-team.orange':'.pb-team.blue')
      box.querySelector('div').replaceChildren(...m.players.filter(p=>p.team===team).map(p=>{
        const i=document.createElement('i')
        i.style.backgroundImage=`url(${m.faces[p.i]})`;i.dataset.who=p.i
        return i
      }))
    }
    $('pb-rounds').replaceChildren(...Array.from({length:ROUNDS},()=>document.createElement('i')))
    $('pb-drops').replaceChildren(...Array.from({length:m.players[0].full},()=>document.createElement('i')))
    $('pb-camera').setAttribute('aria-pressed',String(first))
    // The plan of the field is drawn once, the children move over it.
    const c=plan.getContext('2d'),k=4
    plan.width=WIDTH*k;plan.height=DEPTH*k
    c.fillStyle='#0d2a4ad9';c.beginPath();c.roundRect(0,0,plan.width,plan.height,22);c.fill()
    c.fillStyle='#2f80ff55';c.fillRect(0,12,14,plan.height-24);c.fillStyle='#ff842066';c.fillRect(plan.width-14,12,14,plan.height-24)
    c.fillStyle='#ffffff80'
    for(const o of view.field.world.shapes){
      if(o.y0>1||o.k==='box'&&o.y0>0)continue
      c.save();c.translate((o.x+WIDTH/2)*k,(o.z+DEPTH/2)*k);c.rotate(-o.turn)
      c.beginPath()
      if(o.r)c.arc(0,0,Math.max(.7,o.r)*k,0,7);else c.rect(-o.w/2*k,-o.d/2*k,o.w*k,o.d*k)
      c.fill();c.restore()
    }
  }
  function drawPlan(){
    const node=$('pb-plan'),c=node.getContext('2d'),k=4
    if(node.width!==plan.width){node.width=plan.width;node.height=plan.height}
    c.clearRect(0,0,node.width,node.height);c.drawImage(plan,0,0)
    for(const p of m.players){
      if(p.out)continue
      const x=(p.x+WIDTH/2)*k,z=(p.z+DEPTH/2)*k
      if(p.team){
        // On the first two levels rivals are always on the plan, later only while somebody sees them.
        if(level>1&&!(m.ticks-(seenAt[p.i]??-999)<1.2*HZ))continue
        c.fillStyle='#ff8420'
      }else c.fillStyle='#58a8ff'
      c.strokeStyle='#ffffff';c.lineWidth=p.i?3:4
      c.beginPath()
      if(p.i===0){c.save();c.translate(x,z);c.rotate(-p.yaw);c.moveTo(0,-19);c.lineTo(12,12);c.lineTo(0,6);c.lineTo(-12,12);c.closePath();c.restore();c.fillStyle='#ffe14a';c.strokeStyle='#0d2a4a'}
      else c.arc(x,z,8,0,7)
      c.fill();c.stroke()
    }
  }
  const NEWS=['Метко!','Отлично!','Супер!','Есть!']
  function drain(){
    for(const e of m.events){
      view.event(e)
      noise.event(e,m,view.camera.position,input.state.yaw)
      if(e.type==='ready'){
        input.reset();input.aim(m.players[0].yaw,0)
        fast=false;alone=0;seenAt=[];feed.replaceChildren();paint.replaceChildren()
        flash('Раунд '+m.round,m.round===ROUNDS?'Последний раунд':`${m.score[0]} : ${m.score[1]}`,2.2,'round')
      }
      if(e.type==='count')flash(String(e.n),'',.8,'count')
      if(e.type==='start')flash('Старт!','',.9,'go')
      if(e.type==='hit'&&e.who===0){
        splash()
        navigator.vibrate?.(e.left?60:160)
      }
      if(e.type==='out'){
        const a=m.players[e.by],b=m.players[e.who],row=document.createElement('p')
        row.innerHTML=`<b class="${a.team?'orange':'blue'}"></b><i></i><b class="${b.team?'orange':'blue'}"></b>`
        row.children[0].textContent=a.name;row.children[2].textContent=b.name
        feed.append(row);while(feed.children.length>3)feed.firstChild.remove()
        setTimeout(()=>row.remove(),4200)
        if(e.by===0)flash(e.run===2?'Два подряд!':e.run===3?'Три подряд!':e.run>3?'Не остановить!':NEWS[Math.floor(Math.random()*NEWS.length)],`Соперников осталось: ${alive(m,1)}`,1.3,'good')
        if(e.who===0){input.reset();flash('Тебя выбили','Команда продолжает. Ты вернёшься в следующем раунде',2.6,'bad')}
      }
      if(e.type==='round'){
        const sub=`${SIDES[0]} ${m.score[0]} : ${m.score[1]} ${SIDES[1]}`
        if(e.winner===null)flash('Ничья',(alive(m,0)&&alive(m,1)?'Время вышло · ':'')+sub,3.6,'round')
        else flash(e.winner?'Раунд у соперников':'Раунд ваш!',sub,3.6,e.winner?'bad':'good')
      }
      if(e.type==='end')showResult()
    }
    m.events.length=0
  }
  /** A few blots of the rivals' colour on the edges of the screen. */
  function splash(){
    for(let k=0;k<3;k++){
      const b=document.createElement('i'),side=Math.random()<.5
      b.style.cssText=`left:${side?Math.random()*20-6:86+Math.random()*18}%;top:${Math.random()*90}%;--s:${.7+Math.random()*.9};--r:${Math.random()*360}deg`
      b.onanimationend=()=>b.remove()
      paint.append(b)
    }
  }
  function showResult(){
    input.release()
    const win=m.winner===0
    if(win&&!won.has(level+':'+map)){won.add(level+':'+map);save.setItem('paintball_won',[...won].join('|'))}
    label(result.querySelector('h2'),m.winner===null?'Ничья!':win?'Победа!':'Поражение')
    ui.classList.add('over')
    $('pb-final').innerHTML=`<span class="blue">${SIDES[0]}</span><strong>${m.score[0]} : ${m.score[1]}</strong><span class="orange">${SIDES[1]}</span>`
    $('pb-path').replaceChildren(...m.results.map((r,i)=>{const n=document.createElement('i');n.className=r===null?'draw':r?'orange':'blue';n.textContent=i+1;return n}))
    const best=table(m)[0]
    $('pb-tables').replaceChildren(...[0,1].map(team=>{
      const t=document.createElement('table');t.className=team?'orange':'blue'
      t.innerHTML='<tr><th></th><td>Выбито</td><td>Вылеты</td><td>Точность</td></tr>'+table(m,team).map(p=>
        `<tr class="${p.i===0?'me':''}"><th><img src="${m.faces[p.i]}" alt=""><span>${p.name}${p===best?' ★':''}</span></th><td>${p.stats.outs}</td><td>${p.stats.gone}</td><td>${accuracy(p)}%</td></tr>`).join('')
      return t
    }))
    label($('pb-best'),`Лучший результат: ${best.name}, выбито ${best.stats.outs}`)
    result.classList.toggle('won',win)
    show(result,true)
  }
  function hud(dt){
    const p=m.players[0],going=m.phase==='play'||m.phase==='ready'
    label($('pb-clock'),clock(Math.ceil(left(m))));$('pb-clock').classList.toggle('last',m.phase==='play'&&left(m)<=15)
    label($('pb-round'),'Раунд '+m.round+' / '+ROUNDS)
    label($('pb-blue'),String(m.score[0]));label($('pb-orange'),String(m.score[1]))
    ;[...$('pb-rounds').children].forEach((n,i)=>{const r=m.results[i];n.className=r===undefined?(i===m.round-1?'now':''):r===null?'draw':r?'orange':'blue'})
    for(const n of ui.querySelectorAll('.pb-team i')){const q=m.players[n.dataset.who];n.classList.toggle('out',!!q.out);n.style.setProperty('--left',q.shield/q.full)}
    ;[...$('pb-drops').children].forEach((n,i)=>n.classList.toggle('spent',i>=p.shield))
    const fire=$('pb-actions').querySelector('.fire')
    fire.style.setProperty('--ammo',String(p.refill?1-p.refill/(1.5*HZ):p.ammo/AMMO))
    fire.classList.toggle('empty',!!p.refill)
    label(fire.querySelector('span'),p.refill?'Заправка':'Краска')
    show($('pb-actions'),going&&!p.out);show($('pb-stick'),going&&!p.out);show($('pb-drops'),going&&!p.out)
    show($('pb-keys'),m.round===1&&going&&m.total<14*HZ)
    // The crosshair follows the exact point where the paint will land.
    const t=view.target
    show(cross,t.shown&&going)
    if(t.shown){cross.style.transform=`translate(${(t.x*50+50)*innerWidth/100}px,${(50-t.y*50)*innerHeight/100}px)`;cross.classList.toggle('lock',t.lock)}
    const watching=p.out>1.7*HZ&&m.phase==='play',who=view.watched()
    show($('pb-watch'),watching)
    if(watching)label($('pb-watch').querySelector('span'),who?'Смотришь за игроком: '+m.players[who].name:'')
    // Who can be seen by the team, and an arrow towards the nearest rival after a quiet while.
    hud_-=dt
    if(hud_<=0){
      hud_=.15
      let near=null,low=1e9,any=false
      for(const q of m.players)if(q.team&&!q.out){
        if(m.players.some(b=>!b.team&&!b.out&&(b.ai?b.ai.foe===q:visible(m,b,q)&&view.locate(q).inside)))seenAt[q.i]=m.ticks
        const d=Math.hypot(q.x-p.x,q.z-p.z)
        if(d<low){low=d;near=q}
        if(!p.out&&view.locate(q).inside&&visible(m,p,q))any=true
      }
      alone=any?0:alone+.15
      const on=m.phase==='play'&&!p.out&&near&&alone>HUNT[level]
      show(hint,!!on)
      if(on){const {angle}=view.locate(near);hint.style.setProperty('--a',(-angle)+'rad');label(hint.lastElementChild,Math.round(low)+' м')}
      drawPlan()
    }
    toast-=dt
    show(notice,toast>0)
  }
  // Drop resolution on slow phones instead of dropping frames.
  function adapt(dt){
    slow[0]+=dt
    if(++slow[1]<70)return
    const avg=slow[0]/slow[1],now=renderer.getPixelRatio()
    const next=T.MathUtils.clamp(now+(avg>.034?-.2:avg<.0175?.1:0),.65,Math.min(1.4,ratio))
    if(Math.abs(next-now)>.04)renderer.setPixelRatio(next)
    slow=[0,0]
  }
  function frame(dt,still){
    if(blocked||loading)return
    if(page==='pb-squad'){room.draw(dt,still);return}
    if(!view||m.phase==='end'&&!view)return
    if(paused){view.draw(0,1,input.state,still);return}
    const delta=skipFrame?0:Math.min(dt,.2)
    skipFrame=false
    const control=input.sample(delta),p=m.players[0]
    if(!p.out&&m.phase==='play'&&level<2){
      // Small children get a gentle pull towards the rival they are painting.
      const help=assist(m,p,control.yaw,control.pitch,LEVELS[level].aid*(control.fire?2.3:1.3))
      if(help){const k=1-Math.exp(-delta*(control.fire?3.4:1.1));input.aim(control.yaw+help.yaw*k,control.pitch+help.pitch*k)}
    }
    acc+=delta*(fast&&p.out&&m.phase==='play'?4:1)
    noise.frame()
    let used=false
    while(acc>=DT){
      step(m,control)
      if(!used){input.used();control.jump=false;used=true}
      acc-=DT
      if(m.events.length)drain()
    }
    view.draw(Math.min(delta,.05),acc/DT,control,still)
    hud(delta)
    if(delta&&m.phase!=='end')adapt(delta)
  }
  return {frame,pause:()=>setPaused(true),open:()=>setPage('pb-levels')}
}
