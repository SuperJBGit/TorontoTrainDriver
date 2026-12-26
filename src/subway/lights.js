// Finch West and Eglinton. Locations and stop lines come from line.crossings. Signal
// offsets, durations, detector ranges and stopping margins are game estimates.
// One clock shared by both directions. No wall time or random phase on reload.
const cycle=80,green=32,extension=8,amber=13
const offset=c=>Math.round(c.s[0]*.17)%cycle
const epoch=(c,time)=>Math.floor((time+offset(c))/cycle)
const phase=(c,time)=>time+offset(c)-cycle*epoch(c,time)

// Request during green only. Never turn an amber back to green or shorten a
// pedestrian phase already in progress. Latch until the end of this cycle.
export class Lights{
 constructor(line,west=false){
  this.dir=Number(west)
  this.junctions=line.crossings.map(c=>({
   crossing:c,stop:c.stop[this.dir],end:c.s[this.dir]+c.half,
   priority:null,decision:null,committed:false,tram:'red',road:'red',remaining:0
  }))
  this.order=this.junctions.filter(j=>j.crossing.signal).sort((a,b)=>a.stop-b.stop)
  this.next=this.target=null
  this.distance=Infinity
  this.held=false
  this.violation=null
 }
 // s is the leading coupler in the direction of travel. The service and
 // the street renderer read these same junction objects after each tick.
 update(time,s,v,length){
  this.next=this.target=null
  this.distance=Infinity
  this.held=false
  for(const j of this.order){
   const c=j.crossing,p=phase(c,time),k=epoch(c,time),d=j.stop-s
   const occupied=d<0&&s-length<=j.end
   if(j.priority!==k)j.priority=null
   if((j.requested||d>=0&&d<=180)&&p<green)j.priority=k
   const end=green+(j.priority===k?extension:0)
   j.tram=p<end?'green':p<end+amber?'amber':'red'
   j.road=j.busy||occupied||p<end+amber+2||p>=cycle-2?'red':p<cycle-6?'green':'amber'
   j.remaining=(p<end?end:p<end+amber?end+amber:cycle)-p
   if(d<0||j.tram==='green')j.committed=false
   // Continue through amber only when service braking would overshoot.
   // Latch on first amber observation so braking won't flip the decision.
   if(j.tram!=='amber'||d<0)j.decision=null
   else if(j.decision!==k){
    j.decision=k
    j.committed=v>.1&&d<v*v/1.45+v*.55+1
   }
   if(j.tram==='red'||v<.05)j.committed=false
   if(d<0||this.distance!==Infinity)continue
   this.next??=j
   if(j.tram!=='green'&&!j.committed){
    this.target=j
    this.distance=Math.max(0,d-1)
    this.held=d<=5&&v<.1
   }
  }
  return this.distance
 }
 // Call after advancing the train. Test the phase that governed the step.
 crossed(before,after){
  const j=this.next
  this.violation=j&&before<=j.stop&&after>j.stop&&j.tram==='red'?j.crossing:null
  return this.violation
 }
 snapshot(){
  return this.junctions.map(j=>[j.priority,j.decision,j.committed])
 }
 restore(saved,time,s,v,length){
  for(const [i,j] of this.junctions.entries()){
   const row=saved?.[i],k=epoch(j.crossing,time)
   j.priority=row?.[0]===k?k:null
   j.decision=row?.[1]===k?k:null
   j.committed=j.decision===k&&row?.[2]===true
  }
  this.update(time,s,v,length)
 }
}
