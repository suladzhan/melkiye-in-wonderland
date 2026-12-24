import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
mkdirSync('checks',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:560,height:360},hasTouch:true})
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>console.error(e))
  // Expose private simulation functions only inside this test page.
  await page.route('**/game.js*',async route=>{
    const res=await route.fetch()
    const code=(await res.text()).replace('requestAnimationFrame(animate);','return;')
    await route.fulfill({response:res,body:code+`
      window.testPickup=(v,action)=>{
        startGame()
        if(oranges!==0)throw Error('pickup score not reset')
        speed=v
        clearActiveSpawns()
        farthestRowZ=farthestBuildingZ=-200
        spawnOrange(1,-v*.38)
        if(action==='jump')doJump()
        if(action==='move')moveLane(1)
        for(let i=0;i<115;i++)update(STEP)
        return [oranges,activeOranges.length]
      }
      window.testRun=(v,action,type)=>{
        startGame()
        speed=v
        clearActiveSpawns()
        farthestRowZ=farthestBuildingZ=-200
        spawnObstacle(type,1,-v*.38)
        if(action==='jump')doJump()
        if(action==='slide')doSlide()
        if(action==='move')moveLane(1)
        for(let i=0;i<115 && gameState==='playing';i++) update(STEP)
        if(gameState==='crashing'){
          const frozen=distance
          const score=oranges
          const z=player.position.z
          if(collisionFrame(.2)||!document.querySelector('#gameover-screen').classList.contains('hidden')) throw Error('no hit animation')
          if(reduceMotion.matches){
            if(player.position.z!==z||!collisionFrame(.09))throw Error('reduced motion')
          }else{
            if(player.position.z<=z||collisionFrame(.19))throw Error('missing rebound')
            if(v===19){
              pickups.sync(activeOranges)
              renderer.render(scene,camera)
              window.impactImage=renderer.domElement.toDataURL('image/jpeg',.95)
            }
            if(!collisionFrame(.61))throw Error('hit timing')
          }
          if(frozen!==distance||score!==oranges)throw Error('score changed during impact')
          gameOver()
        }
        return gameState
      }
      window.lane=()=>playerLane
      window.special=(id,v,action,type)=>{
        pickCharacter(id)
        speed=v
        if(id==='osman'){
          clearActiveSpawns()
          farthestRowZ=farthestBuildingZ=-200
          spawnObstacle(type,1,-v*.38)
          perform(action)
        }else{
          perform('jump')
          perform('slide')
          if(isJumping||isSliding)throw Error('manual car jump')
        }
        let high=0,low=0
        while(gameState==='playing'&&distance<(id==='osman'?v:49)){
          update(STEP)
          high=Math.max(high,player.position.y)
          low=Math.min(low,player.position.y)
          if(duck)throw Error('crouching in special mode')
        }
        const result={state:gameState,high,low,y:player.position.y}
        if(gameState==='crashing'){collisionFrame(1);gameOver()}
        return result
      }
    `})
  })
  await page.goto('http://127.0.0.1:5173/')
  await page.click('#btn-start')
  await page.click('#mode-runner')
  await page.click('[data-id=muhammad]')
  await page.emulateMedia({reducedMotion:'no-preference'})
  for(const speed of [12,19,26]){
    for(const action of ['collect','jump','move']){
      const result=await page.evaluate(args=>window.testPickup(...args),[speed,action])
      assert.deepEqual(result,action==='collect'?[1,0]:[0,1],[speed,action].join(' '))
    }
    for(const [type,action,success] of [
      ['low','jump',true],['low','slide',false],['mid','slide',true],
      ['mid','jump',false],['wide','jump',false],['wide','move',true]
    ]){
      const state=await page.evaluate(args=>window.testRun(...args),[speed,action,type])
      assert.equal(state,success?'playing':'gameover',[speed,type,action].join(' '))
      if(speed===19&&!success){
        const data=await page.evaluate(()=>window.impactImage)
        writeFileSync('checks/impact-'+type+'.jpg',Buffer.from(data.split(',')[1],'base64'))
      }
    }
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  assert.deepEqual(await page.evaluate(()=>window.testPickup(26,'collect')),[1,0])
  assert.equal(await page.evaluate(()=>window.testRun(19,'slide','low')),'gameover')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.click('#btn-restart')
  await page.keyboard.press('Escape')
  await page.click('#btn-pause-restart')
  const client=await page.context().newCDPSession(page)
  for(const [type,x] of [['touchStart',300],['touchMove',120],['touchEnd',0]]){
    await client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:210}]:[]})
  }
  assert.equal(await page.evaluate(()=>window.lane()),0)
  for(const v of [12,19,26]){
    for(const [action,type] of [['jump','low'],['slide','mid']]){
      const result=await page.evaluate(a=>special('osman',...a),[v,action,type])
      assert.equal(result.state,'playing')
      assert.ok(action==='jump'?result.high>2:result.low< -2)
      assert.equal(result.y,0)
    }
    const car=await page.evaluate(v=>special('arslan_abdulla',v),v)
    assert.equal(car.state,'playing')
    assert.ok(car.high>2)
    assert.equal(car.y,0)
  }
  console.log('9 flight, dive and ramp scenarios passed')
  console.log('10 pickup scenarios, 18 collision scenarios, reduced motion, restart and touchscreen lane change passed')
}finally{await browser.close()}
