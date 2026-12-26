// Approximate opposing frequency, not a passenger timetable. Start at
// separated platforms instead of simulating several minutes during loading.
const fields=['s','v','notch','te','br','a']
const phases=['run','boarding','closing','done']
export class FinchMeet{
 constructor(owner,make){
  this.owner=owner
  this.make=make
  const step=Math.round((owner.stops.length-1)/3)
  this.runs=[0,step,2*step].map(i=>this.start(i))
  this.share()
 }
 start(i){
  const run=this.make()
  run.i=i
  run.t.s=run.next.s+run.next.halfLength
  run.time=this.owner.time
  return run
 }
 // Sample all detectors before anyone moves. A priority call in either
 // direction extends the same green. Keep crossing traffic stopped until
 // the last trailing coupler is out, including during a station dwell.
 share(){
  const owner=this.owner,all=owner.lights.junctions
  for(const j of all){
   j.requested=false;j.busy=false
  }
  this.detect(owner)
  for(const run of this.runs)this.detect(run)
  for(const run of this.runs){
   const js=run.lights.junctions
   for(let i=0;i<all.length;i++){
    js[i].requested=all[i].requested
    js[i].busy=all[i].busy
    js[i].priority=all[i].priority
   }
  }
 }
 detect(run){
  const t=run.t,all=this.owner.lights.junctions,js=run.lights.junctions
  for(let i=0;i<js.length;i++){
   const j=js[i],d=j.stop-t.s
   if(d>=0&&d<=180)all[i].requested=true
   if(d<0&&t.s-t.k.len<=j.end)all[i].busy=true
  }
 }
 tick(dt){
  const owner=this.owner
  for(let i=0;i<this.runs.length;i++){
   const run=this.runs[i]
   if(run.phase!=='done')continue
   // A turnback takes place off camera. Keep the terminal occupied
   // while the player is nearby, and never spawn into another train.
   if(owner.t.s<800||owner.stops.at(-1).s-owner.t.s<800)continue
   if(this.runs.some(r=>r.t.s<1500))continue
   this.runs[i]=this.start(0)
  }
  this.share()
  for(const run of this.runs){
   let gap=Infinity
   for(const other of this.runs){
    const d=other.t.s-run.t.s
    if(d>0)gap=Math.min(gap,d-other.t.k.len)
   }
   run.follow=Math.max(0,gap-35)
   run.time=owner.time
   const from=run.i
   run.tick(dt)
   if(run.i!==from)run.departed=run.time
  }
 }
 callAt(index){
  for(const run of this.runs){
   if(run.i===index&&run.phase!=='run')return run
   // Keep new arrivals visible as the train leaves instead of immediately
   // repopulating the stop with the passengers who just boarded.
   if(run.i===index+1&&run.departed!=null&&run.time-run.departed<50)
    return {phase:'gone',dwell:run.time-run.departed+10}
  }
  return null
 }
 snapshot(){
  return this.runs.map(r=>({i:r.i,phase:r.phase,departed:r.departed,dwell:r.dwell,closing:r.closing,
   motion:fields.map(k=>r.t[k]),lights:r.lights.snapshot()}))
 }
 restore(rows){
  if(!Array.isArray(rows)||rows.length!==this.runs.length)return
  const restored=[]
  for(const row of rows){
   if(!row||!phases.includes(row.phase)||!Number.isInteger(row.i)||row.i<0||row.i>=this.owner.stops.length||
    !Array.isArray(row.motion)||row.motion.length!==fields.length||!row.motion.every(Number.isFinite)||
    !Number.isFinite(row.dwell)||!Number.isFinite(row.closing))return
   const last=this.owner.stops.length-1
   if(row.i===0&&row.phase==='run'||row.phase==='done'&&row.i!==last||
    row.i===last&&row.phase!=='run'&&row.phase!=='done'||row.dwell<0||row.dwell>9||
    row.closing<0||row.closing>1.71)return
   const run=this.start(row.i)
   if(Number.isFinite(row.departed)&&row.departed<=run.time)run.departed=row.departed
   run.phase=row.phase;run.dwell=row.dwell;run.closing=row.closing
   fields.forEach((k,i)=>run.t[k]=row.motion[i])
   if(run.t.s<0||run.t.s>run.stops.at(-1).s+run.t.k.len/2+6||run.t.v<0||run.t.v>run.t.k.top*.44704+3.4||
    Math.abs(run.t.notch)>8||restored.some(r=>Math.abs(r.t.s-run.t.s)<run.t.k.len))return
   run.lights.restore(row.lights,run.time,run.t.s,run.t.v,run.t.k.len)
   restored.push(run)
  }
  this.runs=restored
  this.share()
 }
}

// Opposite platforms can be staggered by 169 m. Measure physical
// proximity instead of matching station distances across the median.
export function nearestTram(sim,opposite,eye){
 let best=null,range=740**2
 for(const r of sim.meet.runs){
  const [x,y,z]=opposite.pos(0,0,r.t.s-r.t.k.len/2)
  const distance=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2
  if(distance<range){best=r;range=distance}
 }
 return best
}
export function doorOpening(run){
 if(run.phase==='closing')return Math.min(1,run.closing/1.48)
 if(run.phase==='boarding')return Math.min(1,run.dwell)
 return run.phase==='done'?1:0
}
