// Parking lots, driveways and parked cars beside Lines 5 and 6, from tools/bake_lrt_lots.py. Where the lanes and lots are is mapped (OpenStreetMap);
// their widths, the bays and how full they are, are estimates.
import {ShapeUtils,Vector2} from 'three'
import {lotLamps} from './lotlamps.js'
export const LIFT=.07,CYCLE=[2,3.8],WALK=[4.6,6.6]      // above the ground as drawn; the cycle track and the sidewalk, metres from the kerb: a driveway leaves them as they are
const DRIVE=[[.05,CYCLE[0]],[CYCLE[1],WALK[0]],[WALK[1],1e9]]
const CUT=6,OUTER=[9,16,26,40],EDGE=.4
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),lerp=(a,b,t)=>a+(b-a)*t

/** w: street.js's model, before its chunks are drawn. far: the offsets its outer strips are cut at */
export function lots(w,data,[O0,O1],C,far=OUTER){
 const listed=new Set();for(const c of w.chunks)for(const [i,j] of c.cells)listed.add(i+','+j)
 /** a place as the avenue sees it: metres along, metres out from the kerb of its own side */
 const place=(x,z)=>{const l=w.locate(x,z,14);if(!l||!w.outside(l.s))return null;const r=w.rowAt(l.s),k=l.x<0?0:1;return {l,r,k,d:Math.abs(l.x)-r.side[k].b,true:Math.abs(l.along-l.s)<.5}}
 /** the ground there as drawn, or null where there is none (off the edge, under a bridge, over a tunnel's roof) */
 function ground(x,z,q=place(x,z),over=CUT){
  if(!q||w.bridgeAt(q.l.s,8))return null
  const has=listed.has(Math.floor(x/C)+','+Math.floor(-z/C))
  let y=has?w.floorAt(x,z):null
  // the strips beside the avenue, between the two rows it lies between; carried on a little (over), so that no triangle dips under their outer edge
  if(q.true&&q.d<far.at(-1)+over){
   const sg=q.k?1:-1,strip=r=>{
    const b=r.side[q.k].b,d=Math.abs(q.l.x)-b,h=d=>w.H(r,sg*(b+d));let v=r.kerb
    for(let n=1;n<far.length;n++)if(d>far[n-1]){const t=clamp((d-far[n-1])/(far[n]-far[n-1]),0,1);v=lerp(h(far[n-1]),h(far[n]),t);if(t<1)break}
    return v
   }
   let lo=0,hi=w.rows.length-1;while(hi-lo>1){const m=lo+hi>>1;w.rows[m].s<=q.l.s?lo=m:hi=m}
   const a=w.rows[lo],e=w.rows[hi],t=clamp((q.l.s-a.s)/(e.s-a.s||1),0,1)
   y=Math.max(y??-1e9,lerp(strip(a),strip(e),t))
  }
  return y
 }
 const world=(e,n)=>[O0+e/10,-(O1+n/10)]
 const top=(x,z)=>{const y=ground(x,z);return y===null?null:[x,y+LIFT,z]}
 /** the part of a ring on one side of a line: axis 0 or 1, keep above (1) or below (-1) */
 const half=(P,a,v,s)=>{const R=[];P.forEach((p,i)=>{const q=P[(i+1)%P.length],u=(p[a]-v)*s,t=(q[a]-v)*s;if(u>=0)R.push(p);if(u*t<0){const k=u/(u-t);R.push(p.map((n,m)=>lerp(n,q[m],k)))}});return R}
 const area=P=>P.reduce((n,p,i)=>{const q=P[(i+1)%P.length];return n+p[0]*q[1]-q[0]*p[1]},0)/2
 const per=w.chunks.map(()=>({lots:[],lanes:[]}))
 const home=(x,z)=>{const q=place(x,z);return q&&per[Math.floor(q.l.s/w.CHUNK)]}
 for(const q of data.lots){const P=[];for(let i=0;i<q.length;i+=2)P.push(world(q[i],q[i+1]));home(P.reduce((n,p)=>n+p[0],0)/P.length,P.reduce((n,p)=>n+p[1],0)/P.length)?.lots.push(P)}
 for(const [wd,...q] of data.lanes)for(let i=2;i<q.length;i+=2){const a=world(q[i-2],q[i-1]),b=world(q[i],q[i+1]);home((a[0]+b[0])/2,(a[1]+b[1])/2)?.lanes.push([wd/20,a,b])}
 /** the paving of one chunk: lay(three corners) */
 function*build(k,lay){
  // nothing is paved on a bank steeper than two in five
  const put=V=>{const y=V.map(p=>p[1]),x=V.map(p=>p[0]),z=V.map(p=>p[2]),up=Math.max(...y)-Math.min(...y);if(up<.4||up<.4*Math.hypot(Math.max(...x)-Math.min(...x),Math.max(...z)-Math.min(...z)))lay(V)}
  const c=per[k];if(!c)return
  let n=0
  const face=T=>{
   const V=[];let out=0
   for(let [x,z] of T){
    let q=place(x,z);if(!q)return
    if(q.true&&q.d<EDGE+WALK[1]){out++;const sg=q.k?1:-1,p=w.at(q.l.s,sg*(q.r.side[q.k].b+WALK[1]+EDGE),0);x=p[0];z=p[2];q=place(x,z)}      // a lot keeps behind the sidewalk
    const y=ground(x,z,q);if(y===null)return
    V.push([x,y+LIFT,z])
   }
   if(out<T.length)put(V)
  }
  for(const P of c.lots){
   const x0=Math.min(...P.map(p=>p[0])),x1=Math.max(...P.map(p=>p[0]))
   for(let i=Math.floor(x0/CUT);i*CUT<x1;i++){
    yield
    const S=half(half(P,0,i*CUT,1),0,(i+1)*CUT,-1);if(S.length<3)continue
    const z0=Math.min(...S.map(p=>p[1])),z1=Math.max(...S.map(p=>p[1]))
    for(let j=Math.floor(z0/CUT);j*CUT<z1;j++){
     const Q=half(half(S,1,j*CUT,1),1,(j+1)*CUT,-1);if(Q.length<3||Math.abs(area(Q))<.02)continue
     for(const f of ShapeUtils.triangulateShape(Q.map(p=>new Vector2(...p)),[]))face(f.map(i=>Q[i]))
     if(++n%12===0)yield
    }
   }
  }
  for(const [h,a,b] of c.lanes){
   const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)continue
   const tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,m=Math.ceil(l/3),row=t=>[-h,0,h].map(o=>[a[0]+tx*t-tz*o,a[1]+tz*t+tx*o])
   for(let i=0;i<m;i++){
    if(++n%12===0)yield
    const u=l*i/m,v=l*(i+1)/m,q=place(a[0]+tx*(u+v)/2,a[1]+tz*(u+v)/2);if(!q)continue
    const R=row(u-(i?0:h*.4)),S=row(v+(i===m-1?h*.4:0))
    for(let o=0;o<2;o++){
     const F=[R[o],R[o+1],S[o+1],S[o]].map(p=>[...p,place(...p)]);if(F.some(p=>!p[2]))continue
     // where it meets the avenue it is cut along the kerb and along both sides of the cycle track and the sidewalk
     const near=F.some(p=>p[2].true&&p[2].d<WALK[1]),bands=near?DRIVE:[[-1e9,1e9]]
     for(const [lo,hi] of bands){
      const Q=near?half(half(F.map(([x,z,c])=>[c.d,x,z]),0,lo,1),0,hi,-1).map(p=>[p[1],p[2]]):F
      if(Q.length<3)continue
      const V=Q.map(p=>top(p[0],p[1]));if(V.some(p=>!p))continue
      for(let n=2;n<V.length;n++)put([V[0],V[n-1],V[n]])
     }
    }
   }
  }
 }
 /** the rows of bays as parked.js takes them: broken where a bay would reach the sidewalk, a bridge or a slope */
 function rows(){
  const R=[]
  for(const [e0,n0,e1,n1,n,full] of data.rows){
   const a=world(e0,n0),b=world(e1,n1),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l;let run=[]
   const end=()=>{
    if(run.length>1){const p=run[0],q=run.at(-1),lean=run.reduce((m,r)=>m+r.lean,0)/run.length;R.push([p.x*10,-p.z*10,q.x*10,-q.z*10,run.length,p.y*100,q.y*100,lean*100,full])}
    run=[]
   }
   for(let i=0;i<n;i++){
    const u=i/(n-1),x=lerp(a[0],b[0],u),z=lerp(a[1],b[1],u),q=place(x,z)
    let ok=q&&!(q.true&&q.d<WALK[1]+3.4)
    const y=ok?ground(x,z,q):null,f=ok?ground(x+nx*2.5,z+nz*2.5):null,g=ok?ground(x-nx*2.5,z-nz*2.5):null
    if(y===null||f===null||g===null||Math.abs(f-g)>.5){end();continue}
    const me={x,y:Math.max(y,(f+g)/2)+LIFT,z,lean:f-g}
    if(run.length>1){const p=run[0],m=run.length;if(run.some((r,k)=>Math.abs(lerp(p.y,me.y,k/m)-r.y)>.06)||Math.abs(p.lean-me.lean)>.12)end()}
    run.push(me)
   }
   end()
  }
  return R
 }
 /** the lamp posts {s, p, arm, tilt}. busy(x,z): is something else there? */
 function lamps(busy){
  const R=[]
  for(const {x,z,arm} of lotLamps(data,[O0,O1],(x,z)=>{
   const q=place(x,z);if(!q||q.true&&q.d<WALK[1]+1||busy(x,z))return false
   const y=ground(x,z,q),n=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>ground(x+a*2.5,z+b*2.5))
   return y!==null&&n.every(v=>v!==null&&Math.abs(v-y)<.6)
  })){
   const y=ground(x,z)+LIFT,f=(a,b)=>ground(x+a,z+b)??y,g=(a,b)=>{const v=(f(a,b)-f(-a,-b))/12;return Math.abs(v)<.12?v:0}
   R.push({s:place(x,z).l.s,p:[x,y,z],arm,tilt:[g(6,0),g(0,6)]})
  }
  return R
 }
 /** does a driveway pass within m metres of this place in the verge? */
 const drives=new Map(),key=(x,z)=>Math.floor(x/20)+','+Math.floor(z/20)
 for(const c of per)for(const [h,a,b] of c.lanes){const l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=0;t<=l+2;t+=2){const u=Math.min(1,t/(l||1)),x=lerp(a[0],b[0],u),z=lerp(a[1],b[1],u),k=key(x,z);(drives.get(k)??drives.set(k,[]).get(k)).push([x,z,h])}}
 const onDrive=(x,z,m)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [a,b,h] of drives.get(key(x+i*20,z+j*20))??[])if(Math.hypot(a-x,b-z)<h+m)return true;return false}
 return {build,rows,lamps,ground,place,onDrive,per}
}
