import {Service,stops,length,boarding} from './service.js'
import {profile} from './profile.js'
import {carPitch} from './service.js'

// A three-minute headway is scenery, never a deadline for the driver.
// Replay the same automatic braking, power and grade model at 10 samples/s.
// Baking once makes restores, pauses and time compression deterministic.
const gap=180
const profiles=[]
function build(west){
 const run=new Service(west),times=[],position=[]
 for(let i=0;i<4800&&run.phase!=='done';i++){
  position.push(run.t.s)
  for(let n=0;n<9;n++){
   const phase=run.phase
   run.tick(1/90)
   if(phase!=='boarding'&&run.phase==='boarding')times[west?stops.length-1-run.i:run.i]=run.time
  }
 }
 return {times,position}
}
export function trafficProfile(west,data=null){
 if(data){
  const p=timetable(west,data)
  p.advance(slice)
  return p
 }
 const key=Number(west)
 return profiles[key]??=build(west)
}
export function opposing(sim,nose,data=null){
 if(!sim)return null
 if(data)return through(sim,nose,data)
 // Model through traffic at the three intermediate stations.
 // The shared approach at Yonge and terminal turnbacks stay clear.
 const index=stops.findIndex((st,i)=>i>0&&i<stops.length-1&&Math.abs(nose-st.s)<255)
 if(index<0)return null
 const west=!sim.west,{times,position}=trafficProfile(west),arrival=times[index]
 if(!Number.isFinite(arrival))return null
 const elapsed=sim.time+(west?-24:24)-arrival
 const dwell=elapsed-gap*Math.round(elapsed/gap)
 if(dwell < -33||dwell>38)return null
 const sample=(arrival+dwell)*10,k=Math.floor(sample)
 if(k<0||k+1>=position.length)return null
 const s=position[k]+(position[k+1]-position[k])*(sample-k)
 const at=west?length-s:s,delta=(at-stops[index].s)*(west?-1:1)
 const phase=dwell<0?'run':dwell<boarding.automatic?'boarding':dwell<boarding.automatic+1.7?'closing':'gone'
 const opening=Math.max(0,Math.min(1,dwell,1-(dwell-boarding.automatic)/1.48))
 const v=(position[k+1]-position[k])*10
 // Bayview's east crossover adds 140 m of shared sightline. Keep the
 // nose and the last car in view until behind the dividing wall.
 const east=index===1?140:0
 return {index,west,i:west?stops.length-1-index:index,t:{s,v},phase,dwell,opening,visible:delta>=-138-(west?east:0)&&delta<=211+(west?0:east)}
}

