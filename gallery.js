import * as THREE from 'three'
import {releaseBody} from './skinning.js'
import {rider,rig} from './cast.js'
import zoomIcon from 'lucide-static/icons/zoom-in.svg?raw'

// Share the game context. Only advance the preview while the dialog is open.
export function setupGallery(renderer,choose){
  const dialog=document.querySelector('#viewer')
  const canvas=dialog.querySelector('canvas')
  const context=canvas.getContext('2d')
  const close=dialog.querySelector('.close')
  const range=dialog.querySelector('input')
  const scene=new THREE.Scene()
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,20)
  const key=new THREE.DirectionalLight(0xffefd9,2.2)
  key.position.set(-3,5,4)
  const rim=new THREE.DirectionalLight(0xffe1c1,2.6)
  rim.position.set(2,5,-3)
  scene.add(key,rim,new THREE.HemisphereLight(0xffffff,0xffe6ce,1.65))
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  const viewport=new THREE.Vector2()
  let model,id,angle,drag,pose,frame,start,last
  function draw(){
    if(!model)return
    const now=performance.now()
    last=now
    model.rotation.y=Math.PI+angle
    pose({time:(now-start)/1000,preview:true,still:still.matches})
    const zoom=Number(range.value)
    const car=id==='arslan_abdulla'
    const tandem=id==='muhammad'
    const centers={anisa:1.818,osman:1.591,muhammad:1.69,aklima:1.625,arslan_abdulla:1.274}
    const mix=Math.min(1,(zoom-1)/1.48)
    // Follow the midpoint between the two seats and keep both faces in frame.
    const size=(car?2.02:id==='osman'?1.48:1.22)/zoom+(tandem ? .16*mix : 0)
    const y=THREE.MathUtils.lerp(car?.904:1.081,centers[id],mix)
    const x=id==='aklima'?mix*(-.106*Math.cos(angle)+.093*Math.sin(angle)):
      tandem ? -.265*mix*Math.sin(angle) : 0
    camera.position.set(x,y+.95/zoom,6)
    camera.lookAt(x,y,0)
    camera.top=camera.right=size
    camera.bottom=camera.left=-size
    camera.updateProjectionMatrix()
    if(renderer.getSize(viewport).x!==670||viewport.y!==670)renderer.setSize(670,670,false)
    renderer.render(scene,camera)
    context.clearRect(0,0,canvas.width,canvas.height)
    context.drawImage(renderer.domElement,0,0,canvas.width,canvas.height)
  }
  function preview(now){
    if(!dialog.open)return
    if(!document.hidden&&!still.matches&&now-last>=1000/30)draw()
    frame=requestAnimationFrame(preview)
  }
  function show(c,tone){
    id=c.id
    model=rider(id)
    scene.add(model)
    pose=rig(model)
    start=performance.now()
    angle={muhammad:-1.02,anisa:-.86,osman:-.48,arslan_abdulla:-.61}[id]??0
    range.value='1'
    dialog.style.setProperty('--tone',tone)
    dialog.querySelector('h2').textContent=c.name
    dialog.showModal()
    draw()
    frame=requestAnimationFrame(preview)
  }
  dialog.addEventListener('close',()=>{
    cancelAnimationFrame(frame)
    scene.remove(model)
    releaseBody(model)
    drag=model=pose=null
    renderer.setSize(innerWidth,innerHeight)
    // Resizing the renderer clears the drawing buffer.
    if(dialog.returnValue==='play')choose(id)
  })
  close.onclick=()=>dialog.close('back')
  dialog.querySelector('.launch').onclick=()=>dialog.close('play')
  dialog.addEventListener('cancel',()=>{dialog.returnValue='back'})
  range.oninput=draw
  dialog.querySelector('.left').onclick=()=>{angle-=Math.PI/8;draw()}
  dialog.querySelector('.right').onclick=()=>{angle+=Math.PI/8;draw()}
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,angle,id:e.pointerId}
  }
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    angle=drag.angle+(e.clientX-drag.x)*5/canvas.clientWidth
    draw()
  }
  canvas.onlostpointercapture=()=>{drag=null}
  return (c,tone)=>{
    const btn=document.createElement('button')
    btn.className='view-model'
    btn.innerHTML=zoomIcon
    btn.setAttribute('aria-label','Рассмотреть героя — '+c.name)
    btn.onclick=()=>show(c,tone)
    return btn
  }
}

