// Keyboard, mouse and any number of fingers feed one set of actions per step.
const KEYS={KeyJ:'jab',KeyK:'cross',KeyU:'hook',KeyI:'upper',KeyL:'low',KeyO:'high'}
const MOVE=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']

export function setupInput({surface,stick,actions,rise,active,down,pause,skip}){
  const keys=new Set()
  const out={x:0,y:0,attack:null,block:false,dodge:null,effort:0}
  const knob=stick.querySelector('span')
  let finger=null,shield=new Set(),turn=1
  function release(){
    finger=null
    knob.style.transform=''
    stick.style.translate=''
    stick.classList.remove('held')
  }
  function reset(){
    keys.clear();shield.clear();release()
    Object.assign(out,{x:0,y:0,attack:null,block:false,dodge:null,effort:0})
  }
  function direction(){
    if(finger)return finger.v
    const held=(a,b)=>+(keys.has(a)||keys.has(b))
    const x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),y=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
    const r=Math.hypot(x,y)||1
    return {x:x/r,y:y/r}
  }
  function slip(side){
    const v=direction()
    if(!side){
      if(v.y<-.45&&Math.abs(v.x)<.6)side='back'
      else if(Math.abs(v.x)>.25)side=v.x<0?'left':'right'
      else side=(turn*=-1)<0?'left':'right'
    }
    out.dodge=side
  }
  function act(id){
    if(down()){out.effort++;return}
    if(!active())return
    if(id==='dodge')slip()
    else if(id!=='block')out.attack=id
  }
  surface.addEventListener('contextmenu',e=>e.preventDefault())
  surface.addEventListener('pointerdown',e=>{
    if(down()){out.effort++;return}
    if(!active())return
    if(e.pointerType==='mouse'){
      if(e.button===0)out.attack='jab'
      else if(e.button===2)out.attack='cross'
      return
    }
    // The stick appears under the left thumb, wherever it lands.
    if(finger||e.clientX>innerWidth*.46)return
    const box=stick.getBoundingClientRect()
    const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
    const near=Math.hypot(x,y)<box.width*.6
    if(!near)stick.style.translate=x+'px '+y+'px'
    finger={id:e.pointerId,x:near?box.left+box.width/2:e.clientX,y:near?box.top+box.height/2:e.clientY,r:box.width*.34,v:{x:0,y:0}}
    stick.classList.add('held')
    surface.setPointerCapture(e.pointerId)
    drag(e)
  })
  function drag(e){
    if(finger?.id!==e.pointerId)return
    let x=(e.clientX-finger.x)/finger.r,y=(e.clientY-finger.y)/finger.r
    const r=Math.hypot(x,y)
    if(r>1){x/=r;y/=r}
    finger.v=r<.16?{x:0,y:0}:{x,y:-y}
    knob.style.transform=`translate(${x*finger.r}px,${y*finger.r}px)`
  }
  surface.addEventListener('pointermove',drag)
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    surface.addEventListener(type,e=>{if(finger?.id===e.pointerId)release()})
  for(const button of actions.querySelectorAll('button')){
    const id=button.dataset.act
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0)return
      if(id==='block'&&active()){
        shield.add(e.pointerId)
        button.setPointerCapture(e.pointerId)
      }
      act(id)
    })
    for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>shield.delete(e.pointerId))
    button.addEventListener('click',e=>{if(e.detail===0)act(id)}) // Assistive technology.
    button.addEventListener('contextmenu',e=>e.preventDefault())
  }
  rise.addEventListener('pointerdown',()=>{if(down())out.effort++})
  rise.addEventListener('click',e=>{if(e.detail===0&&down())out.effort++})
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return
    if(e.code==='KeyP'||e.code==='Escape'){
      if(!e.repeat)pause()
      return
    }
    if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&skip()){e.preventDefault();return}
    if(down()){
      if(!e.repeat&&(KEYS[e.code]||e.code==='Space')){out.effort++;e.preventDefault()}
      return
    }
    if(!active())return
    if(MOVE.includes(e.code))keys.add(e.code)
    else if(e.code==='Space')keys.add('Space')
    else if(KEYS[e.code]){if(!e.repeat)out.attack=KEYS[e.code]}
    else if(e.code==='KeyQ'||e.code==='KeyE'){if(!e.repeat)slip(e.code==='KeyQ'?'left':'right')}
    else return
    e.preventDefault()
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  return {
    reset,
    sample(){
      const v=direction()
      out.x=v.x;out.y=v.y
      out.block=keys.has('Space')||shield.size>0
      return out
    },
    used(){out.attack=out.dodge=null;out.effort=0}
  }
}
