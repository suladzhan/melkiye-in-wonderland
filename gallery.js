import * as THREE from 'three'
import {releaseBody} from './skinning.js'
import {rider} from './cast.js'
import zoomIcon from 'lucide-static/icons/zoom-in.svg?raw'

// The main WebGL context is idle during selection. Draw on demand and copy
// the result into the dialog instead of keeping a second GPU context alive.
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
  let model,id,angle,drag
  function draw(){
    if(!model)return
    const zoom=Number(range.value)
    const size=(id==='arslan_abdulla'?1.92:1.26)/zoom
    const centers={anisa:1.84,osman:1.56,muhammad:1.8,aklima:1.54,arslan_abdulla:1.35}
    const y=1.07+(centers[id]-1.07)*Math.min(1,(zoom-1)/1.42)
    camera.position.set(0,y+.74/zoom,6)
    camera.lookAt(0,y,0)
    camera.top=camera.right=size
    camera.bottom=camera.left=-size
    camera.updateProjectionMatrix()
    model.rotation.y=Math.PI+angle
    renderer.setSize(670,670,false)
    renderer.render(scene,camera)
    context.clearRect(0,0,canvas.width,canvas.height)
    context.drawImage(renderer.domElement,0,0,canvas.width,canvas.height)
  }
  function show(c,tone){
    id=c.id
    model=rider(id)
    scene.add(model)
    angle=0
    range.value='1'
    dialog.style.setProperty('--tone',tone)
    dialog.querySelector('h2').textContent=c.name
    dialog.showModal()
    draw()
  }
  dialog.addEventListener('close',()=>{
    scene.remove(model)
    releaseBody(model)
    drag=model=null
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

