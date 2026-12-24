import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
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
 for(const id of ['muhammad','anisa','osman']){
   const data=await p.locator('[data-id='+id+'] .portrait').getAttribute('src')
   writeFileSync('checks/front-'+id+'.png',Buffer.from(data.split(',')[1],'base64'))
 }
}finally{await browser.close()}