// A line given as data has one timetable: a train every three minutes in the
// other direction, all following one replay. The replay takes about 70 ms, so
// it is built a few milliseconds per call, in order. Samples never change once
// made: a partly built replay can lack a train but cannot misplace one.
const slice=5,shift=24,reach=255,zone=76
const lines=new WeakMap()
function lineCache(data){
 let c=lines.get(data)
 if(!c){
  const routes=[profile(data,0),profile(data,1)]
  // Track separation at each station, measured as world.js measures it.
  const gaps=data.stops.map(st=>{
   const [a,b]=routes.map((r,d)=>r.pos(0,0,st.s[d]))
   return Math.max(3.4,Math.min(18,Math.hypot(a[0]-b[0],a[2]-b[2])))
  })
  for(const r of routes)for(const st of r.stops)st.gap=gaps[st.index]
  lines.set(data,c={routes,runs:[]})
 }
 return c
}
export const lineRoutes=data=>lineCache(data).routes
function timetable(west,data){
 const c=lineCache(data),d=Number(west)
 if(c.runs[d])return c.runs[d]
 const run=new Service(west,data),times=[0],position=[run.t.s]
 const table={times,position,done:false,advance(ms=Infinity){
  const end=performance.now()+ms
  while(!table.done){
   for(let n=0;n<9;n++){
    const phase=run.phase
    run.tick(1/90)
    if(phase==='run'&&run.phase!=='run')times[run.i]=run.time
   }
   position.push(run.t.s)
   table.done=run.phase==='done'||run.phase==='missed'||position.length>72000
   if(performance.now()>=end)break
  }
  return table
 }}
 return c.runs[d]=table
}
// The same place on the other track, by interpolating between stops.
export function otherDistance(data,west,s){
 const d=Number(west),n=data.stops.length
 let j=1
 while(j<n-1&&data.stops[d?n-1-j:j].s[d]<s)j++
 const a=data.stops[d?n-j:j-1].s,b=data.stops[d?n-1-j:j].s
 const u=(s-a[d])/(b[d]-a[d])
 // Both distances increase in their own direction, so beyond the ends the
 // other one runs backwards at the same rate.
 if(u<0)return a[1-d]+a[d]-s
 if(u>1)return b[1-d]+b[d]-s
 return a[1-d]+(b[1-d]-a[1-d])*u
}
function sample(position,r){
 const u=r*10,k=Math.floor(u)
 if(k<0||k+1>=position.length)return null
 // Blend the speed between samples too, so that a rounding error in the time
 // cannot change the answer by a whole sample.
 const speed=j=>(position[Math.min(j+1,position.length-1)]-position[Math.max(j-1,0)])*5
 return {s:position[k]+(position[k+1]-position[k])*(u-k),v:speed(k)+(speed(k+1)-speed(k))*(u-k)}
}
const calling=dwell=>dwell<0?'run':dwell<boarding.automatic?'boarding':dwell<boarding.automatic+1.7?'closing':'gone'
const doorway=dwell=>Math.max(0,Math.min(1,dwell,1-(dwell-boarding.automatic)/1.48))
// Is this point of a train running in direction `west` beside drawn track?
// Along platforms under 18 m apart, and in the open. Never in a bored tunnel.
export function drawn(data,west,s){
 const r=lineCache(data).routes[Number(west)]
 const i=r.stops.findIndex(st=>Math.abs(st.s-s)<zone)
 if(i>=0)return i>0&&i<r.stops.length-1&&r.stops[i].gap<18
 const type=r.section(s)
 return type==='open'||type==='bridge'
}
// Every train of the timetable on the line at this time, as far as built.
export function trains(time,west,data){
 const {times,position}=timetable(west,data),list=[],t=time+shift
 const end=(position.length-1)/10
 for(let k=Math.ceil((t-end)/gap);k<=Math.floor(t/gap);k++){
  const r=t-gap*k,at=sample(position,r)
  if(at)list.push({k,r,times,...at})
 }
 return list
}
function through(sim,nose,data){
 const west=!sim.west,d=Number(west),{routes}=lineCache(data)
 trafficProfile(west,data)
 const pitch=carPitch(data)
 const own=routes[1-d].stops,there=routes[d].stops,len=data.cars*pitch,n=there.length
 const ends=[there[0],there[n-1]]
 // Nothing calls while the player is at either end of the line.
 if([own[0],own[n-1]].some(st=>Math.abs(st.s-nose)<150))return null
 const at=otherDistance(data,sim.west,nose)
 const near=trains(sim.time,west,data)
  .map(t=>({...t,away:Math.max(0,t.s-len-at,at-t.s)}))
  .filter(t=>t.away<=reach&&!ends.some(st=>t.s-len<st.s+zone&&t.s>st.s-zone))
  .sort((a,b)=>a.away-b.away||a.k-b.k)
 const train=near.find(t=>{
  for(let j=0;j<=data.cars*2;j++)if(drawn(data,west,t.s-j*pitch/2))return true
  return false
 })
 if(!train)return null
 // Associate it with the station it is at, or else the one it is nearing.
 let i=there.findIndex(st=>train.s<st.s+211)
 if(i<0)i=n-1
 const arrival=train.times[i],dwell=arrival===undefined?-gap:train.r-arrival
 return {west,i,index:there[i].index,t:{s:train.s,v:train.v},phase:calling(dwell),dwell,opening:doorway(dwell),visible:true}
}
// The latest or next call at travel stop i in direction `west`, whether or
// not that train is the one drawn. Platform passengers follow this.
export function callAt(time,west,data,i){
 const arrival=timetable(west,data).times[i]
 if(arrival===undefined)return null
 const since=time+shift-arrival
 const dwell=since-gap*Math.floor(since/gap+.5)
 if(arrival+dwell<0)return null
 return {west,i,phase:calling(dwell),dwell,opening:doorway(dwell)}
}
// pos() for the opposing train: along a platform it runs on the second track
// that lineScene.js draws beside the player's, elsewhere on its own alignment,
// easing from one to the other over 40 m past the drawn slab.
export function otherTrack(routes,west){
 const d=Number(west),near=routes[1-d],far=routes[d]
 return (x,y,s)=>{
  const own=far.pos(x,y,s),o=far.stops.findIndex(st=>Math.abs(st.s-s)<zone+40)
  if(o<0)return own
  const st=near.stops[near.stops.length-1-o]
  if(st.gap>=18)return own
  const second=(st.side==='right'?1:-1)*(st.platform==='centre'?1:-1)*st.gap
  const beside=near.pos(second-x,y,st.s+far.stops[o].s-s)
  const u=Math.max(0,Math.min(1,(zone+40-Math.abs(far.stops[o].s-s))/40)),w=u*u*(3-2*u)
  return own.map((v,k)=>v+(beside[k]-v)*w)
 }
}
