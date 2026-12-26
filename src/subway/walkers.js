// People on the pavements of Eglinton and Finch (street.js): they walk, wait for their light and cross with it.
// How many there are, how fast they go and what they do are estimates. walkerSim has no drawing in it, for the tests.
import {rnd} from '../util.js'
import {figures} from './riders.js'

const PATH=5.6          // the pavement's middle, metres out from the carriageway: VERGE in street.js
const WAIT=1.35         // where people stand for their light, from the kerb
const SPACING=26        // metres of pavement to a person, by day, where nothing draws them
const SEEN=200,BEHIND=60,MOST=64
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),lerp=(a,b,t)=>a+(b-a)*t
/** the share of people out, by time of day and by weather */
export const crowd=({tod=0,wx=0}={})=>[1,.8,.35][tod]*[1,.55,.65][wx]

/** The road's own shape at s: the kerbs' offsets either side, the heights of pavement and road. */
function shape(w,s){
 let lo=0,hi=w.rows.length-1
 while(hi-lo>1){const mid=(lo+hi)>>1;if(w.rows[mid].s<=s)lo=mid;else hi=mid}
 const a=w.rows[lo],b=w.rows[hi],t=clamp((s-a.s)/(b.s-a.s||1),0,1)
 return {b:[0,1].map(k=>lerp(a.side[k].b,b.side[k].b,t)),kerb:lerp(a.kerb,b.kerb,t),road:lerp(a.road,b.road,t)}
}
// The pavement where a mapped building stands over it: nobody walks there.
function built(w,k){
 const at=new Set()
 for(const b of w.buildings){
  if(Math.abs(b.x)>75)continue
  const q=b.rec[3],p=[];for(let i=0;i<q.length;i+=2)p.push([q[i]/10,-q[i+1]/10])
  for(let i=0;i<p.length;i++){
   const u=p[i],v=p[(i+1)%p.length],n=Math.ceil(Math.hypot(v[0]-u[0],v[1]-u[1])/1.5)||1
   for(let j=0;j<n;j++){
    const l=w.locate(lerp(u[0],v[0],j/n),lerp(u[1],v[1],j/n),12)
    if(l&&(l.x>0)===(k===1)){const out=Math.abs(l.x)-shape(w,l.s).b[k];if(out>0&&out<PATH+1.4)at.add(Math.round(l.s/4))}
   }
  }
 }
 return s=>[-1,0,1].some(d=>at.has(Math.round(s/4)+d))
}
/** Stretches of side k with a pavement on them. A side street with a signal does not break one: people cross it. */
export function pavements(w,k){
 const runs=[],wall=built(w,k);let from=null,to=null
 const stop=()=>{if(from!==null&&to-from>40)runs.push([from+2,to-2]);from=null}
 for(const r of w.rows){
  const m=w.mouthAt(r.s,k,1),own=r.bridge&&r.br?.avenue===false
  if(!r.side[k].way||own||(w.outside&&!w.outside(r.s))||(m&&!m.signal)||wall(r.s)){stop();continue}
  if(from!==null&&r.s-to>5)stop()
  from??=r.s;to=r.s
 }
 stop()
 // one that ends in the middle of a side street ends at its corner
 for(const c of w.crossings){
  const m=c.mouth[k]
  if(m)for(const r of runs){if(r[0]>m.a-3&&r[0]<m.b+2)r[0]=m.b+2;if(r[1]>m.a-2&&r[1]<m.b+3)r[1]=m.a-2}
 }
 return runs.filter(([a,b])=>b-a>40)
}
/** The painted ways over the avenue whose ends are on pavement both sides: {i, s, from, to}, clear of the corners' waiting lines */
export function zebras(w,runs){
 const list=[]
 for(const c of w.crossings){
  if(!c.signal)continue
  for(const s of c.foot?[(c.a+c.b)/2]:[c.a+1.65,c.b-1.65]){
   let from=s-1,to=s+1
   for(const m of c.mouth)if(m){if(s<(m.a+m.b)/2)to=Math.min(to,m.a-1.3);else from=Math.max(from,m.b+1.3)}
   if(to-from>.4&&[0,1].every(k=>runs[k].some(([a,b])=>from>a+1&&to<b-1)))list.push({i:c.i,s,from,to})
  }
 }
 return list
}
export function walkerSim(w,share=1){
 const runs=[0,1].map(k=>pavements(w,k)),ways=zebras(w,runs),people=[],random=rnd(5106)
 const streets=[0,1].map(k=>w.crossings.filter(c=>c.signal&&c.mouth[k]).map(c=>({i:c.i,a:c.mouth[k].a-1,b:c.mouth[k].b+1})))
 const side=k=>k?1:-1
 const track=p=>PATH-p.dir*side(p.k)*p.lane      // on the right of those coming the other way
 // more of them by the stops and at the corners
 const pull=s=>1+(w.platforms.some(p=>!p.under&&s>p.a-110&&s<p.b+110)?1.4:0)+(w.crossings.some(c=>s>c.a-40&&s<c.b+40)?.7:0)
 for(const k of [0,1])for(const [from,to] of runs[k]){
  for(let s=from+random()*SPACING;s<to;s+=SPACING*(.35+1.3*random())/pull(s)/share){
   if(streets[k].some(m=>s>m.a-.5&&s<m.b+.5))continue
   people.push({id:people.length,k,s,dir:random()<.5?-1:1,mode:'walk',x:0,home:s,range:50+110*random(),v:1.2+.35*random(),
    lane:(random()<.5?.25:.72)+random()*.08,slot:random(),back:random(),pause:0,gone:random()*9,choice:null})
   people.at(-1).off=track(people.at(-1))
  }
 }
 const edge=(p,s)=>shape(w,s).b[p.k]
 // metres walked to a metre of the line: more round the outside of a bend, or where the road draws away. One a metre, when first asked for
 const scales=[0,1].map(()=>new Float32Array(Math.ceil(w.END)+2))
 function scale(k,s){
  const i=Math.round(s),t=scales[k]
  if(!t[i]){const [a,b]=[i-.5,i+.5].map(v=>{v=clamp(v,0,w.END);return w.at(v,side(k)*(shape(w,v).b[k]+PATH),0)});t[i]=Math.max(.3,Math.hypot(b[0]-a[0],b[2]-a[2]))}
  return t[i]
 }
 // with the avenue's own green; the side street stays red all through the amber after it and two seconds more
 const clear=(p,m,j)=>j.tram==='green'&&j.remaining+13>=(m.b-m.a)*Math.max(scale(p.k,m.a),scale(p.k,(m.a+m.b)/2),scale(p.k,m.b))/p.v+2
 function step(dt,junctions){
  for(const p of people){
   const go=p.v*dt
   if(p.mode==='walk'||p.mode==='rest'){const d=track(p)-p.off;p.off+=clamp(d,-.6*dt,.6*dt)}      // over to the other side of the pavement, not at once
   if(p.mode==='rest'){if((p.pause-=dt)<=0){p.mode='walk';p.dir=-p.dir}continue}
   if(p.mode==='walk'){
    const next=p.s+p.dir*go/scale(p.k,p.s),run=runs[p.k].find(([a,b])=>p.s>=a&&p.s<=b)
    if(!run||next<run[0]||next>run[1]||p.dir*(next-p.home)>p.range&&!streets[p.k].some(m=>p.s>m.a-1&&p.s<m.b+1)){p.mode='rest';p.pause=3+p.back*14;continue}
    // over the avenue here? Asked once at each way, answered by who it is and how often it was asked
    const over=ways.find(z=>{const s=lerp(z.from,z.to,p.slot);return (s-p.s)*(s-next)<=0})
    if(over&&p.choice!==over){
     p.choice=over
     if(random()<.5){p.mode='kerb';p.way=over;p.x=p.off;continue}
    }
    const m=streets[p.k].find(m=>p.dir>0?p.s<=m.a&&next>m.a:p.s>=m.b&&next<m.b)
    if(m){
     if(!clear(p,m,junctions[m.i])){p.mode='corner';p.at=m;p.s=p.dir>0?m.a:m.b;continue}
    }
    p.s=next;p.gone+=go
    if(p.choice&&Math.abs(p.s-p.choice.s)>12)p.choice=null
   }else if(p.mode==='corner'){
    if(clear(p,p.at,junctions[p.at.i])){p.mode='walk';p.s+=p.dir*1e-6}
   }else if(p.mode==='kerb'){
    // from the pavement to the kerb, and wait there
    const stand=WAIT+.9*p.back
    if(p.x>stand){p.x=Math.max(stand,p.x-go);p.gone+=go;continue}
    const j=junctions[p.way.i],q=shape(w,p.s),need=(q.b[0]+q.b[1]+2*stand)/(p.v*1.12)
    if(j.road==='green'&&j.remaining-1.5>=need){p.mode='over';p.x=-(edge(p,p.s)+stand);p.k=1-p.k}
   }else if(p.mode==='over'){
    // x runs from minus the far kerb's side to the pavement on the new side
    p.x+=go*1.12;p.gone+=go*1.12
    const out=p.x-edge(p,p.s)
    if(p.x>0&&out>0&&p.turn===undefined)p.turn=p.dir=p.back<.5?-1:1
    if(p.turn!==undefined&&out>=track(p)){p.mode='walk';p.off=out;p.home=p.s;p.choice=p.way;delete p.turn}
   }
  }
 }
 /** where one is and which way it looks: [s, x from track 0, height, heading as (ds, dx), is it moving] */
 function place(p){
  const q=shape(w,p.s),sg=side(p.k)
  if(p.mode==='over'){
   const x=sg*p.x,on=p.x<q.b[p.k]&&p.x> -q.b[1-p.k]
   return {s:p.s,x,y:(on?q.road:q.kerb)+.014,ds:0,dx:sg,moving:true}
  }
  if(p.mode==='kerb')return {s:p.s,x:sg*(q.b[p.k]+p.x),y:q.kerb,ds:0,dx:-sg,moving:p.x>WAIT+.9*p.back}
  // away from a corner after the crossing, and to it before, the pavement's height; the mouths are at the road's
  const m=w.mouthAt(p.s,p.k)
  return {s:p.s,x:sg*(q.b[p.k]+p.off),y:m?q.road+.02:q.kerb,ds:p.dir,dx:0,moving:p.mode==='walk'}
 }
 return {people,runs,ways,place,update(dt,junctions){
  if(!(dt>0)||!junctions?.length)return
  const n=Math.min(240,Math.ceil(dt/.25))
  for(let i=0;i<n;i++)step(dt/n,junctions)
 }}
}
/** Returns (dt, s, junctions, forward): s along track 0, forward 1 or -1. sky: the time and weather chosen. */
export function walkers(scene,model,signal,sky={tod:0,wx:0}){
 const sim=walkerSim(model,crowd(sky)),draw=figures(scene,signal,MOST,'Walkers',sky.wx===1,sky.wx??0)
 return (dt,s,junctions,forward)=>{
  sim.update(dt,junctions)
  draw.begin()
  const near=[]
  for(const p of sim.people){const d=(p.s-s)*forward;if(d>=-BEHIND&&d<=SEEN)near.push([Math.abs(d),p])}
  // in a crowd the farthest are left out
  if(near.length>MOST)near.sort((a,b)=>a[0]-b[0]).length=MOST
  for(const [,p] of near){
   const q=sim.place(p),a=model.at(q.s,q.x,q.y),b=model.at(q.s+q.ds,q.x+q.dx,q.y)
   draw.one(p.look??=draw.dress(p.id),a,Math.atan2(b[0]-a[0],b[2]-a[2]),q.moving?Math.sin(p.gone*4.4)*.37:0,true,Math.abs(q.s-s)<25)
  }
  draw.end()
 }
}
