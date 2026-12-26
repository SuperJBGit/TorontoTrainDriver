import {stops,westStops} from './service.js'
import p1 from './pictures/1.jpg'
import p2 from './pictures/2.jpg'
import p4 from './pictures/4.jpg'
import p5 from './pictures/5.jpg'
import p6 from './pictures/6.jpg'
import {read} from './save.js'
import {recall,remember} from './sky.js'
import {level,keepLevel} from '../level.js'
// each line's own view behind the menu, from tools/menu-pics.mjs; only the chosen one is loaded
const PICTURES={1:p1,2:p2,4:p4,5:p5,6:p6}
let west=new URLSearchParams(location.search).get('dir')==='1',automatic=false
let quality=level()

export function menu(panel,launch,data=null,styles={}){
 document.getElementById('menu').style.setProperty('--station-image','url("'+(PICTURES[data?.id]??p4)+'")')
 panel.innerHTML=`<h1><b>4</b> Sheppard</h1>
 <details><summary></summary><ol></ol></details>
 <p>Four-car Toronto Rocket · Underground<br><span id="metroHint" aria-live="polite"></span></p>
 <div class="lab">Destination</div>
 <div class="seg"><button>Don Mills</button><button>Sheppard–Yonge</button></div>
 <div class="lab">Driving</div><div class="seg"><button>Manual</button><button>Automatic</button></div>
 <div class="lab">Graphics</div><div class="seg"><button>Light</button><button>Balanced</button><button>High</button></div>
 ${data?.out?`<div class="lab">Time of day</div><div class="seg"><button>Midday</button><button>Evening</button><button>Night</button></div>
 <div class="lab">Weather</div><div class="seg"><button>Clear</button><button>Rain</button><button>Snow</button></div>`:''}
 <button id="metroStart">Start driving →</button>
 <button id="metroResume" hidden></button>
 <p><button id="metroExplore">Explore stations and tunnels ↗</button></p>`
 const el=s=>panel.querySelector(s),start=el('#metroStart'),resume=el('#metroResume'),tour=el('#metroExplore')
 // always in reach, however short the window
 start.style.cssText='position:sticky;bottom:0;z-index:1'
 const saved=read(data),sky=data?.out?recall(data.id):null
 if(data){
  const heading=el('h1'),badge=el('h1 b')
  badge.textContent=data.id;badge.style.background=data.colour;badge.style.color=['2','6'].includes(data.id)?'white':'#121212'
  heading.replaceChildren(badge,' '+data.name)
  el('p').firstChild.textContent=data.train==='CITADIS'?'Citadis Spirit tram':data.train==='FLEXITY'?'Two Flexity Freedom trams, coupled':data.cars+(data.train==='T1'?'-car T1':'-car Toronto Rocket')
  el('.seg').children[0].textContent=data.stops.at(-1).name
  el('.seg').children[1].textContent=data.stops[0].name
  tour.hidden=true
 }
 function update(){
  const route=data?data.stops.map(st=>({...st,s:st.s[Number(west)]})):west?westStops:stops
  if(data&&west)route.reverse()
  el('summary').textContent=data?((route.at(-1).s-route[0].s)/1000).toFixed(2)+' km · '+route.length+' stops':'5.35 km · 5 stops'
  el('ol').replaceChildren(...route.map(st=>{
   const li=document.createElement('li'),t=document.createElement('span')
   t.textContent=((st.s-(data?route[0].s:0))/1000).toFixed(2)+' km';li.append(st.name,t);return li
  }))
  el('#metroHint').textContent=automatic?'Autopilot closes the doors after 8 seconds. Take control before the final 600 m to score.':'Board for at least 3 seconds. Earn up to 90 points for stopping accuracy and 10 for pace.'
  start.textContent=automatic?'Ride along →':'Start driving →'
  panel.querySelectorAll('.seg').forEach((row,i)=>[...row.children].forEach((b,j)=>{
   b.setAttribute('aria-pressed',j===[+west,+automatic,quality,sky?.tod,sky?.wx][i])
   b.onclick=()=>{if(i===0)west=!!j;else if(i===1)automatic=!!j;else if(i===2){quality=j;keepLevel(j)}else{sky[i===3?'tod':'wx']=j;remember(data.id,sky)}update()}
  }))
 }
 update()
 const run=(b,extras)=>{if(sky)data.sky=extras?.saved?.sky??{...sky};launch({west,automatic,quality,line:data,styles,...extras},b)}
 start.onclick=()=>run(start)
 tour.onclick=()=>run(tour,{explore:true})
 if(saved){
  resume.hidden=false;resume.textContent='Continue to '+saved.stops.at(-1).name+' · '+Math.floor(saved.time/60)+'m '+Math.floor(saved.time%60)+'s'
  resume.onclick=()=>run(resume,{saved})
 }
}
