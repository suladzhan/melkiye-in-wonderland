import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('checks',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',console.error)
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 await p.goto('http://127.0.0.1:5173/')
 await p.click('#btn-start')
 await p.waitForSelector('.char-card',{timeout:12000})
 await p.screenshot({path:'checks/lineup.jpg',quality:91})
 await p.evaluate(async()=>{await (await import('/cast.js')).loadCast()})
 for(const id of ['muhammad','aklima','anisa','osman','arslan_abdulla']){
   const data=await p.locator('[data-id='+id+'] .portrait').getAttribute('src')
   writeFileSync('checks/front-'+id+'.png',Buffer.from(data.split(',')[1],'base64'))
   const report=await p.evaluate(async id=>{
     const {rider,rig}=await import('/cast.js')
     const {releaseBody}=await import('/skinning.js')
     const model=rider(id),pose=rig(model)
     const point=model.position.clone()
     let heads=0,skins=0,eyes=0
     model.traverse(node=>{
       if(node.name.startsWith('Head'))heads++
       if(node.isSkinnedMesh)skins++
       if(node.morphTargetDictionary?.Blink===0)eyes++
     })
     function bounds(action){
       pose({time:1.432,distance:7.7,...action})
       model.updateMatrixWorld(true)
       let low=Infinity,high=-Infinity
       model.traverse(o=>{
         if(!o.isMesh)return
         for(let i=0;i<o.geometry.attributes.position.count;i++){
           o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld)
           low=Math.min(low,point.y)
           high=Math.max(high,point.y)
         }
       })
       return [low,high]
     }
     const standing=bounds({}),lean=bounds({lean:1})
     const slides=[],airborne=[]
     if(id!=='arslan_abdulla'){
       for(const side of [-1,0,1]){
         slides.push(bounds({duck:1,lean:side,time:2.17+side})[1])
         airborne.push(bounds({lift:1,lean:side})[0]+2)
       }
     }
     const cone=model.getObjectByName('Waffle')
     pose({time:0,preview:true})
     model.updateMatrixWorld(true)
     const dessert=cone&&point.set(0,1,0).transformDirection(cone.matrixWorld).z
     releaseBody(model)
     return {heads,skins,eyes,standing,lean,slides,airborne,dessert}
   },id)
   console.log(id,report)
   assert.equal(report.heads,id==='arslan_abdulla'?2:1)
   assert.equal(report.eyes,report.heads*2)
   assert.ok(report.skins>=report.heads*3)
   assert.ok(report.standing[1]>1.5&&report.lean[1]>1.5)
   if(id==='muhammad'||id==='arslan_abdulla'){
     assert.ok(Math.abs(report.standing[0])<.001&&Math.abs(report.lean[0])<.001,'road contact for '+id)
   }
   assert.ok(report.slides.every(height=>height<1.55),'slide clearance for '+id)
   assert.ok(report.airborne.every(height=>height>1),'jump clearance for '+id)
   if(id==='anisa')assert.ok(report.dessert<-.99,'ice cream points forward')
 }
}finally{await browser.close()}
