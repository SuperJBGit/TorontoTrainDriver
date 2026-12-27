import {limitCue} from './limitCue.js'
import {stopPrompt,stopResult,boardingLabel,scoreLabel,penaltySummary} from './marker.js'
import {availableDoors} from './rocket.js'
import {brakeGuide,brakeLabel} from './brake.js'
import markup from './ride.html?raw'
import {drawMap} from './minimap.js'
const pad=x=>String(x).padStart(2,'0')
const clock=t=>pad(Math.floor(t/3600)%24)+':'+pad(Math.floor(t/60)%60)+':'+pad(Math.floor(t)%60)

export function instruments(host){
 const root=host.attachShadow({mode:'open'})
 const css=document.createElement('style')
 css.textContent=[...document.querySelectorAll('head style')].find(s=>s.textContent.includes('#dash')).textContent.replace(':root',':host')
 root.innerHTML=markup;root.prepend(css)
 const ui=document.getElementById('ui').cloneNode(true)
 ui.className='';root.getElementById('escape').before(ui)
 const $=id=>root.getElementById(id)
 $('btns').remove()
 $('route').insertAdjacentHTML('afterbegin','<h2><b>4</b><span id="dest"></span></h2>')
 $('spd').innerHTML='<span id="speed">0</span>'
 $('spd').nextElementSibling.innerHTML='<button id="units" title="Change units (U)"></button>'
 $('dash').insertAdjacentHTML('beforeend','<div id="scale"><div><i id="fill"></i><b id="limit"></b><u id="aim"></u></div><ol></ol></div>')
 $('nxd').insertAdjacentHTML('afterend','<div id="leg"><i></i></div><div id="light" hidden><i></i><span></span></div>')
 $('handle').insertAdjacentHTML('beforebegin','<div id="hints"><span><kbd>W</kbd> power</span><span><kbd>X</kbd> coast</span><span><kbd>S</kbd> brake</span></div>')
 for(const [id,key] of Object.entries({door:'D',play:'A',view:'C',warp:'T',aids:'G',horn:'Space',emergency:'Backspace',pause:'Esc'}))$(id).dataset.key=key
 $('keys').innerHTML=[['W / S','power / brake'],['X','coast'],['Backspace','emergency'],['D','doors'],['Space','horn'],['C','camera'],['M','map: near, line, off'],['T','time ×1 ×2 ×4'],['A','autopilot'],['Esc / H','pause / cycle HUD']].map(([a,b])=>'<div><kbd>'+a+'</kbd><span>'+b+'</span></div>').join('')
 $('map').removeAttribute('style');$('map').className='hud'
 $('map').querySelector('canvas').removeAttribute('style')
 const estimate=brakeGuide()
 // Driving aids. Each can be off, and the choice is kept.
 const aids={stop:true,calls:true,target:true}
 try{const kept=JSON.parse(localStorage.getItem('toronto-train-subway-aids'));for(const k in aids)if(kept?.[k]===false)aids[k]=false}catch{}
 const switches=[...root.querySelectorAll('#aidlist button')]
 let previous
 function showAids(){
  for(const b of switches){b.setAttribute('aria-pressed',aids[b.dataset.aid]);b.lastElementChild.textContent=aids[b.dataset.aid]?'On':'Off'}
  const on=Object.values(aids).some(Boolean)
  $('aids').textContent=on?'Aids on':'Aids off';$('aids').setAttribute('aria-pressed',on)
  $('dash').classList.toggle('untold',!aids.target)
  try{localStorage.setItem('toronto-train-subway-aids',JSON.stringify(aids))}catch{}
 }
 for(const b of switches)b.onclick=()=>{aids[b.dataset.aid]=!aids[b.dataset.aid];showAids()}
 // All off, then back to the ones that were on
 $('aids').onclick=()=>{
  const on=Object.values(aids).some(Boolean)
  if(on)previous={...aids}
  for(const k in aids)aids[k]=on?false:previous?.[k]??true
  showAids()
 }
 showAids()
 let metric=true
 try{metric=localStorage.getItem('toronto-train-subway-units')!=='mph'}catch{}
 const top=90/3.6
 const show=v=>Math.round(metric?v*3.6:v/.44704)
 function units(){
  $('units').textContent=metric?'km/h':'mph'
  // a mark every 20 km/h or 10 mph
  const step=metric?20/3.6:10*.44704,marks=[]
  for(let v=0;v<=top;v+=step){
   const li=document.createElement('li');li.textContent=show(v);li.style.left=100*v/top+'%';marks.push(li)
  }
  $('scale').querySelector('ol').replaceChildren(...marks)
 }
 $('units').onclick=()=>{
  metric=!metric;units()
  try{localStorage.setItem('toronto-train-subway-units',metric?'km/h':'mph')}catch{}
 }
 units()
 let source,rows,listed,followed,width,height
 function display(sim,{paused,place,warp,mode,hide,cam}){
  const {t,i,next,phase,auto}=sim,finish=phase==='done'||phase==='missed',menu=paused||finish,tour=place>=0
  $('menu').hidden=tour||!menu
  $('aidlist').hidden=finish
  for(const item of [ui,$('buttons'),$('escape')])item.hidden=tour||menu
  $('keys').hidden=hide>0
  if(hide===2)ui.hidden=true
  // the emergency brake is released with a button, so that stays while it is on
  if(hide===2&&!sim.emergency)$('buttons').hidden=true
  $('buttons').classList.toggle('less',hide>0&&!sim.emergency)
  $('emergency').setAttribute('aria-pressed',sim.emergency)
  $('emergency').textContent=sim.emergency?'Reset':'EMG'
  $('view').textContent=['Cab','Front','Platform'][cam]
  $('guide').hidden=!tour
  if(tour||menu||hide===2)followed=null
  if(tour||hide===2&&!menu)return
  const first=sim.from??0
  if(source!==sim){
   source=sim
   const badge=$('route').querySelector('h2 b')
   badge.textContent=sim.line?.id??'4'
   if(sim.line){badge.style.background=sim.line.colour;badge.style.color=['2','6'].includes(sim.line.id)?'white':'#121212';host.style.setProperty('--olive',sim.line.colour)}
   $('dest').textContent=sim.stops.at(-1).name
   rows=sim.stops.map(st=>{
    const li=document.createElement('li'),time=document.createElement('span')
    li.append(st.name,time);return li
   })
   $('stops').replaceChildren(...rows.slice(first))
  }
  rows.forEach((el,n)=>el.className=sim.errors[n-1]===null?'miss':n<i?'done':n===i?'cur':'')
  rows.forEach((el,n)=>{
   if(n<first)return
   const d=sim.stops[n].s-next.s+sim.d
   let text=''
   if(n>i)text=(d/1000).toFixed(1)+' km'
   else if(n===i&&phase==='run')text=d>999?(d/1000).toFixed(1)+' km':Math.max(0,Math.round(d))+' m'
   else if(n>first)text=sim.points(n-1)+' pts'
   if(el.lastChild.textContent!==text)el.lastChild.textContent=text
  })
  if(sim.line){
   const from=Math.max(first,Math.min(i-1,rows.length-5))
   rows.forEach((row,n)=>row.style.display=n<from||n>=from+5?'none':'')
  }
  // Follow the next stop, keeping the previous one in view when it fits.
  // Hidden lists have no height. Recheck after returning to the HUD.
  if(!menu&&(followed!==rows[i]||width!==innerWidth||height!==innerHeight)){
   followed=rows[i];width=innerWidth;height=innerHeight
   const list=$('stops'),room=list.clientHeight
   if(room){
    const previous=rows[i-1]
    const above=previous?Math.min(previous.offsetHeight,Math.max(0,room-followed.offsetHeight)):0
    list.scrollTop=followed.offsetTop-list.offsetTop-above
   }
  }
  const pts=sim.score
  if(!menu)listed=''
  if(menu){
   // Built once for each pause, or the list could not be scrolled
   const now=[phase,i,pts,sim.errors.length,Math.floor(sim.time)].join()
   if(listed===now)return
   listed=now
   $('head').textContent=finish?(phase==='done'?'Arrived at '+next.name:'Missed '+next.name):'Paused'
   $('results').textContent=sim.errors.filter(Number.isFinite).length+' of '+(sim.stops.length-1-first)+' stops · '+pts+' pts · '+clock(sim.time)
   const note=document.createElement('div')
   note.style.cssText='font-size:12px;line-height:1.4;margin:8px 0;color:#c3d1d6'
   note.textContent='Each stop is worth 90 points for accuracy and 10 for pace. The distance column shows points lost for missing the marker. Full pace within 20% of autopilot, excluding boarding and door closing. Drive the final 600 m yourself to score. Missed stops earn zero.'+(sim.lights?' Passing a red signal costs 25.':'')+penaltySummary(sim)
   $('results').append(note)
   if(sim.errors.length>first){
    const table=document.createElement('table')
    for(let j=first;j<sim.errors.length;j++){
     const row=table.insertRow()
     for(const value of stopResult(sim,j))row.insertCell().textContent=value
    }
    // A long line has 30 stops: they scroll by themselves, latest in view, and the buttons stay put.
    const list=document.createElement('div')
    list.className='runs';list.tabIndex=0;list.append(table);$('results').append(list);list.scrollTop=list.scrollHeight
   }
   $('restart').hidden=phase==='missed'
   $('back').textContent=finish?(phase==='done'?'Return trip':'Retry'):'Resume'
   $('quit').textContent=finish?'Quit to routes':'Save and quit to routes'
   return
  }
  $('time').textContent=clock(sim.time)
  $('score').textContent=scoreLabel(sim,pts)
  $('speed').textContent=show(t.v)
  $('spd').classList.toggle('over',t.v>sim.cap+.5)
  $('lim').textContent=show(sim.cap)
  $('limn').textContent='limit'
  const approach=sim.safe<sim.cap
  $('sigd').textContent=show(sim.safe)
  $('sign').textContent='target'
  const part=v=>Math.max(0,Math.min(100,100*v/top))+'%'
  $('fill').style.width=part(t.v);$('limit').style.left=part(sim.cap);$('aim').style.left=part(sim.safe)
  $('scale').className=t.v>sim.cap+.5?'over':aids.target&&t.v>sim.safe+.8?'slow':''
  $('sig').style.background=t.emg?'var(--red)':approach?'var(--yel)':'var(--green)'
  $('nxt').textContent=next.name
  const available=(phase==='boarding'||sim.canOpen)
   ?(sim.profile?.stops[sim.i]?.doorCount?.(sim.t.s)??availableDoors(sim)):''
  $('nxd').textContent=phase==='boarding'?(available?available+' doors open · ':'Doors open · ')+next.side:phase==='closing'?'Doors closing':(Math.abs(sim.d)>999?(sim.d/1000).toFixed(2)+' km':Math.abs(sim.d).toFixed(Math.abs(sim.d)<10?1:0)+' m')+(sim.d<0?' past':' to marker · doors '+next.side)
  const from=sim.stops[i-1]?.s??next.s
  $('leg').firstChild.style.width=phase==='run'?Math.max(0,Math.min(100,100*(1-sim.d/(next.s-from||1))))+'%':'100%'
  const ahead6=phase!=='missed'&&sim.lights?.next,far=ahead6?ahead6.stop-t.s:Infinity
  $('light').hidden=!(far<400)
  if(far<400){
   $('light').className=ahead6.tram
   $('light').lastChild.textContent={green:'Go',amber:ahead6.committed?'Keep going':'Stop',red:'Stop'}[ahead6.tram]+' · '+Math.max(0,Math.round(far))+' m · '+ahead6.crossing.name
  }
  const n=Math.round(t.notch),b=$('handle').children[1],k=$('handle').children[2]
  $('hn').textContent=t.emg?'EMG':n>0?'P'+n:n<0?'B'+-n:'0'
  $('hl').textContent=t.emg?'emergency':n>0?'power':n<0?'brake':'coast'
  b.style.top=n>0?50-n*6+'%':'50%';b.style.height=Math.abs(n)*6+'%'
  b.style.background=n>0?'var(--green)':'var(--red)';k.style.top='calc('+(50-n*6)+'% - 3px)'
  $('play').textContent=auto?'Autopilot on':'Autopilot'
  $('play').setAttribute('aria-pressed',auto)
  $('warp').textContent='Time ×'+warp
  // A signal that has to be obeyed before the stop
  const {lights}=sim,atLight=!!lights?.target&&lights.distance<sim.d
  const restriction=aids.calls?limitCue(sim,metric):''
  const error=aids.stop&&!atLight&&!restriction?estimate(sim):null
  const stopped=!auto&&phase==='run'&&t.v<.05
  const stand=stopped?stopPrompt(sim,available):''
  // Call the stop before it is time to brake, then again when it is late.
  const goal=atLight?lights.distance:sim.d,ahead=atLight?'signal at '+lights.target.crossing.name:next.name
  const call=auto||phase!=='run'||!aids.calls?'':restriction?restriction:sim.d<0?'Past the marker · Brake hard (S)':t.v*t.v/(2*goal)>1?'Brake hard (S) for '+ahead:t.v>sim.safe+1?(goal<500?'Brake (S) for '+ahead:'Brake (S)')
   :t.v>5&&t.notch>=0&&goal<t.v*t.v/1.45+5*t.v?(atLight?'Signal':next.name)+' ahead · Brake soon':''
  const msg=error!==null?brakeLabel(n,error):sim.emergency&&!sim.canOpen?'Emergency brake · press Reset to release':sim.ran?.until>sim.time?'Passed a red signal at '+sim.ran.name+' · −25 pts':auto&&lights?.held?'Stop signal · Waiting':sim.noticeUntil>sim.time?'Missed '+sim.stops[i-1].name+' · 0 pts · Continue to '+next.name:sim.speeding?'Over limit · Brake to stop losing points':phase==='boarding'?boardingLabel(sim):phase==='closing'?'Doors closing':stand||(call)
  $('msg').textContent=msg;$('msg').className='hud'+(msg?' on':'')+(t.emg||sim.speeding||sim.noticeUntil>sim.time||sim.ran?.until>sim.time||msg&&msg===call&&call.includes('hard')?' bad':msg&&msg===call?' warn':'')
  if(error!==null){
   const box=$('msg')
   box.classList.add('braking')
   const good=.03*t.k.len
   if(sim.off(error)&&error>0)box.classList.add('bad')
   else if(Math.abs(error)>good)box.classList.add('warn')
   box.style.setProperty('--good',5*good+'%')
   box.style.setProperty('--stop-position',50+4*Math.max(-10,Math.min(10,error))+'%')
  }
  drawMap($('map'),sim,mode)
 }
 return {$,root,display}
}
