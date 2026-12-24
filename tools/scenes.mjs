import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
mkdirSync('checks',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1060,height:640}})
p.on('pageerror',e=>console.log('error',e))
p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.route('**/game.js*',async route=>{
 const res=await route.fetch()
 const code=(await res.text()).replace('requestAnimationFrame(animate);','return;').replace('if(hit) crash(hit);','')
 await route.fulfill({response:res,body:code+`
   window.preview=(id,metres)=>{
     if(currentCharacter?.id!==id)pickCharacter(id)
     while(distance<metres)update(STEP)
     updateHUD()
     pickups.sync(activeOranges)
     renderer.render(scene,camera)
     return [renderer.info.render.calls,renderer.info.render.triangles]
   }
 `})
})
await p.goto('http://127.0.0.1:5173/')
await p.click('#btn-start')
await p.click('#mode-runner')
for(const id of ['muhammad','anisa','aklima','osman','arslan_abdulla']){
 for(const d of [12,63]){
  console.log(id,d,await p.evaluate(([key,m])=>window.preview(key,m),[id,d]))
  await p.screenshot({path:'checks/'+id+d+'.jpg',quality:88})
 }
}
}finally{await browser.close()}
