import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
mkdirSync('checks',{recursive:true})
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--js-flags=--expose-gc']})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.on('pageerror',console.error)
await p.route('**/game.js*',async route=>{
 const res=await route.fetch()
 const code=(await res.text()).replace('requestAnimationFrame(animate);','return;')
 await route.fulfill({response:res,body:code+`
 window.profile=async(count)=>{
   const gl=renderer.getContext()
   const info=()=>({...renderer.info.memory,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,heap:performance.memory?.usedJSHeapSize})
   const begin=performance.getEntriesByType('resource').reduce((t,e)=>t+e.transferSize,0)
   const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   const data=[]
   for(let i=0;i<18;i++){
     await frame()
     const start=performance.now()
     for(let j=0;j<2;j++)update(STEP)
     pickups.sync(activeOranges);renderer.render(scene,camera)
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
     if(i>=3)data.push(performance.now()-start)
   }
   window.gc?.()
   const before=info()
   let rounds=0
   for(let i=0;i<count;i++){
     if(gameState==='crashing'){collisionFrame(1);gameOver()}
     if(gameState!=='playing'){startGame();rounds++}
     update(STEP)
     if(i%2400===0){pickups.sync(activeOranges);renderer.render(scene,camera);await frame()}
   }
   window.gc?.()
   return {begin,medianMs:data.sort((a,b)=>a-b)[7],before,after:info(),rounds,seconds:count/120,device:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
 }
 `})
})
await p.goto('http://127.0.0.1:5173/')
await p.click('#btn-start')
await p.click('#mode-runner')
await p.click('[data-id=aklima]')
const result=await p.evaluate(n=>window.profile(n),Number(process.argv[3]||0))
console.log(result)
writeFileSync('checks/'+process.argv[2]+'.json',JSON.stringify(result,null,2))
}finally{await b.close()}
