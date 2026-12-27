import {trainSound} from './sound.js'
import {Service} from './service.js'
import {views} from './tour.js'
import {world} from './world.js'
import {instruments} from './hud.js'
import {save} from './save.js'
export function mount(host,settings,exit){
 const {root,$,display:render}=instruments(host)
 const controller=new AbortController(),{signal}=controller
 let handle,savedAt=0,hide=0

 function checkpoint(){
  if(started)save(sim)
 }
 function close(){
  if(signal.aborted)return
  try{checkpoint();cancelAnimationFrame(handle);controller.abort();ac?.close().catch(()=>{})}finally{exit()}
 }
 $('home').onclick=close
 window.addEventListener('pagehide',checkpoint,{signal})
const data=settings.saved?.line??settings.line??null
let draw
try{draw=world($('screen'),settings.quality,signal,data,settings.styles)}catch(error){controller.abort();throw error}
let sim=settings.saved??new Service(settings.west,data,true,settings.from),started=false,paused=false,yaw=0
let ac,mix
function sound(){
 if(ac){ac.resume().catch(()=>{});return}
 try{ac=new AudioContext()}catch{return}
 mix=trainSound(ac)
}
function chime(){
 if(!ac)return
 for(const [i,f] of [740,588,494].entries()){
  const t=ac.currentTime+i*.32,o=ac.createOscillator(),g=ac.createGain()
  o.frequency.value=f;g.gain.setValueAtTime(.052,t);g.gain.exponentialRampToValueAtTime(.0001,t+.68)
  o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.71)
 }
}
let place=-1,warp=1,mode=0,cam=0,opening=1
const done=()=>['done','missed'].includes(sim.phase)
const display=()=>render(sim,{paused,place,warp,mode,hide,cam})
function tour(n){
 place=(n+views.length)%views.length
 const [type,title,s,angle,note]=views[place]
 $('type').textContent=type;$('title').textContent=title;$('note').textContent=note
 display()
}
$('tour').onclick=()=>tour(0)
$('prev').onclick=()=>tour(place-1)
$('next').onclick=()=>tour(place+1)
$('resume').onclick=()=>{if(!started){close();return}place=-1;display()}
function start(auto){
 sound();started=true;sim.auto=auto

}
function reset(west=sim.west){
 save(null,data);sim=new Service(west,data,true,west===sim.west?sim.from:0);paused=false;cam=yaw=0;warp=1;opening=1
 start(settings.automatic);display()
}
function toggle(){
 if(done()||paused||!started)return
 sim.toggleAuto()
}
function horn(){
 if(!ac)return
 for(const f of [355,445]){
  const o=ac.createOscillator(),g=ac.createGain()
  o.type='triangle';o.frequency.value=f;g.gain.value=.045
  g.gain.setTargetAtTime(0,ac.currentTime+.36,.08)
  o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.9)
 }
}
function pause(value){paused=value;display();if(paused)$('back').focus()}
$('play').onclick=toggle
$('horn').onclick=horn
$('pause').onclick=()=>pause(true)
$('restart').textContent='Restart this ride'
$('restart').onclick=()=>reset()
$('quit').onclick=close
$('back').onclick=()=>done()?reset(sim.phase==='done'?!sim.west:sim.west):pause(false)
$('view').onclick=()=>{cam=(cam+1)%3;yaw=0}
$('warp').onclick=()=>warp=warp===4?1:warp*2
$('map').onclick=()=>mode=(mode+1)%3
$('power').onclick=()=>sim.control(Math.round(sim.t.notch)+1)
$('zero').onclick=()=>sim.control(0)
$('brake').onclick=()=>sim.control(Math.round(sim.t.notch)-1)
$('door').onclick=()=>{const was=sim.phase;sim.doors();if(was==='boarding'&&sim.phase==='closing')chime()}
$('emergency').onclick=()=>sim.setEmergency(!sim.emergency)
const h=$('handle')
function drag(e){
 const r=h.getBoundingClientRect()
 sim.control(Math.round((.5-(e.clientY-r.top)/r.height)*16.5))
}
h.onpointerdown=e=>{h.setPointerCapture(e.pointerId);drag(e)}
h.onpointermove=e=>{if(h.hasPointerCapture(e.pointerId))drag(e)}
const canvas=$('screen')
let pointer=0
canvas.onpointerdown=e=>{pointer=e.clientX;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){yaw=Math.max(-1.45,Math.min(1.45,yaw+(e.clientX-pointer)*.005));pointer=e.clientX}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started){pause(true);checkpoint()}},{signal})
addEventListener('keyup',e=>e.stopImmediatePropagation(),{signal,capture:true})
addEventListener('keydown',e=>{
 e.stopImmediatePropagation()
 if(e.code==='Tab'||e.code==='Enter')return
 if(e.code==='Space'&&root.activeElement?.tagName==='BUTTON'&&(paused||place>=0||done()))return
 e.preventDefault()
 if(place>=0){
  if(e.code==='ArrowRight')tour(place+1)
  if(e.code==='ArrowLeft')tour(place-1)
  if(e.code==='Escape')$('resume').click()
  return
 }
 if(paused||done()){
  if(!e.repeat&&['Escape','KeyP'].includes(e.code)&&!done())pause(false)
  return
 }
 const key={KeyW:'power',KeyS:'brake',KeyX:'zero',Escape:'pause',ArrowUp:'power',ArrowDown:'brake',KeyD:'door',KeyV:'view',KeyC:'view',KeyP:'pause',KeyA:'play',KeyT:'warp',KeyM:'map',KeyU:'units',KeyG:'aids'}[e.code]
 if(e.repeat&&key!=='power'&&key!=='brake')return
 if(key)$(key).click()
 if(e.code==='Space')horn()
 if(e.code==='KeyH')hide=(hide+1)%3
 if(e.code==='Backspace')sim.setEmergency(true)
 if(e.code==='KeyE')sim.setEmergency(false)
},{signal,capture:true})
let last=performance.now(),prev=0
function frame(now){
 try{
  if(signal.aborted)return
  if(now-savedAt>1250){checkpoint();savedAt=now}
  const dt=Math.min(.15,(now-last)/1000);last=now
  const moving=started&&!paused&&!done()&&place<0
  if(moving){
   const phase=sim.phase
   for(let left=dt*warp;left>0;left-=1/90)sim.tick(Math.min(left,1/90))
   if(phase==='boarding'&&sim.phase==='closing')chime()
   if(done())checkpoint()
  }else if(started&&!paused&&place<0&&sim.phase==='done'){
   // Leave the result and final time fixed while the doors open.
   sim.dwell=Math.min(3,sim.dwell+dt*warp)
  }
  if(ac&&moving&&ac.state==='suspended')ac.resume().catch(()=>{})
  if(ac&&!moving&&ac.state==='running')ac.suspend().catch(()=>{})
  if(place>=0)draw({s:views[place][2],v:0},views[place][3])
  else{
   const goal=sim.phase==='boarding'||sim.phase==='done'?1:sim.phase==='closing'?Math.max(0,(sim.wait-.22)/1.48):0
   if(sim.phase==='run')opening=0
   else if(!paused)opening+=Math.max(-dt*warp,Math.min(dt*warp,goal-opening))
   const outside=draw(sim.t,yaw,sim.west,cam,opening,sim)
   if(moving&&mix)mix(sim.t,sim.west,outside,opening,ac.currentTime,sim)
  }
  if(now-prev>90){display();prev=now}
  handle=requestAnimationFrame(frame)
 }catch(e){console.error(e);close()}
}
if(settings.explore){$('resume').textContent='Routes';tour(0)}
else if(settings.saved){started=true;sound()}
else start(settings.automatic)
display()
handle=requestAnimationFrame(frame)
}
