import * as T from 'three'
import {familyHead,stadiumLights} from '../football/players.js'
import {paintCar} from './models.js'
import {DRIVERS,MODES,clock} from './race.js'

const $=name=>document.getElementById('gp-'+name)
const svg='http://www.w3.org/2000/svg'

export function mapTrack(track,element){
  const xs=track.points.map(p=>p.x),zs=track.points.map(p=>p.z)
  const x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,h=Math.max(...zs)-z
  const scale=Math.min(142/w,94/h)
  function point(p){return [80+(p.x-x-w/2)*scale,56+(p.z-z-h/2)*scale]}
  element.setAttribute('viewBox','0 0 160 112')
  const line=document.createElementNS(svg,'path')
  line.setAttribute('d','M'+track.points.filter((_,i)=>i%6===0).map(p=>point(p).map(Math.round).join(',')).join(' ')+'Z')
  line.setAttribute('stroke','currentColor');line.setAttribute('fill','none')
  line.setAttribute('stroke-linejoin','round')
  element.replaceChildren(line)
  return point
}

function thumbnail(renderer,scene,camera,width,height){
  renderer.setSize(width,height,false)
  renderer.render(scene,camera)
  return renderer.domElement
}

export function garage(renderer,source,tracks,selection,save){
  const stage=new T.Scene()
  stadiumLights(stage)
  const camera=new T.OrthographicCamera(-.422,.422,.422,-.422,.1,8)
  camera.position.set(0,.043,3)
  const suit=new T.Mesh(new T.SphereGeometry(.42,28,16),new T.MeshStandardMaterial())
  suit.scale.set(1,.55,.5);suit.position.y=-.491
  stage.add(suit)
  const carCamera=new T.PerspectiveCamera(23,760/386,.1,40)
  carCamera.position.set(6.48,2.83,4.79)
  carCamera.lookAt(0,.35,.19)
  const canvas=$('car'),ctx=canvas.getContext('2d')
  let lastDriver=-1
  function refresh(){
    const driver=DRIVERS[selection.driver]
    $('name').textContent=driver.name+' · '+driver.year
    $('number').textContent=driver.number
    $('setup').style.setProperty('--paint',driver.color)
    const time=save.best(selection.key())
    $('record').textContent=time?clock(time/1000):'—'
    for(const [id,field] of [['drivers','driver'],['tracks','track'],['levels','level']]){
      for(const [n,b] of [...$(id).children].entries())b.setAttribute('aria-pressed',String(n===selection[field]))
    }
    if(lastDriver!==selection.driver){
      const {car,dispose}=paintCar(source,driver)
      stage.add(car)
      ctx.clearRect(0,0,canvas.width,canvas.height)
      ctx.drawImage(thumbnail(renderer,stage,carCamera,760,386),0,0,760,386)
      lastDriver=selection.driver
      car.removeFromParent()
      dispose()
      renderer.setSize(innerWidth,innerHeight)
    }
  }
  function button(group,field,i){
    const b=document.createElement('button')
    b.onclick=()=>{selection[field]=i;refresh()}
    $(group).append(b)
    return b
  }
  DRIVERS.forEach((d,i)=>{
    const b=button('drivers','driver',i)
    b.title=d.name+' · '+d.year
    const head=familyHead(d.head)
    head.position.set(0,.04,0)
    head.rotation.set(0,Math.PI+.18,0)
    suit.material.color.set(d.color)
    stage.add(head)
    const photo=new Image()
    photo.alt=d.name
    photo.src=thumbnail(renderer,stage,camera,138,138).toDataURL()
    b.append(photo)
    head.removeFromParent()
  })
  suit.removeFromParent()
  suit.geometry.dispose();suit.material.dispose()
  renderer.setSize(innerWidth,innerHeight)
  MODES.forEach((m,i)=>{button('levels','level',i).textContent=m.name})
  tracks.forEach((track,i)=>{
    const b=button('tracks','track',i)
    b.innerHTML='<svg aria-hidden="true"></svg><span>'+track.config.name+'<small>'+
      (track.length/1000).toFixed(2).replace('.',',')+' км</small></span>'
    mapTrack(track,b.firstChild)
  })
  return refresh
}
