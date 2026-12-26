// iPhones ignore the zoom limits of the viewport tag, and a held finger opens the image menu on Android.
export function lockZoom(){
  for(const type of ['gesturestart','gesturechange'])document.addEventListener(type,e=>e.preventDefault(),{passive:false})
  document.addEventListener('contextmenu',e=>{if(e.pointerType==='touch')e.preventDefault()})
}
export function bindControls(canvas,active,perform){
  const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
    ArrowUp:'jump',KeyW:'jump',Space:'jump',ArrowDown:'slide',KeyS:'slide'}
  let contact
  const reset=()=>{contact=null}
  canvas.addEventListener('pointerdown',e=>{
    if(!active()||!e.isPrimary||e.button!==0)return
    contact={id:e.pointerId,x:e.clientX,y:e.clientY}
    canvas.setPointerCapture(e.pointerId)
  })
  function swipe(e){
    if(!active()||contact?.id!==e.pointerId)return
    const dx=e.clientX-contact.x,dy=e.clientY-contact.y
    if(Math.max(Math.abs(dx),Math.abs(dy))<26)return
    reset()
    perform(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy<0?'jump':'slide'))
  }
  canvas.addEventListener('pointermove',swipe)
  canvas.addEventListener('pointerup',swipe)
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(type,e=>{if(contact?.id===e.pointerId)reset()})
  }
  for(const type of ['blur','resize','orientationchange'])window.addEventListener(type,reset)
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return
    if(e.code==='Escape'||e.code==='KeyP'){perform('pause');return}
    if(!active()||!keys[e.code])return
    e.preventDefault()
    perform(keys[e.code])
  })
  return reset
}
