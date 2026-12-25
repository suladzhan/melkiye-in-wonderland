import * as T from 'three'
import {cook,loadPeople} from './figure.js'
import {createView,loadKitchen,album} from './view.js'
import {createShift,startDay,step,tap,advice,offers,buy,assign,directDish,KITCHENS,FAMILY,HEARTS,SPOTS,DT} from './rules.js'
import {cafeAudio} from './audio.js'

const pictures=import.meta.glob('../assets/cafe/*.webp',{eager:true,query:'?url',import:'default'})
const $=id=>document.getElementById(id)
const show=(node,on)=>node.classList.toggle('hidden',!on)
const label=(node,text)=>{if(node.textContent!==text)node.textContent=text}
const picture=id=>pictures['../assets/cafe/'+id+'.webp']||''
const days=n=>n+' '+(n%10===1&&n%100!==11?'день':n%10>1&&n%10<5&&(n%100<10||n%100>20)?'дня':'дней')
const guestsWord=n=>n+' '+(n%10===1&&n%100!==11?'гость':n%10>1&&n%10<5&&(n%100<10||n%100>20)?'гостя':'гостей')

// A small stage for the portraits and the turning cook of the menu.
function showroom(renderer){
  const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,12),size=new T.Vector2(),photos=new Map()
  const key=new T.DirectionalLight(0xfff0dc,2.3),rim=new T.DirectionalLight(0xffe0a0,1.7),cool=new T.DirectionalLight(0x9fd0ff,1.2)
  key.position.set(-3,5,5);rim.position.set(4,4,-4);cool.position.set(-4,3,-4)
  stage.add(key,rim,cool,new T.HemisphereLight(0xf4f8ff,0xc9b59c,1.35))
  let current,canvas,context,angle=0,desired=0,time=0,last=-1,drag
  function render(w,h,half,center){
    if(renderer.getSize(size).x!==w||size.y!==h)renderer.setSize(w,h,false)
    camera.top=half;camera.bottom=-half;camera.right=half*w/h;camera.left=-camera.right
    camera.position.set(0,center+.3,6);camera.lookAt(0,center,0)
    camera.updateProjectionMatrix()
    renderer.render(stage,camera)
  }
  function photo(p,color){
    const id=p.name+color
    if(photos.has(id))return photos.get(id)
    if(current)current.root.visible=false
    const f=cook(p,new T.Color(color),true)
    f.root.rotation.y=Math.PI+.25
    f.update(.4,{},true)
    stage.add(f.root)
    render(160,190,.52*f.scale,1.56*f.scale)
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
  function present(p,color,node){
    clear()
    canvas=node;context=canvas.getContext('2d')
    current=cook(p,new T.Color(color),true)
    stage.add(current.root)
    angle=desired=.35;time=0;last=-1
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
    const t=time%7
    current.root.rotation.y=Math.PI+angle
    current.update(passed,{serve:!calm&&t>2.2&&t<3.6?1:0,joy:!calm&&t>5?1:0},calm)
    render(384,528,1.2,1.0)
    context.clearRect(0,0,canvas.width,canvas.height)
    context.drawImage(renderer.domElement,0,0,canvas.width,canvas.height)
  }
  return {photo,present,draw,clear,turn(){desired+=Math.PI}}
}

