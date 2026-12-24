// Pointer and keyboard actions are consumed at the next physics step.
export function setupInput(surface,stick,pass,shot,active,cursor,pause){
  const keys=new Set()
  const input={x:0,z:0,pass:false,shot:false}
  const knob=stick.querySelector('span')
  let pointer
  function reset(){
    pointer=null
    keys.clear()
    input.x=input.z=0
    input.pass=input.shot=false
    knob.style.transform=''
  }
  function update(){
    if(!pointer)return
    const pad=pointer.pad
    const center=pad?pointer:cursor()
    const x=pointer.px-center.x,z=(pointer.py-center.z)/(pad?1:.756)
    const length=Math.hypot(x,z)
    const norm=Math.max(length,pad?pointer.radius:28)
    input.x=length<5?0:x/norm
    input.z=length<5?0:z/norm
    if(pad)knob.style.transform='translate('+input.x*pointer.radius+'px,'+input.z*pointer.radius+'px)'
  }
  function down(e){
    if(!active()||pointer||e.button!==0)return
    const pad=stick.contains(e.target)
    if(!pad&&e.target!==surface)return
    const rect=stick.getBoundingClientRect()
    pointer={id:e.pointerId,pad,px:e.clientX,py:e.clientY,
      x:rect.left+rect.width/2,z:rect.top+rect.height/2,radius:rect.width*.32}
    surface.setPointerCapture(e.pointerId)
    update()
  }
  surface.addEventListener('pointerdown',down)
  surface.addEventListener('pointermove',e=>{
    if(pointer?.id!==e.pointerId)return
    pointer.px=e.clientX
    pointer.py=e.clientY
    update()
  })
  for(const event of ['pointerup','lostpointercapture','pointercancel']){
    surface.addEventListener(event,e=>{
      if(e.pointerId!==pointer?.id)return
      pointer=null
      knob.style.transform=''
    })
  }
  function action(type){
    if(active())input[type]=true
  }
  for(const [button,type] of [[pass,'pass'],[shot,'shot']]){
    button.addEventListener('pointerdown',e=>{if(e.button===0)action(type)})
    button.addEventListener('click',e=>{if(e.detail===0)action(type)})
  }
  const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return
    if(e.code==='KeyP'||e.code==='Escape'){
      if(!e.repeat)pause()
      return
    }
    if(!active())return
    if(movement.includes(e.code)){
      keys.add(e.code)
    }else if(['Space','KeyJ','KeyK','KeyF'].includes(e.code)){
      if(!e.repeat)action(e.code==='Space'||e.code==='KeyJ'?'pass':'shot')
    }else return
    e.preventDefault()
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  const held=(a,b)=>+(keys.has(a)||keys.has(b))
  function sample(){
    if(pointer)update()
    else{
      const x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
      const z=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')
      const r=Math.hypot(x,z)||1
      input.x=x/r;input.z=z/r
    }
    return input
  }
  return {sample,reset}
}
