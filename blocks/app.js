import {addSounds,sound} from '../effects.js'
import {N,newGame,place,canPlace,fits,preview,pack,unpack} from './rules.js'
import {boardView} from './view.js'

const $=id=>document.getElementById('bk-'+id)
const show=(node,visible)=>node.classList.toggle('hidden',!visible)
const label=(node,text)=>{if(node.textContent!==text)node.textContent=text}
const BEST='best_blocks',ROUND='blocks_round',BEFORE='blocks_before'
const PRAISE=['','','Отлично!','Супер!','Невероятно!','Фантастика!','Легенда!']

export async function setupBlocks(renderer,exit,audio,save){
  await document.fonts.ready
  addSounds(Object.fromEntries(['pick','place','back','clear','blast','wiped','over','record'].map(n=>['bk-'+n,'blocks/'+n])))
  const play=(id,volume,rate=1)=>sound('bk-'+id,rate,volume)
  const root=document.getElementById('blocks'),canvas=$('canvas'),dialog=$('dialog')
  const view=boardView(canvas)
  let game,drag=null,paused=false,dirty=true,shown=0,before=0,broken=false,ended=false,usable=[]
  const live=()=>!root.classList.contains('hidden')&&!paused&&!!game&&!game.over

  function refresh(){usable=game.hand.map(p=>!p||fits(game,p.shape));dirty=true}
  function layout(){
    if(root.classList.contains('hidden'))return
    const L=view.layout()
    root.classList.toggle('wide',L.wide)
    for(const [id,x,y] of [['score',L.score.x,L.score.y],['combo',L.score.x,L.score.y+(L.wide?L.S*.17:0)]]){
      $(id).style.left=x+'px';$(id).style.top=y+'px'
    }
    root.style.setProperty('--board',L.S+'px')
    dirty=true
  }
  function begin(saved){
    game=saved||newGame()
    if(!saved)save.setItem(BEFORE,save.best(BEST))
    before=save.best(BEFORE)
    broken=game.score>before&&before>0
    drag=null;paused=ended=false;shown=game.score
    show(dialog,false)
    view.clear();refresh();score(0)
    document.activeElement?.blur()
  }
  function open(){
    show(root,true)
    layout()
    begin(unpack(save.getItem(ROUND)))
  }
  function leave(){drag=null;show(dialog,false);show(root,false);game=null;exit()}

  function score(dt){
    if(shown<game.score)shown=Math.min(game.score,shown+Math.max(1,(game.score-shown)*Math.min(1,dt*9)))
    label($('score'),String(Math.floor(shown)))
    label($('best').lastElementChild,String(Math.max(before,Math.floor(shown))))
    const on=game.combo>1
    show($('combo'),on)
    if(on)label($('combo'),'Комбо × '+game.combo)
  }

  // ------------------------------------------------------------ moving a piece
  function lift(slot,x,y,touch,id){
    const piece=game.hand[slot]
    if(!piece)return false
    if(!usable[slot]){view.refuse(slot);play('back',.4);dirty=true;return false}
    const s=view.slotOf(piece,slot)
    drag={slot,piece,id,touch,px:x,py:y,sx:x,sy:y,left:s.x,top:s.y,size:s.size,cell:null,lines:null,held:0}
    play('pick',.4)
    return true
  }
  /** The nearest free place under the piece. It attracts from almost a whole cell away. */
  function aim(){
    const {L}=view,{shape}=drag.piece
    const col=(drag.goalX-L.x-L.pad)/L.cell,row=(drag.goalY-L.y-L.pad)/L.cell
    let best=null,near=.95
    for(let y=Math.floor(row)-1;y<=row+2;y++)for(let x=Math.floor(col)-1;x<=col+2;x++){
      const d=Math.hypot(x-col,y-row)
      if(d<near&&canPlace(game,shape,x,y)){near=d;best=[x,y]}
    }
    if(String(best)!==String(drag.cell)){
      drag.cell=best
      const lines=best&&preview(game,shape,...best)
      drag.lines=lines&&lines.rows.length+lines.cols.length?lines:null
    }
  }
  function carry(dt,still){
    const {L}=view,{shape}=drag.piece
    drag.held+=dt
    if(drag.keys){
      const [x,y]=view.at(...drag.keys)
      drag.goalX=x;drag.goalY=y
      drag.cell=canPlace(game,shape,...drag.keys)?drag.keys:null
      const lines=drag.cell&&preview(game,shape,...drag.keys)
      drag.lines=lines&&lines.rows.length+lines.cols.length?lines:null
    }else{
      // Under a finger the piece floats above it and travels a little faster,
      // so small hands reach the top row without covering the board.
      const gain=drag.touch?.18:0
      const x=drag.px+(drag.px-drag.sx)*gain,y=drag.py+(drag.py-drag.sy)*gain
      drag.goalX=x-shape.w*L.cell/2
      drag.goalY=drag.touch?y-shape.h*L.cell-L.cell*(L.wide?.55:1.15):y-shape.h*L.cell/2
      aim()
    }
    const k=still?1:1-Math.exp(-dt*(drag.held<.14?26:60))
    drag.left+=(drag.goalX-drag.left)*k
    drag.top+=(drag.goalY-drag.top)*k
    drag.size+=(L.cell-drag.size)*k
  }
  function drop(){
    const {slot,cell}=drag
    drag=null;dirty=true
    if(!cell){play('back',.35);view.refuse(slot);return}
    const r=place(game,slot,...cell)
    view.effect(r,quiet)
    if(r.fresh)view.deal()
    play('place',.55,.94+Math.random()*.12)
    if(r.count){
      play(r.count>2?'blast':'clear',.6,2**(Math.min(r.combo-1,12)/12))
      if(r.wiped){view.cheer('Чистое поле!','+300');play('wiped',.7)}
      else if(r.count>1||r.combo>2)view.cheer(r.count>1?PRAISE[Math.min(r.count,6)]:'',r.combo>1?'Комбо × '+r.combo:'')
      $('score').animate?.({transform:['translate(-50%,-50%) scale(1)','translate(-50%,-50%) scale(1.22)','translate(-50%,-50%) scale(1)']},quiet?0:260)
    }
    save.finish(BEST,game.score)
    if(!broken&&before>0&&game.score>before&&!game.over){
      broken=true
      view.cheer('Новый рекорд!');view.party();play('record',.6)
    }
    refresh()
    label($('status'),r.count?`Убрано линий: ${r.count}. Счёт ${game.score}`:'')
    if(r.over){save.setItem(ROUND,'');view.finish();play('over',.65)}
    else save.setItem(ROUND,pack(game))
  }
  let quiet=false
  canvas.addEventListener('pointerdown',e=>{
    if(!live()||e.button!==0||drag&&!drag.keys)return
    if(drag)drag=null
    // A generous target: the whole third of the hand belongs to its piece.
    const slot=view.L.hand.findIndex((s,i)=>game.hand[i]&&Math.abs(e.clientX-s.x)<=s.w/2+6&&Math.abs(e.clientY-s.y)<=s.h/2+14)
    if(slot<0)return
    e.preventDefault()
    if(lift(slot,e.clientX,e.clientY,e.pointerType!=='mouse',e.pointerId))canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId&&!drag.keys){drag.px=e.clientX;drag.py=e.clientY}})
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId||drag.keys)return
    drag.px=e.clientX;drag.py=e.clientY
    carry(0,true);drop()
  })
  for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId&&!drag.keys){drag=null;dirty=true}})
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  const STEPS={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]}
  window.addEventListener('keydown',e=>{
    if(root.classList.contains('hidden')||e.metaKey||e.ctrlKey||e.altKey)return
    if(e.code==='Escape'||e.code==='KeyP'){
      if(e.repeat)return
      if(drag){drag=null;dirty=true}
      else if(!game.over)setPaused(!paused)
      return
    }
    if(!live())return
    const slot=['Digit1','Digit2','Digit3'].indexOf(e.code)
    if(slot>=0&&!e.repeat&&(!drag||drag.keys)){
      drag=null
      if(lift(slot,0,0,false,'keys')){
        const {shape}=game.hand[slot],spot=shape.spots.filter(([x,y])=>canPlace(game,shape,x,y))
          .sort((a,b)=>Math.hypot(a[0]-(N-shape.w)/2,a[1]-(N-shape.h)/2)-Math.hypot(b[0]-(N-shape.w)/2,b[1]-(N-shape.h)/2))[0]
        drag.keys=[spot[0],spot[1]]
      }
    }else if(drag?.keys&&STEPS[e.code]){
      const {shape}=drag.piece,[x,y]=STEPS[e.code]
      drag.keys=[Math.min(N-shape.w,Math.max(0,drag.keys[0]+x)),Math.min(N-shape.h,Math.max(0,drag.keys[1]+y))]
    }else if(drag?.keys&&(e.code==='Enter'||e.code==='Space')&&!e.repeat){
      carry(0,true)
      if(drag.cell)drop();else play('back',.35)
    }else return
    e.preventDefault()
  })

  // ------------------------------------------------------------------- dialog
  function muteText(){label($('sound'),audio.muted?'Включить звук':'Выключить звук')}
  function panel(final){
    const best=save.best(BEST),record=final&&game.score>before
    label(dialog.querySelector('h2'),final?(record?'Новый рекорд!':'Нет места'):'Пауза')
    label($('final'),String(game.score));label($('final-best'),String(best))
    label($('final-lines'),String(game.lines));label($('final-combo'),String(game.best))
    dialog.classList.toggle('record',record)
    show($('resume'),!final)
    label($('restart').querySelector('span'),final?'Ещё раз':'Заново')
    muteText()
    show(dialog,true)
    $(final?'restart':'resume').focus({preventScroll:true})
    if(record){view.party();play('record',.6);dirty=true}
  }
  function setPaused(value){
    if(root.classList.contains('hidden')||!game||game.over||paused===value)return
    drag=null;paused=value;dirty=true
    if(value)panel(false)
    else{show(dialog,false);document.activeElement?.blur()}
  }
  $('pause').onclick=()=>setPaused(true)
  $('resume').onclick=()=>setPaused(false)
  $('restart').onclick=()=>{save.setItem(ROUND,'');begin()}
  $('leave').onclick=leave
  $('sound').onclick=()=>{
    audio.setMuted(!audio.muted)
    document.getElementById('mute-checkbox').checked=audio.muted
    muteText()
  }
  window.addEventListener('resize',()=>{drag=null;layout()})

  function frame(dt,still){
    if(!game)return
    dt=Math.min(dt,.05);quiet=still
    if(shown<game.score)dirty=true
    if(drag){carry(dt,still);dirty=true}
    if(!dirty&&!view.busy())return
    dirty=false
    score(dt)
    view.draw(game,drag,dt,still,usable)
    if(game.over&&!ended&&view.flooded){ended=true;panel(true)}
  }
  return {open,frame,pause:()=>setPaused(true)}
}
