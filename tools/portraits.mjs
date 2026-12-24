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
 await p.click('#mode-runner')
 await p.waitForSelector('.char-card',{timeout:12000})
 await p.screenshot({path:'checks/lineup.jpg',quality:91})
 await p.evaluate(async()=>{await (await import('/cast.js')).loadCast()})
 for(const id of ['muhammad','aklima','anisa','osman','arslan_abdulla']){
   const data=await p.locator('[data-id='+id+'] .portrait').getAttribute('src')
   writeFileSync('checks/front-'+id+'.png',Buffer.from(data.split(',')[1],'base64'))
   const report=await p.evaluate(async id=>{
     const {rider,rig}=await import('/cast.js')
     const {releaseBody}=await import('/skinning.js')
     const portrait=rider(id)
     const model=rider(id,'chase'),pose=rig(model)
     const point=model.position.clone()
     let heads=0,skins=0,eyes=0
     portrait.traverseVisible(node=>{
       if(node.name.startsWith('Head'))heads++
       if(node.isSkinnedMesh)skins++
       if(node.morphTargetDictionary?.Blink===0)eyes++
     })
     releaseBody(portrait)
     function bounds(action){
       pose({time:1.432,distance:7.7,...action})
       model.updateMatrixWorld(true)
       let low=Infinity,high=-Infinity
       model.traverseVisible(o=>{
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
     let tandem
     if(id==='muhammad'){
       const front=model.getObjectByName('Seat0'),back=model.getObjectByName('Seat6')
       tandem={
         chase:['0','6'].every(i=>model.getObjectByName('Chase'+i).visible &&
                                  !model.getObjectByName('Portrait'+i).visible),
         behind:back.parent===front.parent&&back.position.z>front.position.z,
         scale:back.scale.y/front.scale.y,
         lower:model.getObjectByName('Head6').getWorldPosition(point).y <
               model.getObjectByName('Head0').getWorldPosition(point).y
       }
     }
     const dessert=cone&&point.set(0,1,0).transformDirection(cone.matrixWorld).z
     releaseBody(model)
     return {heads,skins,eyes,standing,lean,slides,airborne,dessert,tandem}
   },id)
   console.log(id,report)
   assert.equal(report.heads,id==='arslan_abdulla'||id==='muhammad'?2:1)
   if(id==='muhammad'){
     assert.ok(report.tandem.chase,'Both riders use the simpler heads in the chase view')
     assert.ok(report.tandem.behind,'Amina sits behind Muhammad on the same mount')
     assert.ok(report.tandem.lower&&report.tandem.scale>0&&report.tandem.scale<1,'Amina is smaller')
   }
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
