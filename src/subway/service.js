import {crossover,limitSlope,limitRange} from './limitCue.js'
import {FinchMeet} from './finchmeet.js'
import {Lights} from './lights.js'
import {Train} from '../sim.js'
import line from './line.json' with {type:'json'}
export const {stops,points}=line
export const length=stops.at(-1).s
// One physical station centre per pair of stops. The feed has a 144.2 m
// directional discrepancy at Leslie. Keep original feed distances separately.
export const westStops=line.west.stops.map((st,i)=>({
 ...st,feedDistance:st.s,s:length-stops.at(-1-i).s
}))
export function westX(s){
 const u=Math.min(1,Math.max(0,(s-96)/100))
 return -10.24*u*u*(3-2*u)
}
// https://en.wikipedia.org/wiki/Toronto_Rocket — four-car power, net
// acceleration and service/emergency deceleration. Passenger load, drag and
// response times are estimates. The shared Train uses 6% rotational inertia.
export const rates={power:.9,service:1.35,emergency:1.5}
// T series (Toronto subway), Wikipedia. Car length over couplers from
// https://www.transittoronto.org/subway/5505.shtml . Passenger mass estimated.
export const t1Rates={power:.85,service:1.30,emergency:1.38}
// Metrolinx vehicle length: https://en.wikipedia.org/wiki/Alstom_Citadis_Spirit
// City simulation values based on Finch West, acceleration and service only:
// https://www.toronto.ca/ext/digital_comm/pdfs/engineering-construction-services/J1-Transportation-Report-v2.pdf#page=61
// Emergency braking, mass, resistance, power ceiling and response are estimates.
// Emergency: a tram adds magnetic track brakes. 2.73 is Bombardier's figure for the related Flexity Swift, service 1.3
// https://foi.tfl.gov.uk/FOI-4043-2324/FLEXITY_Swift_Croydon_0965_LRV_Feb06_en.pdf ; none was found for these two.
export const citadisRates={power:1.34,service:1.1,emergency:2.73}
// Flexity Freedom 80 km/h: https://en.wikipedia.org/wiki/Flexity_Freedom
// Provisional Eglinton dynamics use Finch rates and estimated loaded mass and power.
export const carPitch=data=>data?.train==='FLEXITY'?(data.carLength??30.8):data?.train==='CITADIS'?48.4:data?.train==='T1'?22.787:23.19
export class Rocket extends Train{
 constructor(s,cars=4,train){
  const flex=train==='FLEXITY',lrt=flex||train==='CITADIS',older=train==='T1',spec=lrt?citadisRates:older?t1Rates:rates
  const scale=cars/4,mass=flex?56000*cars:lrt?78000:((older?33095:34250)+8500)*cars
  super({grade:()=>0},s,{len:carPitch({train})*cars,mass,P:flex?660000*cars:lrt?900000:older?2500800:1860000*scale,te:mass*1.06*spec.power,
   b:1.06*spec.service,e:1.06*spec.emergency,top:(flex?80:lrt?60:75)/3.6/.44704,r:[2100,45,5],lag:[.36,.28]})
  this.spec=spec
 }
 step(dt){
  const {k,v,spec:rates}=this
  const r=v>.01?k.r[0]+k.r[1]*v+k.r[2]*v*v:0
  // Convert the requested net rates to wheel forces before response lag.
  k.te=k.mass*1.06*rates.power+r
  k.b=1.06*rates.service-r/k.mass
  k.e=1.06*rates.emergency-r/k.mass
  super.step(dt)
 }
}
export const target=s=>s.s+(s.halfLength??46.38)
export const boarding={manual:3,automatic:8}
// Seconds between door cycles, measured under autopilot at 90 Hz.
// The westbound crossover has a lower approach speed.
export const referenceRuns=[[126.69,69.93,73.36,99.41],[99.41,73.36,69.93,139.16]]
export function pace(west,leg,seconds,runs=referenceRuns[Number(west)]){
 const ratio=seconds/runs[leg]
 return Math.max(0,10-Math.round(Math.max(0,ratio-1.2)*20))
}
// Stops are judged as they are on GO: by distance from the marker as a share
// of train length, and by how many cars are off the platform. On a six-car
// train 0.4 m is perfect, 1.7 m gives 80, 4 m 60 and 10 m 35.
const marks=[[.003,90],[.012,80],[.03,60],[.07,35],[.15,15],[.5,5]]
export function precision(err,length=92.76,off=0){
 const share=Math.abs(err)/length
 let points=marks[0][1]
 for(let i=1;i<marks.length;i++){
  const [a,p]=marks[i-1],[b,q]=marks[i]
  if(share>a)points=p+(q-p)*Math.min(1,(share-a)/(b-a))
 }
 return Math.round(off?Math.min(points,off>1?10:25):points)
}
// Subway platforms are 152 m long, Finch West platforms 56 m. The end doors sit about 2 m in from the
// ends of the train, so that much may hang past the platform.
const platform=76,inset=2
// From the middle of a tram to the middle of its end doors.
const lastDoor={CITADIS:19.6,FLEXITY:22.83}
const maxSpeed=75/3.6
// Project a speed restriction back along the approach. Braking begins
// before the boundary, so autopilot reaches the new limit without a fine.
function permitted(limits,s){
 let v=maxSpeed
 for(const [from,kmh] of limits){
  const speed=kmh/3.6
  if(from<=s)v=speed
  else if(from-s>limitRange)break
  else v=Math.min(v,Math.sqrt(speed*speed+limitSlope*(from-s)))
 }
 return v
}
const timings=new WeakMap()
function reference(data,west,leg){
 let cache=timings.get(data)
 if(!cache){cache=[];timings.set(data,cache)}
 const d=Number(west)
 const runs=cache[d]??=[]
 if(runs[leg]===undefined){
  // Time just this leg when first needed. A six-car route can have dozens.
  const train=new Service(west,data,false)
  train.i=leg
  // Compare each leg against an unobstructed run.
  if(train.lights)train.lights=null
  train.t.s=target(train.next)
  for(let step=0;step<90*900&&!train.runs.length;step++)train.tick(1/90)
  if(!train.runs.length||train.errors[0]===null)throw Error('Invalid reference leg '+leg+' on '+data.name)
  runs[leg]=train.runs[0]
 }
 return runs
}
export class Service{
 constructor(west=false,data=null,traffic=true,from=0){
  this.west=west;this.line=data
  const dir=Number(west)
  this.stops=west?westStops:stops
  if(data){
   this.stops=data.stops.map(st=>({...st,s:st.s[dir],side:st.doors[dir],halfLength:carPitch(data)*data.cars/2}))
   if(west)this.stops.reverse()
   this.limits=data.limits[dir]
  }
  // Maps, door sides, traffic and pace use line indices. Skipped legs are
  // empty slots, so score and missed-stop totals only count this ride.
  this.from=Number.isInteger(from)&&from>=0&&from<this.stops.length-1?from:0
  this.t=new Rocket(target(this.stops[this.from]),data?.cars,data?.train)
  if(data?.crossings){
   this.lights=new Lights(data,west)
   this.lights.update(0,this.t.s,0,this.t.k.len)
  }
  this.dwell=0;this.closing=0
  this.emergency=false;this.i=this.from;this.auto=true;this.phase='boarding';this.time=0;this.errors=new Array(this.from);this.runs=new Array(this.from);this.running=0
  if(traffic&&(data?.id==='6'||data?.id==='5')&&this.lights)this.meet=new FinchMeet(this,()=>new Service(!west,data,false))
  this.assisted=new Array(this.from);this.byAuto=false;this.fine=0;this.redCount=0;this.earlierFine=0;this.noticeUntil=0
 }
 pace(j,seconds){
  return pace(this.west,j,seconds,this.line?reference(this.line,this.west,j):undefined)
 }
 points(j){
  if(j<this.from||this.errors[j]===null||this.assisted[j])return 0
  const k=this.t.k,error=this.errors[j]
  return precision(error,k.len,this.off(error))+this.pace(j,this.runs[j])}
 get score(){return Math.max(0,this.errors.reduce((sum,_,j)=>sum+this.points(j),0)-Math.floor(this.fine))}
 get speeding(){return this.phase==='run'&&(this.t.v-this.cap)/.44704>3}
 record(error){
  this.errors.push(error);this.runs.push(this.running);this.assisted.push(this.byAuto)
  this.running=0;this.byAuto=false
 }
 get cars(){return this.line?.cars??4}
 // How far from the marker every door is still at the platform.
 get room(){
  // 56 m Finch platform, 5 m ramp, last door centred at 19.6 m,
  // 0.72 m half-opening plus 8 cm for geometry rounding.
  if(this.line?.train==='CITADIS')return 28-5-lastDoor.CITADIS-.8
  // 93 m Eglinton platform, estimated 5 m ramp. Last door at 15.4 + 7.43.
  if(this.line?.train==='FLEXITY')return 46.5-5-lastDoor.FLEXITY-.8
  return platform+inset-this.t.k.len/2
 }
 // Cars off the platform for a stop this far from the marker.
 off(error){return Math.min(this.cars,Math.max(0,Math.ceil((Math.abs(error)-this.room)/(this.t.k.len/this.cars)-1e-6)))}
 // Subway doors work with at least half the train at the platform. A tram's
 // platform is short, so there one door is enough: the last one still on it.
 get reach(){
  const tram=lastDoor[this.line?.train]
  return this.room+(tram?2*tram:Math.floor(this.cars/2)*this.t.k.len/this.cars)
 }
 get canOpen(){return this.phase==='run'&&this.t.v<.05&&Math.abs(this.d)<=this.reach}
 get next(){return this.stops[this.i]}
 get d(){return target(this.next)-this.t.s}
 get cap(){return this.speedLimit(0)}
 speedLimit(lookahead){
  if(this.line)return Math.min(this.line.train==='FLEXITY'?80/3.6:this.line.train==='CITADIS'?60/3.6:maxSpeed,permitted(this.limits,this.t.s))
  if(!this.west||this.i!==4)return maxSpeed
  return Math.min(maxSpeed,Math.sqrt(crossover.speed**2+limitSlope*Math.max(0,this.d-lookahead-crossover.fromMarker)))
 }
 get wait(){
  if(this.phase!=='boarding')return this.closing
  const remaining=(this.auto?boarding.automatic:boarding.manual)-this.dwell
  return remaining>1e-8?remaining:0
 }
 // Signal targets must never move the station marker or enable boarding.
 get brakeDistance(){return Math.min(this.d,this.follow??Infinity,this.lights?.distance??Infinity)}
 get safe(){return Math.min(this.cap,Math.sqrt(1.45*Math.max(0,this.brakeDistance-.3)))}
 get emergencyActive(){
  return this.emergency||this.phase==='run'&&(this.t.v>(this.line?.train==='FLEXITY'?23.5:22)||
   this.i===this.stops.length-1&&this.d< -Math.min(10,this.room))
 }
 setEmergency(on){
  if(!on&&!this.emergency)return
  this.emergency=on;this.auto=false;this.t.notch=0;this.t.te=0
  // Boarding skips the physics step, so refresh the indicator here too.
  this.t.emg=this.emergencyActive
 }
 toggleAuto(){
  if(this.emergency)return
  this.auto=!this.auto
  if(!this.auto)this.control(0)
 }
 control(n){if(this.emergency||this.phase!=='run')return;this.auto=false;this.t.notch=Math.max(-8,Math.min(8,n))}
 doors(){
  if(this.phase==='boarding'&&this.wait<=0){this.phase='closing';this.closing=1.7}
  else if(this.canOpen){
   // A final powered nudge can leave residual wheel effort at door speed.
   // Physics pauses while boarding, so it cannot decay by itself.
   this.t.v=0;this.t.notch=0;this.t.te=0;this.record(-this.d)
   this.phase=this.i===this.stops.length-1?'done':'boarding';this.dwell=0
  }
 }
 tick(dt){
  if(this.phase==='done'||this.phase==='missed')return
  this.meet?.tick(dt)
  this.time+=dt
  const t=this.t
  this.lights?.update(this.time,t.s,t.v,t.k.len)
  if(this.phase!=='run'){
   if(this.phase==='boarding')this.dwell+=dt
   else this.closing=Math.max(0,this.closing-dt)
   if(this.phase==='boarding'&&this.auto&&this.wait<=0)this.doors()
   else if(this.phase==='closing'&&this.wait<=0){this.i++;this.phase='run';t.te=0;t.br=0;this.closing=0}
   return
  }
  // Weight pace by the squared permitted speed ratio to account for
  // both braking and the need to regain speed after a signal.
  // This also covers a signal clearing just before we come to rest.
  // Actual speed cannot increase the discount by crawling toward a light.
  if(this.lights?.distance<this.d){
   const freeSquared=Math.min(this.cap**2,1.45*this.d)
   if(!this.lights.held)this.running+=dt*Math.min(1,1.45*this.lights.distance/Math.max(.01,freeSquared))
  }else this.running+=dt
  const over=(t.v-this.cap)/.44704
  if(over>3)this.fine+=(.5+.15*(over-3))*dt
  if(this.auto&&this.d<600&&t.v>.05)this.byAuto=true
  if(this.auto){
   // Allow for brake response in the final quarter metre. Keep the
   // manual approach indication conservative and let physics stop the car.
   const distance=this.brakeDistance
   // On the westbound Line 4 crossover the permitted speed decreases
   // continuously. Allow 0.8 s for brake response before that curve.
   const limit=this.speedLimit(.8*t.v)
   const approach=Math.min(limit,Math.sqrt(1.45*Math.max(0,distance+.25)))
   // Down a steep ramp the first term alone settles 2 km/h above the limit, so brake harder there.
   // It depends on the speed only: a saved drive carries on exactly as it was.
   t.notch=Math.max(-8,Math.min(8,(approach-t.v)*9+(approach<limit?-5:0)-Math.max(0,t.v-this.cap)*24))
   if(t.v<.5&&distance>.23)t.notch=3
   if(distance<=.23)t.notch=-8
  }
  const last=this.i===this.stops.length-1
  t.emg=this.emergencyActive
  const before=t.s
  t.step(dt)
  const crossing=this.lights?.crossed(before,t.s)
  if(crossing){
   this.redCount++;this.fine+=25
   this.ran={name:crossing.name,until:this.time+6}
  }else if(this.ran&&this.time>=this.ran.until)this.ran=null
  // Past the marker the stop still counts while the train can be brought to a
  // stand within reach of the platform, if need be with the emergency brake.
  // After that it is missed.
  if(this.d< -3&&(last&&t.v>=.05?false:-this.d+t.v*t.v/(2*t.spec.emergency)>this.reach)){
   this.record(null)
   if(last){t.v=0;this.phase='missed'}
   else{this.i++;this.noticeUntil=this.time+6}
   return
  }
  if(this.auto&&!this.emergency&&this.d<=.23&&t.v<.05)this.doors()
 }
}
