// Fingers, mouse and keyboard steer one child. The look is an angle, everything else a state.
const MOVE={KeyW:[0,1],KeyS:[0,-1],KeyA:[-1,0],KeyD:[1,0]}
const TURN={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))

export function setupInput({surface,stick,actions,active,pause,camera,skip}){
  const keys=new Set(),state={x:0,y:0,yaw:0,pitch:0,fire:false,jump:false,duck:false}
  const knob=stick.querySelector('span'),pressed=new Map(),duckButton=actions.querySelector('[data-act=duck]')
  let walk=null,look=null,mouse=false,jumped=false,locked=false
  function dropStick(){walk=null;knob.style.transform='';stick.style.translate='';stick.classList.remove('held')}
  function setDuck(value){
    state.duck=value
    duckButton.setAttribute('aria-pressed',String(value))
  }
  function reset(){
    keys.clear();pressed.clear();dropStick();look=null;mouse=jumped=false
    state.x=state.y=0;state.fire=state.jump=false
    setDuck(false)
  }
  function turn(dx,dy,rate){
    state.yaw-=dx*rate;state.pitch=clamp(state.pitch-dy*rate*.8,-1.1,1.1)
  }
  // A swipe across half of the screen turns the child around once.
  const touchRate=()=>6.4/Math.max(480,innerWidth)
  function act(id){
    if(id==='jump'){if(state.duck)setDuck(false);else jumped=true}
    if(id==='duck')setDuck(!state.duck)
  }
  surface.addEventListener('contextmenu',e=>e.preventDefault())
  surface.addEventListener('pointerdown',e=>{
    if(skip())return
    if(!active())return
    if(e.pointerType==='mouse'){
      if(e.button!==0)return
      mouse=true
      if(document.pointerLockElement!==surface){
        look={id:e.pointerId,x:e.clientX,y:e.clientY}
        try{surface.requestPointerLock?.()?.catch?.(()=>{})}catch{}
      }
      return
    }
    if(!walk&&e.clientX<innerWidth*.42){
      const box=stick.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2,near=Math.hypot(x,y)<box.width*.6
      if(!near)stick.style.translate=x+'px '+y+'px'
      walk={id:e.pointerId,x:near?box.left+box.width/2:e.clientX,y:near?box.top+box.height/2:e.clientY,r:box.width*.34,vx:0,vy:0}
      stick.classList.add('held')
      surface.setPointerCapture(e.pointerId)
      drag(e)
    }else if(!look){
      look={id:e.pointerId,x:e.clientX,y:e.clientY}
      surface.setPointerCapture(e.pointerId)
    }
  })
  function drag(e){
    let x=(e.clientX-walk.x)/walk.r,y=(e.clientY-walk.y)/walk.r
    const r=Math.hypot(x,y)
    if(r>1){x/=r;y/=r}
    walk.vx=r<.16?0:x;walk.vy=r<.16?0:-y
    knob.style.transform=`translate(${x*walk.r}px,${y*walk.r}px)`
  }
  surface.addEventListener('pointermove',e=>{
    if(!active())return
    if(document.pointerLockElement===surface){
      // Some browsers report a jump right after the lock.
      if(Math.abs(e.movementX)<300&&Math.abs(e.movementY)<300)turn(e.movementX,e.movementY,.0023)
      return
    }
    if(walk?.id===e.pointerId)drag(e)
    else if(look?.id===e.pointerId){
      turn(e.clientX-look.x,e.clientY-look.y,e.pointerType==='mouse'?.005:touchRate())
      look.x=e.clientX;look.y=e.clientY
    }
  })
  for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,e=>{
    if(e.pointerType==='mouse')mouse=false
    if(walk?.id===e.pointerId)dropStick()
    if(look?.id===e.pointerId)look=null
  })
  for(const button of actions.querySelectorAll('button')){
    const id=button.dataset.act
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0||!active())return
      act(id)
      // A finger on the paint button can also turn the view.
      pressed.set(e.pointerId,{id,x:e.clientX,y:e.clientY})
      button.setPointerCapture(e.pointerId)
      e.preventDefault()
    })
    button.addEventListener('pointermove',e=>{
      const p=pressed.get(e.pointerId)
      if(!p||p.id!=='fire'||e.pointerType==='mouse')return
      turn(e.clientX-p.x,e.clientY-p.y,touchRate());p.x=e.clientX;p.y=e.clientY
    })
    for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>pressed.delete(e.pointerId))
    button.addEventListener('click',e=>{if(e.detail===0&&active()){act(id);if(id==='fire')pressed.set('key',{id})&&setTimeout(()=>pressed.delete('key'),150)}})
    button.addEventListener('contextmenu',e=>e.preventDefault())
  }
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return
    if(e.code==='KeyP'||e.code==='Escape'){if(!e.repeat)pause();return}
    if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&skip()){e.preventDefault();return}
    if(!active())return
    if(MOVE[e.code]||TURN[e.code]||e.code==='KeyF'||e.code==='Enter')keys.add(e.code)
    else if(e.code==='Space'){if(!e.repeat)act('jump')}
    else if(e.code==='KeyC'){if(!e.repeat)act('duck')}
    else if(e.code==='KeyV'){if(!e.repeat)camera()}
    else return
    e.preventDefault()
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',()=>{keys.clear();mouse=false})
  document.addEventListener('pointerlockchange',()=>{
    const now=document.pointerLockElement===surface
    if(locked&&!now&&active())pause()
    locked=now;look=null
  })
  return {
    state,reset,
    release(){if(document.pointerLockElement===surface){locked=false;document.exitPointerLock()}},
    aim(yaw,pitch){state.yaw=yaw;state.pitch=pitch},
    /** Call once a frame. The jump stays until used() so that no tap is lost. */
    sample(dt){
      let x=0,y=0,tx=0,ty=0
      for(const k of keys){
        if(MOVE[k]){x+=MOVE[k][0];y+=MOVE[k][1]}
        if(TURN[k]){tx+=TURN[k][0];ty+=TURN[k][1]}
      }
      if(walk){x=walk.vx;y=walk.vy}
      const r=Math.hypot(x,y)
      state.x=r>1?x/r:x;state.y=r>1?y/r:y
      const fine=keys.has('KeyF')||keys.has('Enter')?.62:1
      state.yaw+=tx*2.5*fine*dt;state.pitch=clamp(state.pitch+ty*1.3*fine*dt,-1.1,1.1)
      state.fire=mouse||keys.has('KeyF')||keys.has('Enter')||[...pressed.values()].some(p=>p.id==='fire')
      state.jump=jumped
      return state
    },
    used(){jumped=false}
  }
}