export async function setupCafe(renderer,exit,audio,save){
  await Promise.all([loadPeople(),document.fonts.ready])
  const room=showroom(renderer),noise=cafeAudio()
  let page=null,kitchen=0,choice=0,g,view,pics,paused=false,blocked=false,loading=false,card=false,skipFrame=false,acc=0,slow=[0,0],run=0
  let ratio=renderer.getPixelRatio(),idle=0,ending=0,shownCoins=0,hintAt=null,toast=0,tapped=0
  const ui=$('cf-game'),dialog=$('cf-dialog'),day=$('cf-day'),night=$('cf-evening'),result=$('cf-result'),hint=$('cf-hint'),notice=$('cf-notice'),tip=$('cf-tip'),bubbles=$('cf-bubbles')
  let best={}
  try{best=JSON.parse(save.getItem('cafe_best')||'{}')||{}}catch{best={}}

  const playing=()=>page==='cf-game'&&!!view&&!paused&&!blocked&&!loading&&!card&&g.phase==='day'
  function orientation(){
    if(!page)return
    const portrait=innerHeight>innerWidth&&(navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches)
    if(portrait!==blocked){blocked=portrait;show($('cf-rotate'),blocked);skipFrame=true}
    if(view&&!blocked){view.resize(innerWidth,innerHeight);place()}
  }
  // The game resizes the renderer first, then the café fits its camera.
  window.addEventListener('resize',()=>setTimeout(orientation,0))
  window.addEventListener('orientationchange',()=>setTimeout(orientation,60))
  window.addEventListener('keydown',e=>{
    if(!page||blocked||loading||e.code!=='Escape'||e.repeat)return
    e.preventDefault()
    if(page==='cf-kitchens')leave()
    else if(page==='cf-squad')setPage('cf-kitchens')
    else if(g?.phase==='day'&&!card)setPaused(!paused)
  })
  function closeGame(){
    noise.music(null)
    if(!view)return
    view.dispose()
    view=g=null
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth,innerHeight)
  }
  function setPage(next){
    run++;loading=false;card=false
    room.clear();closeGame()
    page=next
    for(const id of ['cf-kitchens','cf-squad','cf-game'])show($(id),page===id)
    show($('cafe'),!!page)
    if(page==='cf-kitchens')listKitchens()
    if(page==='cf-squad')pickPlayer(choice)
    orientation()
  }
  function leave(){setPage(null);exit()}

  // ----------------------------------------------------------------- menus
  function listKitchens(){
    $('cf-kitchens-list').replaceChildren(...KITCHENS.map((k,i)=>{
      const btn=document.createElement('button'),b=best[k.id]
      btn.style.setProperty('--c',k.color)
      btn.innerHTML=`<img src="${picture(k.id)}" alt=""><span>${k.name}<small>${k.cafe}</small></span>${b?`<em><i></i>${b.coins}<small>${days(b.day)}</small></em>`:''}`
      btn.onclick=()=>{kitchen=i;setPage('cf-squad')}
      return btn
    }))
  }
  function pickPlayer(i){
    choice=i
    const color=KITCHENS[kitchen].color,list=$('cf-kids')
    label($('cf-squad').querySelector('h3'),'Кто сегодня повар?')
    list.replaceChildren(...FAMILY.map((p,n)=>{
      const btn=document.createElement('button')
      btn.innerHTML=`<img alt=""><span>${p.name}</span><small>${p.year}</small>`
      btn.querySelector('img').src=room.photo(p,color)
      btn.setAttribute('aria-pressed',String(n===i))
      btn.onclick=()=>pickPlayer(n)
      return btn
    }))
    room.present(FAMILY[i],color,$('cf-squad').querySelector('canvas'))
  }

  // ------------------------------------------------------------------- game
  async function start(){
    setPage('cf-game')
    const mine=run,k=KITCHENS[kitchen]
    loading=true
    for(const n of [dialog,result,day,night,notice,hint,tip])show(n,false)
    show($('cf-loading'),true);show($('cf-play'),false)
    $('cf-loading').style.setProperty('--c',k.color)
    label($('cf-loading').querySelector('strong'),k.cafe)
    ratio=renderer.getPixelRatio()
    try{
      await new Promise(done=>setTimeout(done,40)) // Let the loading screen appear.
      const shift=createShift(k.id,choice)
      const kit=await loadKitchen(k.id)
      if(mine!==run)return
      const small=album(renderer,kit,k)
      renderer.setPixelRatio(Math.min(1.5,ratio))
      const next=await createView(renderer,shift,{still:matchMedia('(prefers-reduced-motion: reduce)').matches})
      if(mine!==run){next.dispose();renderer.setPixelRatio(ratio);return}
      g=shift;view=next;pics=small
      renderer.compile(view.scene,view.camera)
    }catch(error){
      console.error(error)
      if(mine===run){setPage('cf-kitchens');label($('cf-kitchens').querySelector('p'),'Не получилось открыть кафе. Проверь интернет и попробуй ещё раз.')}
      return
    }
    label($('cf-kitchens').querySelector('p'),'')
    ui.style.setProperty('--c',k.color)
    paused=false;skipFrame=true;acc=0;slow=[0,0];idle=0;ending=0;shownCoins=0;toast=0;tapped=0
    $('cf-hearts').replaceChildren(...Array.from({length:HEARTS},()=>{const i=document.createElement('i');i.innerHTML=HEART;return i}))
    bubbles.replaceChildren(...Array.from({length:SPOTS},(_,i)=>{const b=document.createElement('div');b.className='cf-bubble hidden '+(i<2?'left':'right');b.innerHTML='<div></div><u><i></i></u>';b.onpointerdown=e=>{e.preventDefault();touch({kind:'guest',i})};return b}))
    loading=false
    show($('cf-loading'),false);show($('cf-play'),true)
    noise.music(k.id)
    orientation();view.resize(innerWidth,innerHeight);place()
    drain()
    view.draw(0)
    document.activeElement?.blur()
  }
  const HEART='<svg viewBox="0 0 24 24"><path d="M12 21C4 15 1.6 11.4 1.6 7.6 1.6 4.4 4 2.2 6.9 2.2c2.1 0 4 1.1 5.1 3.1 1.1-2 3-3.1 5.1-3.1 2.9 0 5.3 2.2 5.3 5.4 0 3.8-2.4 7.4-10.4 13.4z"/></svg>'
  function setPaused(value){
    if(!view||loading||card||g.phase!=='day')return
    paused=value;skipFrame=true
    if(value){
      label(dialog.querySelector('p'),`${g.k.cafe} · день ${g.day} · монет: ${g.earned}`)
      label($('cf-sound'),audio.muted?'Включить звук':'Выключить звук')
    }else document.activeElement?.blur()
    show(dialog,value)
  }
  $('cf-sound').onclick=()=>{
    audio.setMuted(!audio.muted)
    $('mute-checkbox').checked=audio.muted
    label($('cf-sound'),audio.muted?'Включить звук':'Выключить звук')
  }
  $('cf-kitchens').querySelector('.fb-back').onclick=leave
  $('cf-squad').querySelector('.fb-back').onclick=()=>setPage('cf-kitchens')
  $('cf-rotate').querySelector('button').onclick=leave
  $('cf-turn').onclick=()=>room.turn()
  $('cf-next').onclick=start
  $('cf-pause').onclick=()=>setPaused(true)
  $('cf-resume').onclick=()=>setPaused(false)
  $('cf-restart').onclick=$('cf-again').onclick=start
  $('cf-change').onclick=$('cf-other').onclick=()=>setPage('cf-kitchens')
  $('cf-leave').onclick=$('cf-exit').onclick=leave

  // ----------------------------------------------------------- touch
  /** A tap on a guest brings what is ready for them. */
  function serve(i){
    if(g.piles[i].coins)return tap(g,{kind:'coins',i})
    const q=g.guests.find(q=>q.spot===i&&q.state==='wait')
    if(!q)return false
    const same=(a,b)=>a.length===b.length&&a.every(p=>b.includes(p))
    for(const item of q.items){
      if(item.done)continue
      const d=g.k.dishes[item.dish]
      if(d.stock&&g.stock[d.stock].n)return tap(g,{kind:'stock',id:d.stock})
      for(const id in g.cookers){
        const n=g.cookers[id].findIndex(s=>s&&s.done&&!s.burnt&&(s.dish?s.dish===item.dish&&same(s.parts,item.parts):directDish(g,s.id)===item.dish))
        if(n>=0)return tap(g,{kind:'cook',id,i:n})
      }
      if(d.bake)continue
      const job=assign(g).jobs.find(j=>j.guest===q&&j.item===item&&j.plate>=0&&!j.missing.length)
      if(job)return tap(g,{kind:'plate',i:job.plate})
    }
    return false
  }
  function touch(what){
    if(!playing()||!what)return
    idle=0;tapped++
    if(what.kind==='guest')serve(what.i);else tap(g,what)
    drain()
  }
  $('cf-touch').onpointerdown=e=>{e.preventDefault();if(view)touch(view.pick(e.clientX,e.clientY))}

  // ------------------------------------------------------------ messages
  const WHY={full:'Место занято',plates:'Все тарелки заняты',empty:'Сейчас будет готово',order:'Этого пока никто не заказал',raw:'Ещё готовится',closed:'Откроется в другой день'}
  function explain(e){
    if(e.why==='nothing')return
    const r=view.rect(e.what);if(!r)return
    tip.replaceChildren()
    if(e.why==='missing'){
      tip.append('Добавь')
      for(const id of e.missing){const i=new Image();i.src=pics['t:'+id]||pics['m:'+id]||'';i.alt=g.k.parts[id];tip.append(i)}
    }else tip.append(WHY[e.why]||'')
    show(tip,true)
    const w=tip.offsetWidth/2+8
    tip.style.left=Math.min(innerWidth-w,Math.max(w,r.x))+'px';tip.style.top=(r.y-r.h/2-6)+'px'
    tip.style.animation='none';void tip.offsetWidth;tip.style.animation=''
    toast=1.5
  }
  function float(text,at,kind=''){
    const n=document.createElement('b');n.className=kind;n.textContent=text
    n.style.left=at.x+'px';n.style.top=at.y+'px'
    n.onanimationend=()=>n.remove()
    $('cf-floats').append(n)
  }
  function flash(title,sub='',kind=''){
    label(notice.firstElementChild,title);label(notice.lastElementChild,sub)
    notice.className=kind
    notice.style.animation='none';void notice.offsetWidth;notice.style.animation=''
  }
  const PRAISE=['Вкусно!','Спасибо!','Супер!','Объедение!','Отлично!']
  function drain(){
    for(const e of g.events){
      view.event(e);noise.event(e,g)
      if(e.type==='day')openDay(e)
      if(e.type==='no')explain(e)
      if(e.type==='pay'){const p=view.pile(e.spot);float('+'+e.coins,p,'coins');if(e.tip>2)float(PRAISE[g.served%PRAISE.length],{x:p.x,y:Math.max(innerHeight*.12,view.head(e.spot).y-unit*.66)},'praise')}
      if(e.type==='angry'){float('−1',view.head(e.spot),'heart');ui.classList.remove('hurt');void ui.offsetWidth;ui.classList.add('hurt');navigator.vibrate?.(80)}
      if(e.type==='evening')ending=1.7
      if(e.type==='over'){ending=2.4;noise.music(null)}
    }
    g.events.length=0
  }

  // ------------------------------------------------------ what is new today
  const img=(key,alt='')=>`<img src="${pics[key]||''}" alt="${alt}">`
  function recipe(id){
    const k=g.k,d=k.dishes[id],arrow='<b>›</b>',plus='<b>+</b>'
    if(d){
      const end=img(id+':'+(d.sets?d.sets[0].join('+'):''),d.name)
      if(d.stock)return img('m:'+d.stock)+arrow+end
      if(d.direct)return img('t:'+d.direct,k.parts[d.direct])+arrow+img('c:'+k.raw[d.direct])+arrow+end
      return d.sets[0].map(p=>k.raw[p]?img('t:'+p,k.parts[p])+arrow+img('c:'+k.raw[p]):img((k.stock[p]?'m:':'t:')+p,k.parts[p])).join(plus)+arrow+(d.bake?img('c:'+d.bake)+arrow:'')+end
    }
    // A new topping for a dish that is already known.
    for(const key in k.dishes){
      const set=k.dishes[key].sets?.find(s=>s.includes(id)&&s.every(p=>g.open.has(p)||k.stock[p]))
      if(set&&g.open.has(key))return img('t:'+id,k.parts[id])+arrow+img(key+':'+set.join('+'),k.dishes[key].name)
    }
    return ''
  }
  function openDay(e){
    const k=g.k,dishes=e.fresh.filter(id=>k.dishes[id]),used=new Set(dishes.flatMap(id=>[...(k.dishes[id].sets?.[0]||[]),k.dishes[id].direct])),parts=e.fresh.filter(id=>!k.dishes[id]&&!used.has(id))
    const rows=[...dishes,...parts].map(id=>[id,recipe(id)]).filter(r=>r[1])
    if(!rows.length){flash('День '+g.day,'Гостей сегодня: '+g.plan.guests);return}
    card=true
    label(day.querySelector('h2'),'День '+g.day)
    label(day.querySelector('p'),g.day===1?'Гости заказывают — ты готовишь. Просто нажимай на продукты':rows.length>1?'Новинки в меню':'Новинка в меню')
    $('cf-news').innerHTML=rows.map(([id,html])=>`<li><strong>${k.dishes[id]?.name||k.parts[id]}</strong><div>${html}</div></li>`).join('')
    show(day,true)
  }
  $('cf-cook').onclick=()=>{card=false;skipFrame=true;idle=g.day===1?1.4:0;show(day,false);document.activeElement?.blur()}
  const ICONS={plates:'plate',slots:'c',stove:'c',drinks:'m',comfort:'heart',safe:'clock'}
  function upgradePicture(id){
    const k=g.k
    if(ICONS[id]==='plate')return img('plate')
    if(ICONS[id]==='c')return img('c:'+Object.keys(k.cookers)[id==='stove'?1:0])
    if(ICONS[id]==='m')return img('m:'+k.back[0])
    return id==='comfort'?'<span class="heart">'+HEART+'</span>':'<span class="clock"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2.4"/></svg></span>'
  }
  function openEvening(){
    card=true
    const lost=g.dayLost
    label(night.querySelector('h2'),lost?'День '+g.day+' закончен':'Отличный день!')
    label(night.querySelector('p'),`${guestsWord(g.dayServed)} · +${g.dayEarned}${lost?' · ушли голодными: '+lost:''}`)
    show($('cf-heal'),g.healed)
    listOffers()
    show(night,true)
  }
  function listOffers(){
    label($('cf-wallet').lastElementChild,String(g.coins))
    const list=offers(g)
    show($('cf-shop'),list.length>0)
    $('cf-offers').replaceChildren(...list.map(u=>{
      const btn=document.createElement('button'),rich=g.coins>=u.cost
      btn.innerHTML=`<div>${upgradePicture(u.id)}</div><strong>${u.name}</strong><small>${u.note}</small><em><i></i>${u.cost}</em>`
      btn.disabled=!rich
      btn.onclick=()=>{if(buy(g,u.id)){for(const e of g.events)noise.event(e,g);g.events.length=0;listOffers()}}
      return btn
    }))
  }
  $('cf-tomorrow').onclick=()=>{
    card=false;skipFrame=true;idle=0
    show(night,false)
    shownCoins=g.coins
    startDay(g);drain();place()
    document.activeElement?.blur()
  }
  function openResult(){
    const old=best[g.k.id],record=!old||g.earned>old.coins
    if(record){best[g.k.id]={coins:g.earned,day:g.day,served:g.served};save.setItem('cafe_best',JSON.stringify(best))}
    label(result.querySelector('h2'),record&&old?'Новый рекорд!':'Кафе закрывается')
    label(result.querySelector('p'),`${g.k.cafe} · повар ${g.hero.name}`)
    $('cf-score').innerHTML=`<div><i class="coin"></i><b>${g.earned}</b><small>монет</small></div><div><b>${g.served}</b><small>накормлено</small></div><div><b>${g.day}</b><small>день</small></div>`
    label($('cf-best'),record?(old?'Прошлый рекорд: '+old.coins:'Это твой первый рекорд на этой кухне'):`Рекорд: ${old.coins} · ${days(old.day)}`)
    result.classList.toggle('won',record&&!!old)
    show(result,true)
    if(record&&old)noise.play('record',.7)
  }

  // ------------------------------------------------------------------- HUD
  let unit=60
  /** Orders hang beside the heads of the guests. The camera never moves, so once is enough. */
  function place(){
    if(!view)return
    const a=view.head(1),b=view.head(2);unit=(b.x-a.x)/1.44
    ui.style.setProperty('--u',unit+'px')
    ;[...bubbles.children].forEach((n,i)=>{
      const p=view.head(i)
      n.style.left=(p.x+(i<2?-1:1)*unit*.34)+'px'
      n.style.top=p.y+'px'
    })
    const c=$('cf-coins').getBoundingClientRect();view.purse={x:c.left+c.height/2,y:c.top+c.height/2}
  }
  function hud(dt){
    ;[...$('cf-hearts').children].forEach((n,i)=>n.classList.toggle('lost',i>=g.hearts))
    shownCoins+=Math.sign(g.coins-shownCoins)*Math.min(Math.abs(g.coins-shownCoins),Math.max(1,Math.abs(g.coins-shownCoins)*dt*7))
    label($('cf-coins').lastElementChild,String(Math.round(shownCoins)))
    label($('cf-date'),'День '+g.day)
    const total=g.plan.guests,gone=g.dayServed+g.dayLost
    $('cf-left').style.setProperty('--p',gone/total)
    label($('cf-left').lastElementChild,gone+' / '+total)
    ;[...bubbles.children].forEach((n,i)=>{
      const q=g.guests.find(q=>q.spot===i&&q.state==='wait')
      show(n,!!q)
      if(!q){n.dataset.id='';return}
      const key=q.id+':'+q.items.map(o=>+o.done).join('')
      if(n.dataset.id!==key){
        if(!n.dataset.id.startsWith(q.id+':')){n.style.animation='none';void n.offsetWidth;n.style.animation=''}
        n.dataset.id=key
        n.firstElementChild.innerHTML=q.items.map(o=>`<span class="${o.done?'done':''}">${img(o.dish+':'+o.parts.join('+'),g.k.dishes[o.dish].name)}</span>`).join('')
        n.dataset.n=q.items.length
      }
      const left=Math.max(0,q.patience/q.max)
      n.style.setProperty('--p',left)
      n.classList.toggle('low',left<.5&&left>=.25);n.classList.toggle('last',left<.25)
    })
    toast-=dt;if(toast<=0)show(tip,false)
    // A hand shows the best next tap after a quiet while, on the first day almost at once.
    idle+=dt
    const wait=g.day===1&&tapped<8?1.5:g.day<3?3.6:7
    hintAt=playing()&&idle>wait?advice(g):null
    const r=hintAt&&view.rect(hintAt)
    show(hint,!!r)
    if(r){
      const y=r.y+r.h*.12
      hint.style.transform=`translate(${r.x}px,${y}px)`
      // The hand always stays on the screen, also over the front row.
      hint.style.setProperty('--up',Math.min(0,innerHeight-y-unit*.62)+'px')
    }
  }
  // Drop resolution on slow phones instead of dropping frames.
  function adapt(dt){
    slow[0]+=dt
    if(++slow[1]<70)return
    const avg=slow[0]/slow[1],now=renderer.getPixelRatio()
    const next=T.MathUtils.clamp(now+(avg>.034?-.2:avg<.0175?.1:0),.7,Math.min(1.5,ratio))
    if(Math.abs(next-now)>.04)renderer.setPixelRatio(next)
    slow=[0,0]
  }
  function frame(dt,still){
    if(blocked||loading)return
    if(page==='cf-squad'){room.draw(dt,still);return}
    if(!view)return
    const delta=skipFrame?0:Math.min(dt,.2)
    skipFrame=false
    noise.frame(delta,paused||card?.45:1)
    if(paused){view.draw(0);return}
    if(!card&&g.phase==='day'){
      acc+=delta
      while(acc>=DT&&g.phase==='day'){step(g);acc-=DT;if(g.events.length)drain()}
    }
    view.draw(Math.min(delta,.05))
    hud(delta)
    if(ending>0&&(ending-=delta)<=0){if(g.phase==='evening')openEvening();else if(g.phase==='over')openResult()}
    if(delta&&!card)adapt(delta)
  }
  return {frame,pause:()=>setPaused(true),open:()=>setPage('cf-kitchens')}
}
