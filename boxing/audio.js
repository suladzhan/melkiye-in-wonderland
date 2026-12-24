import {addSounds,ambience,sound} from '../effects.js'
import {MOVES} from './rules.js'

const names=['punch1','punch2','punch3','heavy1','heavy2','kick1','kick2','block1','block2','whoosh1','whoosh2','fall','bell','clack','crowd','roar','walkout']
const numbers=['','Раз','Два','Три','Четыре','Пять','Шесть','Семь','Восемь','Девять','Аут']
const ordinal=['','первый','второй','третий','четвёртый','пятый','шестой','седьмой','восьмой','девятый','десятый']
const pick=(id,n)=>id+(1+Math.floor(Math.random()*n))

export function ringAudio(settings){
  addSounds(Object.fromEntries(names.map(n=>['bx-'+n,'boxing/'+n])))
  const play=(id,volume,pan=0,rate=1)=>sound('bx-'+id,rate*(.95+Math.random()*.1),volume,pan)
  let crowd,music,heat=.2,paused=false
  // A Russian voice announces the bout where the device has one installed.
  // Cloud voices are skipped, because they would send the names to a server.
  function say(text,rate=1,pitch=.86){
    const speech=window.speechSynthesis
    if(!speech||settings.muted||settings.volume<=0)return
    const voice=speech.getVoices().find(v=>v.localService&&/^ru/i.test(v.lang))
    if(!voice)return
    speech.cancel()
    const line=new SpeechSynthesisUtterance(text)
    Object.assign(line,{voice,lang:voice.lang,rate,pitch,volume:Math.min(1,settings.volume*1.2)})
    speech.speak(line)
  }
  function event(e,m){
    const [hero,rival]=m.fighters
    const pan=e.id&&MOVES[e.id]?MOVES[e.id].side*.28*(e.by===0||e.who===0&&e.type==='swing'?1:-1):0
    switch(e.type){
      case 'swing':play(pick('whoosh',2),MOVES[e.id].kick?.3:.16,pan,MOVES[e.id].kick?.8:1.15);break
      case 'miss':play(pick('whoosh',2),.3,pan,.85);break
      case 'hit':
        if(MOVES[e.id].kick)play(pick('kick',2),Math.min(1,.62+e.damage*.05),pan)
        else if(e.heavy)play(pick('heavy',2),Math.min(1,.6+e.damage*.06),pan)
        else play(pick('punch',3),.5+Math.min(.3,e.damage*.06),pan)
        heat=Math.min(1,heat+.05+e.damage*.03)
        if(e.counter||e.damage>5.4)play('roar',.3)
        break
      case 'block':play(pick('block',2),.55,pan);break
      case 'break':play('heavy1',.5,0,.8);break
      case 'evade':heat=Math.min(1,heat+.08);break
      case 'down':play('fall',.95);play('roar',.75);heat=1;break
      case 'count':say(numbers[e.n],1.15,.8);play('clack',.12,0,.7);break
      case 'walk':case 'present':
        if(e.type==='present')say(e.who?`В синем углу ринга! ${rival.name}! ${rival.data.nick}!`:`В красном углу ринга! ${hero.name}! ${hero.data.style}!`,.98)
        play('roar',e.who?.4:.7)
        break
      case 'bell':say('Раунд '+ordinal[m.round],1.05);heat=.35;break
      case 'fight':if(!e.again)play('bell',.8);say('Бой!',1.2,.8);break
      case 'gong':play('bell',.8);setTimeout(()=>{if(crowd)play('bell',.8)},330);heat=.55;break
      case 'last':play('clack',.6);break
      case 'stop':
        play('bell',.7);play('roar',.95);heat=1
        if(e.method!=='Решение судей')say(e.method==='ТКО'?'Технический нокаут!':'Нокаут!',1,.8)
        break
      case 'result':
        play('roar',.9);heat=1
        say(e.winner===null?'Ничья!':'Победитель — '+m.fighters[e.winner].name+'!',.95)
    }
  }
  function frame(dt,m){
    if(!crowd)return
    heat+=((m.phase==='rest'?.22:.18)-heat)*(1-Math.exp(-.28*dt))
    const show=m.phase==='walk'||m.phase==='present'
    crowd.set(paused?0:.09+.34*heat)
    music.set(paused?0:show?.5:m.phase==='touch'?.14:m.phase==='result'?.3:0)
  }
  return {
    event,frame,
    start(){this.stop();crowd=ambience('bx-crowd');music=ambience('bx-walkout');heat=.4;paused=false},
    pause(value){paused=value;if(value)window.speechSynthesis?.cancel();if(crowd&&value){crowd.set(0);music.set(0)}},
    stop(){crowd?.stop();music?.stop();crowd=music=null;window.speechSynthesis?.cancel()}
  }
}
