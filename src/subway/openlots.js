// Parking lots, driveways and parked cars beside the open-air parts of Lines 1 and 2, laid on the ground outside.js has drawn, triangle by triangle.
// The lanes are mapped (OpenStreetMap, tools/bake_lrt_lots.py); widths, bays and how full they are, are estimates.
import {ShapeUtils,Vector2} from 'three'
import {lotLamps} from './lotlamps.js'
const LOT=[.100,.102,.108],LINE=[.62,.62,.58],LIFT=.07,GRID=40
const lerp=(a,b,t)=>a+(b-a)*t
const hash=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return((n^n>>>15)>>>0)/4294967296}
/** the part of a ring to the left of the way from a to b */
const cut=(P,a,b)=>{const R=[],f=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],u=f(p),v=f(q);if(u>=0)R.push(p);if(u*v<0){const t=u/(u-v);R.push([lerp(p[0],q[0],t),lerp(p[1],q[1],t)])}}return R}
const area=P=>{let n=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];n+=p[0]*q[1]-q[0]*p[1]}return n/2}
const cells=(x0,x1,z0,z1,f)=>{for(let i=Math.floor(x0/GRID);i<=Math.floor(x1/GRID);i++)for(let j=Math.floor(z0/GRID);j<=Math.floor(z1/GRID);j++)f(i*65536+j)}
const box=P=>[Math.min(...P.map(p=>p[0])),Math.max(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[1]))]

