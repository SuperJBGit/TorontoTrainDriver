import {stops,westStops} from './service.js'
import p1 from './pictures/1.jpg'
import p2 from './pictures/2.jpg'
import p4 from './pictures/4.jpg'
import p5 from './pictures/5.jpg'
import p6 from './pictures/6.jpg'
import {read} from './save.js'
import {recall,remember} from './sky.js'
import {level,keepLevel} from '../level.js'
import {stationPicker} from '../startPick.js'
const PICTURES={1:p1,2:p2,4:p4,5:p5,6:p6}
let automatic=false,quality=level()

export function menu(panel,launch,data=null,styles={}){
 const id=data?.id??'4'
 document.getElementById('menu').style.setProperty('--station-image','url("'+PICTURES[id]+'")')
 panel.innerHTML=`<select id="metroSelect" aria-label="Subway line"></select><section class="ride">
 <h1><b>4</b> Sheppard</h1>
 <div class="stationLabel"><label class="lab">Starting station</label><summary aria-live="polite"></summary></div>
 <ol class="strip" aria-label="Starting station"></ol>
 <label class="lab">Direction</label>
 <div class="seg direction"><button></button><button></button></div>
 <div class="conditions">
 <div class="opt"><span class="lab">Driving</span><div class="seg"><button>Manual</button><button>Automatic</button></div></div>
 ${data?.out?`<div class="opt"><span class="lab">Time of day</span><div class="seg"><button>Midday</button><button>Evening</button><button>Night</button></div></div>
 <div class="opt"><span class="lab">Weather</span><div class="seg"><button>Clear</button><button>Rain</button><button>Snow</button></div></div>`:''}
 <div class="opt"><span class="lab">Graphics</span><div class="seg"><button>Light</button><button>Balanced</button><button>High</button></div></div>
 </div>
 <div class="rideButtons"><button id="metroStart"></button><button id="metroResume" hidden></button></div>
 <button id="metroExplore">Explore stations and tunnels ↗</button>
 </section>
 <aside class="trainNote"><strong></strong><p id="metroHint" aria-live="polite"></p></aside>`
 const el=s=>panel.querySelector(s),start=el('#metroStart'),resume=el('#metroResume'),tour=el('#metroExplore')
 const saved=read(data),sky=data?.out?recall(data.id):null
 const lines=el('#metroSelect')
 for(const [n,name] of [['1','Yonge–University'],['2','Bloor–Danforth'],['4','Sheppard'],['5','Eglinton'],['6','Finch West']])lines.add(new Option(n+'  '+name,n,false,n===id))
 lines.onchange=()=>el('nav').children[lines.selectedIndex].click()
 const heading=el('h1'),badge=el('h1 b'),colour=data?.colour??'#da55be'
 el('.ride').style.setProperty('--route',colour)
 badge.textContent=id;badge.style.background=colour;badge.style.color=['2','6'].includes(id)?'white':'#121212'
 heading.replaceChildren(badge,' '+(data?.name??'Sheppard'))
 el('aside strong').textContent=!data?'Four-car Toronto Rocket':data.train==='CITADIS'?'Citadis Spirit tram':data.train==='FLEXITY'?'Two Flexity Freedom trams':data.cars+(data.train==='T1'?'-car T1':'-car Toronto Rocket')
 tour.hidden=!!data
 const routes=data?[0,1].map(d=>{
  const r=data.stops.map(st=>({name:st.name,s:st.s[d]}))
  return d?r.reverse():r
 }):[stops,westStops]
 const choice=stationPicker({code:'ttc'+id,routes,list:el('ol'),directions:el('.direction'),stats:el('summary'),action:start,change:update})
 function update(){
  el('#metroHint').textContent=automatic?'Autopilot closes doors after 8 seconds. Take control before the last 600 m to score.':'Board for at least 3 seconds. Earn up to 90 points for accuracy and 10 for pace.'
  start.textContent=(automatic?'Ride':'Drive')+' from '+routes[choice.dir][choice.from].name+' toward '+routes[choice.dir].at(-1).name
  panel.querySelectorAll('.conditions .seg').forEach((row,i)=>[...row.children].forEach((b,j)=>{
   const k=sky?i:i===1?3:i
   b.setAttribute('aria-pressed',j===[+automatic,sky?.tod,sky?.wx,quality][k])
   b.onclick=()=>{if(k===0)automatic=!!j;else if(k===3){quality=j;keepLevel(j)}else{sky[k===1?'tod':'wx']=j;remember(data.id,sky)}update()}
  }))
 }
 update()
 const run=(b,extras)=>{if(sky)data.sky=extras?.saved?.sky??{...sky};launch({west:!!choice.dir,from:choice.from,automatic,quality,line:data,styles,...extras},b)}
 start.onclick=()=>run(start)
 tour.onclick=()=>run(tour,{explore:true})
 if(saved){
  resume.hidden=false;resume.textContent='Continue your run to '+saved.stops.at(-1).name+' · '+Math.floor(saved.time/60)+'m '+Math.floor(saved.time%60)+'s'
  resume.onclick=()=>run(resume,{saved})
 }
}
