const controls={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',Space:'brake',
  ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'}

export function bindDrive(active,escape,camera){
  const held=new Map(),input={}
  const buttons=[...document.querySelectorAll('#gp-pedals button')]
  function update(){
    const actions=new Set(held.values())
    for(const btn of buttons){
      const action=btn.dataset.drive
      input[action]=actions.has(action)
      btn.classList.toggle('held',input[action])
    }
  }
  function reset(){held.clear();update()}
  function release(id){if(held.delete(id))update()}
  for(const btn of buttons){
    btn.onpointerdown=e=>{
      if(!active()||e.button!==0)return
      e.preventDefault()
      btn.setPointerCapture(e.pointerId)
      held.set(e.pointerId,btn.dataset.drive)
      update()
    }
    btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>release(e.pointerId)
    btn.oncontextmenu=e=>e.preventDefault()
  }
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(!e.repeat&&(e.code==='Escape'||e.code==='KeyP'))escape()
    if(!active())return
    if(!e.repeat&&e.code==='KeyC')camera()
    if(!controls[e.code])return
    e.preventDefault()
    if(!e.repeat){held.set(e.code,controls[e.code]);update()}
  })
  window.addEventListener('keyup',e=>release(e.code))
  for(const type of ['resize','orientationchange','blur'])window.addEventListener(type,reset)
  return {input,reset}
}