export function openlots(data,[O0,O1]){
 const world=(e,n)=>[O0+e/10,-(O1+n/10)],polys=new Map(),spots=new Map(),into=(m,k,v)=>{(m.get(k)??m.set(k,[]).get(k)).push(v)}
 const add=P=>{const v={P,b:box(P)};cells(...v.b,k=>into(polys,k,v))}
 for(const q of data.lots){const P=[];for(let i=0;i<q.length;i+=2)P.push(world(q[i],q[i+1]));add(P)}
 for(const [w,...q] of data.lanes)for(let i=2;i<q.length;i+=2){
  const a=world(q[i-2],q[i-1]),b=world(q[i],q[i+1]),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)continue
  const h=w/20,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,p=(o,t,k)=>[k[0]+tx*t-tz*o,k[1]+tz*t+tx*o],u=i>2?h*.4:0,v=i<q.length-2?h*.4:0;add([p(-h,-u,a),p(h,-u,a),p(h,v,b),p(-h,v,b)])
 }
 data.rows.forEach(([e0,n0,e1,n1,n,full],r)=>{
  const a=world(e0,n0),b=world(e1,n1),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l
  for(let i=0;i<n;i++){const x=lerp(a[0],b[0],i/(n-1)),z=lerp(a[1],b[1],i/(n-1)),h=hash(r*131+i*17+7);cells(x,x,z,z,k=>into(spots,k,{x,z,tx,tz,h,car:hash(r*977+i*31)*100<full,last:i===n-1}))}
 })
 const posts=new Map();for(const l of lotLamps(data,[O0,O1]))cells(l.x,l.x,l.z,l.z,k=>into(posts,k,l))
 /** q: one chunk from outside.js, chunk: its number. A little at a time; in the end {p,col}, its paving by three corners, its cars {p, way, up, h: 0..1} and its lamp posts {p, arm, tilt} */
 return function*lay(q,chunk){
  const p=[],col=[],cars=[],lamps=[],other=new Map()
  const put=(a,b,c,k)=>{p.push(...a,...b,...c);for(let i=0;i<3;i++)col.push(...k)}
  const tri=f=>[0,1,2].map(j=>{const o=q.idx[f*3+j]*3;return [q.p[o],q.p[o+1],q.p[o+2]]})
  const flat=[]
  for(let f=0;f<q.kinds.length;f++){
   if(f%400===399)yield
   const kind=q.kinds[f]
   const V=tri(f),A=area(V.map(v=>[v[0],v[2]]));if(Math.abs(A)<.01)continue
   if(A<0)V.reverse()
   const P=V.map(v=>[v[0],v[2]]),b=box(P),t={V,P,b,A:Math.abs(A)}
   if(kind==='ground')flat.push(t);else cells(...b,k=>into(other,k,t))
  }
  const inside=(t,x,z)=>x>=t.b[0]&&x<=t.b[1]&&z>=t.b[2]&&z<=t.b[3]&&t.P.every((a,i)=>{const b=t.P[(i+1)%3];return (b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])>=0})
  const taken=(x,z)=>(other.get(Math.floor(x/GRID)*65536+Math.floor(z/GRID))??[]).some(t=>inside(t,x,z))
  let n=0
  const lit=new Map()
  const here=new Map()      // pieces of ground overlap: each bay lies on the highest, and in one chunk only
  for(const t of flat){
   if(++n%2===0)yield
   const {V,P,b}=t,[a,c,d]=V,ux=c[0]-a[0],uy=c[1]-a[1],uz=c[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2]
   let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(ny<0){nx=-nx;ny=-ny;nz=-nz}
   const l=Math.hypot(nx,ny,nz);if(ny/l<.93)continue      // nothing is paved on a bank steeper than two in five
   const y=(x,z)=>a[1]-(nx*(x-a[0])+nz*(z-a[2]))/ny,seen=new Set()
   cells(...b,k=>{for(const v of polys.get(k)??[])if(!seen.has(v)){seen.add(v)
    if(v.b[0]>b[1]||v.b[1]<b[0]||v.b[2]>b[3]||v.b[3]<b[2])continue
    let Q=v.P;for(let i=0;i<3&&Q.length>2;i++)Q=cut(Q,P[i],P[(i+1)%3])
    if(Q.length<3||Math.abs(area(Q))<.02)continue
    const W=Q.map(([x,z])=>[x,y(x,z)+LIFT,z])
    for(const f of ShapeUtils.triangulateShape(Q.map(q=>new Vector2(...q)),[]))put(W[f[0]],W[f[1]],W[f[2]],LOT)
   }})
   cells(...b,k=>{for(const l of posts.get(k)??[]){
    if((l.of??chunk)!==chunk||!inside(t,l.x,l.z)||(lit.get(l)?.h??-1e9)>=y(l.x,l.z))continue
    if([[0,0],[1.2,0],[-1.2,0],[0,1.2],[0,-1.2]].some(([u,w])=>taken(l.x+u,l.z+w)))continue
    l.of=chunk;lit.set(l,{h:y(l.x,l.z),tilt:[-nx/ny,-nz/ny].map(v=>Math.abs(v)<.12?v:0)})
   }})
   cells(...b,k=>{for(const s of spots.get(k)??[]){
    if((s.of??chunk)!==chunk||!inside(t,s.x,s.z)||(here.get(s)?.h??-1e9)>=y(s.x,s.z))continue
    const cx=s.tz,cz=-s.tx;let clear=true      // the way into the bay
    for(const u of [-2.6,0,2.6])for(const w of [-1.3,1.3])if(taken(s.x+cx*u+s.tx*w,s.z+cz*u+s.tz*w))clear=false
    if(!clear)continue
    s.of=chunk;const bay={h:y(s.x,s.z),p:[],car:null};here.set(s,bay)
    const put=(...v)=>{for(const a of v)bay.p.push(...a)}
    const g=(u,w)=>{const x=s.x+cx*u+s.tx*w,z=s.z+cz*u+s.tz*w;return [x,y(x,z)+LIFT+.03,z]}
    for(const w of s.last?[-1.35,1.35]:[-1.35]){const A=g(-2.5,w-.06),B=g(-2.5,w+.06),C=g(2.5,w+.06),D=g(2.5,w-.06);put(A,B,C,A,C,D)}
    if(s.car){const e=s.h<.5?1:-1,o=(s.h*37%1-.5)*.5,on=inside(t,s.x+cx*o*e,s.z+cz*o*e),at=g(on?o*e:0,0);bay.car={p:at,way:[cx*e,cz*e],up:[nx/l,ny/l,nz/l],h:s.h}}
   }})
  }
  for(const [l,{h,tilt}] of lit)if(Math.abs(h)<1e6)lamps.push({p:[l.x,h+LIFT,l.z],arm:l.arm,tilt})
  for(const b of here.values()){p.push(...b.p);for(let i=0;i<b.p.length;i+=3)col.push(...LINE);if(b.car)cars.push(b.car)}
  return {p,col,cars,lamps}
 }
}
