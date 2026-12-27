import{sunShades}from'./sun_shade.js'
import {vehicleShape,models,modelIndex,paintPanels,palette,closeRange} from './vehicle.js'
// Cars on the streets and highways near the track. The lanes come from tools/bake_cars.py. Each car keeps its distance to the one ahead,
// stops at red lights (drawn here too) and waits at a level crossing while its gates are down
import * as THREE from 'three';import{MB}from'./util.js';import{U}from'./materials.js';
const FAR=430,HIDE=150,MAX=260,TRUCKS=40,CYCLE=58;   // metres from the camera; no car appears or goes closer than HIDE while it can be seen
export const PAINT=palette.map(h=>new THREE.Color(h));
const shape=truck=>{const m=new MB(),W=[1,1,1],K=[.028,.033,.04],B=[.03,.03,.032],b=(x,y,z,a,h,d,c)=>m.box(x,y,z,a,h,d,c);   // x: ahead
  const L=truck?8.2:4.5,w=truck?2.4:1.82;
  m.quad([-L/2-.1,.03,w/2+.12],[L/2+.1,.03,w/2+.12],[L/2+.1,.03,-w/2-.12],[-L/2-.1,.03,-w/2-.12],[.035,.035,.037]);   // its shade on the road
  for(const x of[-L*.31,L*.31])for(const z of[-1,1])b(x,truck?.46:.33,z*(w/2-.12),truck?.92:.66,truck?.92:.66,.26,B);
  if(truck){b(-1,1.95,0,6.1,2.6,w,W);b(3.1,1.35,0,1.9,1.9,w-.1,[.75,.76,.78]);b(3.12,1.85,0,1.92,.7,w-.06,K);b(0,.6,0,8,.3,w-.5,B);return m.geo()}
  b(0,.62,0,L,.62,w,W);const y0=.93,y1=1.46,z0=w/2-.06,z1=w/2-.26,X=[-1.95,-1.35,.45,1.2];   // the cabin: glass all round under a painted roof
  for(const s of[1,-1]){const q=[[X[0],y0,s*z0],[X[3],y0,s*z0],[X[2],y1,s*z1],[X[1],y1,s*z1]];m.quad(...(s>0?q:[q[1],q[0],q[3],q[2]]),K)}
  m.quad([X[3],y0,z0],[X[3],y0,-z0],[X[2],y1,-z1],[X[2],y1,z1],K);m.quad([X[0],y0,-z0],[X[0],y0,z0],[X[1],y1,z1],[X[1],y1,-z1],K);m.quad([X[1],y1,z1],[X[2],y1,z1],[X[2],y1,-z1],[X[1],y1,-z1],W);
  return m.geo()};
export const carShape=()=>shape(false);
const lamps=()=>{const m=new MB(),q=(x,y,z,w,h,c,s)=>m.quad([x,y-h,z+s*w],[x,y-h,z-s*w],[x,y+h,z-s*w],[x,y+h,z+s*w],c);for(const z of[-.66,.66]){q(2.27,.72,z,.24,.12,[1,.95,.82],1);q(-2.27,.76,z,.24,.1,[.95,.04,.02],-1)}return m.geo()};
// a traffic light: pole at the kerb, an arm over the lanes, two yellow heads. x: ahead for the drivers, who see the side at -x; z: to their right
const HEADS=[[-.18,3.1,-.32],[-.18,5.2,-3.9]],LIT=[[.36,0],[0,1],[-.36,2]];
const signal=()=>{const m=new MB(),G=[.30,.31,.32],Y=[.62,.42,.03],K=[.03,.03,.03];m.box(0,2.9,0,.16,5.8,.16,G);m.box(0,5.75,-2,.1,.1,4.1,G);m.box(0,.12,0,.42,.24,.42,G);
  for(const[x,y,z]of HEADS){m.box(x,y,z,.24,1.16,.36,Y);for(const[h]of LIT)m.quad([x-.125,y+h-.12,z-.12],[x-.125,y+h-.12,z+.12],[x-.125,y+h+.12,z+.12],[x-.125,y+h+.12,z-.12],K)}return m.geo()};
const bulb=()=>{const m=new MB();for(const[x,y,z]of HEADS)m.quad([x-.14,y-.13,z-.13],[x-.14,y-.13,z+.13],[x-.14,y+.13,z+.13],[x-.14,y+.13,z-.13],[1,1,1]);return m.geo()};
const LAMP=[[.85,.004,.004],[1,.38,0],[0,.62,.16]].map(c=>new THREE.Color(...c)),POLES=70;
class Lane{constructor([kmh,q,stops]){const n=q.length/3;this.v0=kmh/3.6;this.stops=stops;this.x=new Float32Array(n);this.y=new Float32Array(n);this.z=new Float32Array(n);this.s=new Float32Array(n);let e=0,o=0,u=0;
    for(let i=0;i<n;i++){e+=q[i*3];o+=q[i*3+1];u+=q[i*3+2];this.x[i]=e/10;this.z[i]=-o/10;this.y[i]=u/10;if(i)this.s[i]=this.s[i-1]+Math.hypot(this.x[i]-this.x[i-1],this.z[i]-this.z[i-1])}
    this.len=this.s[n-1];this.cars=[];this.on=false;this.gap=kmh>80?62:kmh>50?70:85;this.at0={x:0,y:0,z:0};
    this.c=[];for(let s=0;s<this.len+30;s+=30){const p=this.at(Math.min(s,this.len),{});this.c.push(p.x,p.z)}}
  at(s,o){let a=0,b=this.s.length-1;while(b-a>1){const m=a+b>>1;this.s[m]<=s?a=m:b=m}const t=Math.max(0,Math.min(1,(s-this.s[a])/(this.s[b]-this.s[a]||1)));o.x=this.x[a]+(this.x[b]-this.x[a])*t;o.y=this.y[a]+(this.y[b]-this.y[a])*t;o.z=this.z[a]+(this.z[b]-this.z[a])*t;return o}}
const green=(k,g,t)=>{const p=(t+k*17.3)%CYCLE;return g?p>30&&p<53:p<25};
/** 0 red, 1 amber, 2 green */
export const shows=(k,g,t)=>green(k,g,t)?2:green(k,g,t-3)?1:0;
// Adjacent motorway paths can share a stretch of pavement at a lane drop.
// Give them one following order through the taper. Each vehicle keeps its
// own path, including where the two paths separate again. Check once on load.
function sharedPavement(a,b){
  if(a.v0<=80/3.6||a.v0!==b.v0||a.stops.length||b.stops.length||Math.abs(a.len-b.len)>3)return false
  let run=0,longest=0
  const n=Math.ceil(a.len/20)
  for(let i=0;i<=n;i++){
    const p=a.at(a.len*i/n,a.at0),q=b.at(b.len*i/n,b.at0)
    const d=(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2
    if(d>4*4)return false
    run=d<1.7*1.7?run+1:0
    longest=Math.max(longest,run)
  }
  return longest>=4
}
// The low crossbeam of the Gardiner ramp above Lake Shore has 1.92 m
// over the westbound lanes. Test the route once so a truck never spawns
// on a path that cannot carry it. Other traffic stays on the same path.
function lowBeam(l){
  for(let i=1;i<l.x.length;i++){
    const x=l.x[i-1],z=l.z[i-1],dx=l.x[i]-x,dz=l.z[i]-z
    if(Math.min(x,x+dx)>785||Math.max(x,x+dx)<776)continue
    // Beam runs from (777.57,-132.26) to (783.12,-113.46).
    const det=dx*18.8-dz*5.55
    if(Math.abs(det)<1e-6)continue
    const a=777.57-x,b=-132.26-z,t=(a*18.8-b*5.55)/det,u=(a*dz-b*dx)/det
    if(t>=0&&t<=1&&u>=0&&u<=1){
      const h=l.y[i-1]+(l.y[i]-l.y[i-1])*t
      if(h<1.15&&h+3.4>1.15)return true
    }
  }
  return false
}
function streams(rows){
  const lanes=[]
  for(const row of rows){
    const l=new Lane(row),prev=lanes.at(-1)
    if(prev&&!prev.branch&&sharedPavement(prev,l)){
      prev.branch=l
      prev.alternate=false
      prev.gap=40
    }else lanes.push(l)
  }
  return lanes
}
// Elsewhere lanes run into each other at junctions, ramps and lane drops, and two may lie on one another for a while.
// Same way: each lane knows the stretches it shares ({m: the other lane, s0..s1 here, t0..t1 there}), and its cars follow
// whoever is ahead on either. Opposite ways: both move to their own right. Worked out once, on load.
const GRID=8,EVERY=4,WIDE=2.1,APART=3
function samples(lanes){
  const G=new Map()
  lanes.forEach((l,i)=>{for(const p of l.branch?[l,l.branch]:[l])for(let s=0;s<=p.len;s+=EVERY){
    const a=p.at(s,{}),b=p.at(Math.min(p.len,s+2),{}),c=p.at(Math.max(0,s-2),{}),n=Math.hypot(b.x-c.x,b.z-c.z)||1
    const k=Math.floor(a.x/GRID)+','+Math.floor(a.z/GRID),v={i,p,s:s*l.len/p.len,x:a.x,y:a.y,z:a.z,dx:(b.x-c.x)/n,dz:(b.z-c.z)/n};G.has(k)?G.get(k).push(v):G.set(k,[v])}})
  return G
}
/** every two samples of different lanes beside each other: f(a, b, metres b lies to the right of a, same way?) */
function beside(G,wide,f){for(const[k,A]of G){const[u,v]=k.split(',').map(Number);for(const a of A)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const b of G.get((u+i)+','+(v+j))??[]){
  if(a.i===b.i||Math.abs(a.y-b.y)>2)continue;const x=b.x-a.x,z=b.z-a.z,on=x*a.dx+z*a.dz,right=-x*a.dz+z*a.dx,dot=a.dx*b.dx+a.dz*b.dz
  if(Math.abs(on)<=EVERY*.75&&Math.abs(right)<wide&&Math.abs(dot)>.85)f(a,b,right,dot>0,on)}}}
function spread(lanes){
  const push=new Map()
  beside(samples(lanes),APART,(a,b,right,same)=>{if(same||a.p!==lanes[a.i]||lanes[a.i].branch)return;const need=(APART+right)/2;if(need<=0)return
    const m=push.get(a.i)??push.set(a.i,[]).get(a.i),k=Math.round(a.s/EVERY);m[k]=Math.max(m[k]??0,Math.min(1.6,need))})
  for(const[i,m]of push){const l=lanes[i],n=Math.max(2,Math.ceil(l.len/EVERY)+1),R=6,off=k=>{let o=0;for(let j=-R;j<=R;j++)o=Math.max(o,(m[k+j]??0)*(1-Math.abs(j)/(R+1)));return o}
    if(m.reduce((c)=>c+1,0)*EVERY<8)continue
    const ss=[...new Set([...l.s,...Array.from({length:n},(_,k)=>Math.min(l.len,k*EVERY))])].sort((a,b)=>a-b),x=[],y=[],z=[]
    for(const s of ss){const p=l.at(s,{}),a=l.at(Math.min(l.len,s+3),{}),b=l.at(Math.max(0,s-3),{}),d=Math.hypot(a.x-b.x,a.z-b.z)||1,k=s/EVERY,f=Math.floor(k),o=off(f)+(off(f+1)-off(f))*(k-f);x.push(p.x-(a.z-b.z)/d*o);y.push(p.y);z.push(p.z+(a.x-b.x)/d*o)}
    // the metres along stay as they were, so that the stops keep their places
    l.x=Float32Array.from(x);l.y=Float32Array.from(y);l.z=Float32Array.from(z);l.s=Float32Array.from(ss)}
}
function links(lanes){
  const P=new Map()
  beside(samples(lanes),WIDE,(a,b,right,same,on)=>{if(!same)return;const k=a.i*4096+b.i;(P.get(k)??P.set(k,[]).get(k)).push([a.s,b.s-on])})
  for(const l of lanes)l.share=[]
  for(const[k,A]of P){A.sort((p,q)=>p[0]-q[0]);const l=lanes[k>>12],m=lanes[k&4095]
    for(let i=0,j;i<A.length;i=j){for(j=i+1;j<A.length&&A[j][0]-A[j-1][0]<EVERY*4&&Math.abs(A[j][1]-A[j-1][1])<EVERY*5;)j++
      l.share.push({m,s0:A[i][0],s1:A[j-1][0],t0:A[i][1],t1:A[j-1][1]})}}
}
/** crossings on the level where no junction holds one back while the other goes: which lane gives way, {m: the other, s: metres along this one, t: along that} */
function gives(lanes){
  for(const l of lanes)l.give=[]
  const X=new Map(),lit=(l,s)=>l.stops.filter(q=>q[1]>=0&&q[0]<s+3&&q[0]>s-45)
  const G=samples(lanes)
  for(const[k,A]of G){const[u,v]=k.split(',').map(Number);for(const a of A)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const b of G.get((u+i)+','+(v+j))??[]){
    const d=Math.hypot(a.x-b.x,a.z-b.z);if(b.i<=a.i||d>3||Math.abs(a.y-b.y)>2||Math.abs(a.dx*b.dx+a.dz*b.dz)>.85)continue
    const q=a.i+','+b.i+','+Math.round(a.s/40),o=X.get(q);if(!o||d<o.d)X.set(q,{d,a,b})}}
  for(const{a,b}of X.values()){const l=lanes[a.i],m=lanes[b.i],P=lit(l,a.s),Q=lit(m,b.s),p=P.length>0,q=Q.length>0;if(P.some(x=>Q.some(y=>x[1]===y[1]&&x[2]!==y[2])))continue   // one junction shows them red and green in turn
    const first=p!==q?p:l.v0>=m.v0;first?m.give.push({m:l,s:b.s,t:a.s}):l.give.push({m,s:a.s,t:b.s})}
  // crossings close together are waited for before the first of them, never on top of one
  for(const l of lanes){l.give.sort((a,b)=>a.s-b.s);l.give.forEach((q,k)=>{const p=l.give[k-1];q.h=p&&q.s-p.s<14?p.h:q.s})}
}
/** where a lane that ends runs into the middle of another: {m, t: metres along it} */
function joins(lanes){
  const G=samples(lanes)
  for(const l of lanes){l.into=null;if(l.branch)continue
    const p=l.at(l.len,{}),q=l.at(Math.max(0,l.len-3),{}),n=Math.hypot(p.x-q.x,p.z-q.z)||1,dx=(p.x-q.x)/n,dz=(p.z-q.z)/n;let best=3
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const b of G.get((Math.floor(p.x/GRID)+i)+','+(Math.floor(p.z/GRID)+j))??[]){const m=lanes[b.i];if(m===l||m.branch||m.len-b.s<30||Math.abs(b.y-p.y)>1.5||b.dx*dx+b.dz*dz<.8)continue
      const x=b.x-p.x,z=b.z-p.z,on=x*dx+z*dz,side=Math.abs(x*dz-z*dx);if(Math.abs(on)<=EVERY*.6&&side<best){best=side;l.into={m,t:b.s-on}}}}
}
/** metres along the other lane for metres along this one */
const over=(q,s)=>s<=q.s0||q.s1-q.s0<1?q.t0+s-q.s0:s>=q.s1?q.t1+s-q.s1:q.t0+(s-q.s0)*(q.t1-q.t0)/(q.s1-q.s0)
export class RoadCars{
  constructor(root,lanes,W){this.lanes=streams(lanes);spread(this.lanes);links(this.lanes);joins(this.lanes);gives(this.lanes);this.lanes.forEach((l,i)=>{l.n=i;l.low=lowBeam(l)||(l.branch?lowBeam(l.branch):false)});this.W=W;this.t=Math.random()*600;this.next=0;this.hidden=false;
    const mk=(g,n,mat)=>{const o=new THREE.InstancedMesh(g,mat,n);o.frustumCulled=false;o.count=0;o.receiveShadow=true;root.add(o);return o};
    const mat=paintPanels(new THREE.MeshLambertMaterial({vertexColors:true}));
    this.near=models.map((name,i)=>mk(vehicleShape(name),i===3?TRUCKS:MAX,mat));
    this.body=mk(shape(false),MAX,mat);this.truck=mk(shape(true),TRUCKS,mat);this.lamp=mk(lamps(),MAX,new THREE.MeshBasicMaterial({vertexColors:true,fog:true}));
    this.pole=mk(signal(),POLES,mat);this.bulb=mk(bulb(),POLES,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}));this.at=new Map();
    this.shades=sunShades(root,MAX+TRUCKS,-.02);
    this.vehicles=[...this.near,this.body,this.truck,this.lamp];
    for(const o of[...this.near,this.body,this.truck,this.bulb])o.setColorAt(0,PAINT[0]);this.M=new THREE.Matrix4();this.X=new THREE.Vector3();this.Y=new THREE.Vector3();this.Z=new THREE.Vector3();this.f=new THREE.Vector3()}
  car(s,v,l){const truck=Math.random()<(l.v0>20?.13:.06)&&!l.low;return{s,v,branch:l.branch&&(l.alternate=!l.alternate),L:truck?8.4:4.6,truck,c:PAINT[Math.random()*PAINT.length|0],k:.88+Math.random()*.22,h:.96+Math.random()*.2,g:l.gap*(.35+Math.random()*1.5)}}
  /** no new car on a level crossing, or too close to one to stop */
  clear(l,s){
    // Even the longest vehicle must fit before the lane ends.
    if(s+4.2>l.len)return false
    for(const q of l.share)if(q.m.on&&s>q.s0-8&&s<q.s1+8){const t=over(q,s);for(const o of q.m.cars)if(Math.abs(o.s-t)<11)return false}
    return!l.stops.some(q=>q[1]<0&&s>q[0]-40&&s<q[4]+8)}
  /** can a car come or go at this place without being seen? */
  unseen(l,s,cam){const p=l.at(s,l.at0),x=p.x-cam.x,z=p.z-cam.z,d=Math.hypot(x,z);return d>HIDE&&(d>FAR*.8||x*this.f.x+z*this.f.z<0)||d>FAR*.55}
  /** one pole for each approach to a junction, at the kerb beside its outermost lane, clear of every lane and track */
  poles(k){const A=[],out=[],near=[];for(const l of this.lanes)if(l.on)for(const q of l.stops)if(q[1]===k){const p=l.at(q[0],{}),a=l.at(q[0]+3,{}),b=l.at(q[0]-3,{}),n=Math.hypot(a.x-b.x,a.z-b.z)||1;A.push({l,s:q[0],g:q[2],x:p.x,y:p.y,z:p.z,dx:(a.x-b.x)/n,dz:(a.z-b.z)/n})}
    if(!A.length)return out;for(const l of this.lanes)if(l.on)for(let s=0;s<l.len;s+=1.5){const p=l.at(s,{});if(Math.abs(p.x-A[0].x)<90&&Math.abs(p.z-A[0].z)<90)near.push(p.x,p.y,p.z)}
    const right=(a,b)=>-(b.x-a.x)*a.dz+(b.z-a.z)*a.dx;   // how far b is to the right of a
    for(const a of A){if(A.some(b=>b!==a&&a.dx*b.dx+a.dz*b.dz>.85&&Math.abs((b.x-a.x)*a.dx+(b.z-a.z)*a.dz)<14&&right(a,b)>1&&right(a,b)<9))continue;   // another lane of this street is nearer the kerb
      place:for(const side of[2.7,3.3,4])for(const on of[1.5,-1.5,4,-5]){const p=a.l.at(a.s+on,{}),x=p.x-a.dz*side,z=p.z+a.dx*side;
        for(let i=0;i<near.length;i+=3)if(Math.abs(near[i+1]-p.y)<5&&(near[i]-x)**2+(near[i+2]-z)**2<2.4*2.4)continue place;
        if(this.W.trackDist(x,z)<5||out.some(o=>(o.x-x)**2+(o.z-z)**2<4))continue;
        const m=new THREE.Matrix4().makeBasis(new THREE.Vector3(a.dx,0,a.dz),new THREE.Vector3(0,1,0),new THREE.Vector3(-a.dz,0,a.dx));m.setPosition(x,p.y,z);out.push({x,z,y:p.y,k,g:a.g,m});break place}}
    return out}
  lights(cam){let n=0;for(const P of this.at.values())for(const p of P){const x=p.x-cam.x,z=p.z-cam.z;if(n>=POLES||x*this.f.x+z*this.f.z<-12||x*x+z*z>FAR*FAR)continue;const w=shows(p.k,p.g,this.t);this.pole.setMatrixAt(n,p.m);
      const e=this.M.copy(p.m).elements;e[13]+=LIT[w===2?2:w===1?1:0][0];this.bulb.setMatrixAt(n,this.M);this.bulb.setColorAt(n++,LAMP[w])}
    for(const o of[this.pole,this.bulb]){o.count=n;o.visible=n>0;if(n)o.instanceMatrix.needsUpdate=true}if(n&&this.bulb.instanceColor)this.bulb.instanceColor.needsUpdate=true}
  windows(cam){for(const l of this.lanes){let a=1e9,b=-1;for(let i=0;i<l.c.length;i+=2)if((l.c[i]-cam.x)**2+(l.c[i+1]-cam.z)**2<FAR*FAR){a=Math.min(a,i*15);b=i*15}
      if(b<0){l.on=false;l.cars.length=0;continue}
      const fresh=!l.on||b<l.a||a>l.b;l.on=true;l.a=Math.max(0,a-15);l.b=Math.min(l.len,b+15);
      // Back up the entry when the visible area clips a junction. The
      // first vehicle needs braking room before the stop or yield line.
      for(const q of l.stops)if(q[1]>=0&&l.a>q[0]-25&&l.a<q[0]+20)l.a=Math.max(0,q[0]-25)
      for(const q of l.give)if(l.a>q.h-35&&l.a<q.s+10)l.a=Math.max(0,q.h-35)
      if(fresh){l.cars.length=0;for(let s=l.b-Math.random()*l.gap;s>l.a;){const c=this.car(s,l.v0*.8,l);if(this.clear(l,s)){
        // A newly visible queue must be able to stop before the lane
        // runs out, including where lanes converge.
        if(!l.into&&l.len-s<90&&!this.unseen(l,l.len,cam))c.v=Math.min(c.v,Math.sqrt(5*Math.max(0,l.len-s-c.L/2-2)))
        l.cars.push(c)
      }s-=c.g+c.L}}}
    const K=new Map();for(const l of this.lanes)if(l.on)for(const q of l.stops)if(q[1]>=0&&!K.has(q[1])){const p=l.at(q[0],l.at0);K.set(q[1],Math.hypot(p.x-cam.x,p.z-cam.z))}
    for(const k of this.at.keys())if(!K.has(k))this.at.delete(k);for(const[k,d]of K)if(d<FAR-110&&!this.at.has(k))this.at.set(k,this.poles(k))}
  /** is there room for car c at the end of lane l to go on into the next? */
  room(l,c){const j=l.into;if(!j||!j.m.on)return false;const t=j.t+c.s-l.len;if(j.m.stops.some(q=>q[1]<0&&t>q[0]-6&&t<q[4]+8))return false
    return j.m.cars.every(o=>{const d=o.s-t,g=Math.abs(d)-(o.L+c.L)/2;const a=d>=0?c.v:o.v,b=d>=0?o.v:c.v;return g>2+a*.5+(a>b?(a*a-b*b)/7:0)})}
  /** car c leaves lane l for the one it joins, easing over from where it was */
  go(l,c){const{m,t}=l.into,p=l.at(c.s,{});c.s+=t-l.len;const q=m.at(c.s,{});c.ox=p.x-q.x;c.oz=p.z-q.z;let i=0;while(i<m.cars.length&&m.cars[i].s>c.s)i++;m.cars.splice(i,0,c)}
  /** what holds a car back at stop q? */
  shut(l,q,i,t){if(q[1]>=0)return!green(q[1],q[2],t);let x=q[5];if(!x||x.gone){x=null;for(const T of this.W.tiles.values())if(T.xg)for(const c of T.xg)if(Math.hypot(c.x-q[2],c.z+q[3])<14){x=c;x.tile=T}q[5]=x}
    if(x&&this.W.tiles.get(x.tile.i+','+x.tile.j)!==x.tile){q[5]=null;return true}
    if(!x||x.on||x.down>.02)return true;const c=l.cars[i-1];return!!c&&c.s-c.L/2+c.v*c.v/9<q[4]+l.cars[i].L+2.5}   // never stop on the rails: wait until there is room beyond, even if the one ahead brakes now
  step(l,dt,t,cam){const C=l.cars;for(let i=0;i<C.length;i++){const c=C[i],v0=l.v0*c.k;let need=0;c.to=null
      // of everything ahead, what asks for the hardest braking counts: the nearest may be pulling away while one beyond it stands
      const ask=(g,dv)=>(1.8+Math.max(0,c.v*1.25+c.v*dv/3.8))/Math.max(.2,g),hold=(g,dv,to=null)=>{const n=ask(g,dv);if(n>need){need=n;c.to=to}};if(i){const o=C[i-1];hold(o.s-o.L/2-c.s-c.L/2,c.v-o.v)}
      // whoever is ahead on a lane that shares this pavement, from a little before it does
      for(const q of l.share){const near=14+2.4*Math.max(l.v0,q.m.v0);if(!q.m.on||c.s<q.s0-near||c.s>q.s1+2)continue;const t=over(q,c.s)
        for(const o of q.m.cars){const d=o.s-t;if(d<0||d===0&&q.m.n>l.n)break;if(o.s-o.L/2>q.t1+3||o.s<q.t0-near)continue;hold(d-o.L/2-c.L/2,c.v-o.v,o)}}
      const front=c.s+c.L/2;for(const q of l.stops){const d=q[0]-front;if(d<-.5||d>90)continue;if(ask(d+1.5,c.v)>need&&c.v*c.v/(2*Math.max(.3,d))<4.5&&this.shut(l,q,i,t))hold(d+1.5,c.v)}
      for(const q of l.give){let h=q.h-5;for(const k of l.stops)if(k[1]<0&&k[4]<q.h&&h-c.L<k[4]+1.5)h=Math.min(q.h-1.5,k[4]+c.L+1.5);   // a long one draws up closer, to have its tail off the rails
        const d=h-front;if(!q.m.on||d<-1||d>70||ask(d+1.5,c.v)<=need||c.v*c.v/(2*Math.max(.3,d))>4.5)continue
        if(q.m.cars.some(o=>{const e=q.t-o.s;return e>-o.L/2-3&&e<o.L/2+4+o.v*(3.5+(q.s-q.h)/6)}))hold(d+1.5,c.v,c)}
      if(!i&&l.b>=l.len&&l.len-front<60&&!this.unseen(l,l.len,cam)&&!this.room(l,c))hold(l.len-front+1.5,c.v)
      c.a=Math.max(-7,1.7*(1-(c.v/v0)**4-need*need))}
    for(const c of C){const v=Math.max(0,c.v+c.a*dt);c.s+=(c.v+v)*.5*dt;c.v=v}
    while(C.length&&(C[0].s>l.b+20||C[0].s+C[0].L/2>l.len)){const c=C.shift();if(c.s<=l.b+20&&this.room(l,c))this.go(l,c)}while(C.length&&C.at(-1).s<l.a-20)C.pop();
    // Stop adding traffic to a blocked, visible dead end. Existing
    // vehicles remain until the camera moves and the exit is off screen.
    if(!l.into&&C.length&&l.len-C[0].s<6&&C[0].v<.3&&!this.unseen(l,l.len,cam))return
    if(!C.length||C.at(-1).s-l.a>C.at(-1).g+8){if(this.clear(l,l.a+3)&&this.unseen(l,l.a,cam)){const o=C.at(-1),s=l.a+3
      let v=o?Math.min(l.v0*.85,o.v+3):l.v0*.8
      // A short lane can start close to a red light. Allow 2.5 m/s²
      // braking from entry, reserving half a truck length at the line.
      for(const q of l.stops)if(q[1]>=0&&s<q[0]&&!green(q[1],q[2],t))v=Math.min(v,Math.sqrt(5*Math.max(0,q[0]-s-4.2)))
      C.push(this.car(s,v,l))}}
    // At the far edge a fast vehicle cannot safely appear in the
    // middle of a merge. Let approaching traffic fill it instead.
    if(C.length&&l.b-C[0].s>C[0].g+60&&l.b<l.len-10&&
      !l.share.some(q=>q.m.on&&l.b>=q.s0-2*l.v0&&l.b<=q.s1+8)&&this.clear(l,l.b-4)&&this.unseen(l,l.b,cam))C.unshift(this.car(l.b-4,l.v0*.8,l))}
  update(dt,camera){const cam=camera.position;camera.getWorldDirection(this.f);this.shades.start();for(const o of this.near)o.count=0
    if(this.hidden){for(const o of[this.body,this.truck,this.lamp,this.pole,this.bulb])o.count=0;this.shades.done();return}
    this.body.count=this.truck.count=0
    this.t+=dt;if((this.next-=dt)<=0||this.last&&this.last.distanceToSquared(cam)>3600){this.next=.8;(this.last??=new THREE.Vector3()).copy(cam);this.windows(cam)}
    this.lights(cam);const night=U.night.value>.25,A={},B={},dts=Math.min(dt,.1);let n=0,m=0,k=0;
    for(const l of this.lanes){if(!l.on)continue;this.step(l,dts,this.t,cam);for(const c of l.cars){const path=c.branch?l.branch:l,s=c.branch?c.s*path.len/l.len:c.s,p=path.at(s,A);const dx=p.x-cam.x,dz=p.z-cam.z,d=dx*this.f.x+dz*this.f.z;if(d<-12||dx*dx+dz*dz>FAR*FAR*1.3)continue;if(c.truck?m>=TRUCKS:n>=MAX)continue;
        // Height variation is persistent through lane changes. Use the same
        // sample to give the taller silhouettes to the taller vehicles.
        const mesh=dx*dx+dz*dz<closeRange*closeRange?this.near[c.truck?3:modelIndex((c.h-.96)*5)]:c.truck?this.truck:this.body
        const i=mesh.count++;
        const h=c.L*.3,x=p.x+(c.ox??0),y=p.y,z=p.z+(c.oz??0);if(c.ox||c.oz){const e=Math.exp(-dts*1.3);c.ox*=e;c.oz*=e}path.at(Math.min(path.len,s+h),B);const bx=B.x,by=B.y,bz=B.z;path.at(Math.max(0,s-h),B);
        this.X.set(bx-B.x,by-B.y,bz-B.z).normalize();this.Z.set(-this.X.z,0,this.X.x).normalize();this.Z.set(-this.X.z,0,this.X.x).normalize();this.Y.crossVectors(this.Z,this.X);this.M.makeBasis(this.X,this.Y,this.Z);
        if(!c.truck){const e=this.M.elements;e[4]*=c.h;e[5]*=c.h;e[6]*=c.h}this.M.setPosition(x,(by+B.y)/2+.06,z);mesh.setMatrixAt(i,this.M);mesh.setColorAt(i,c.c);if(dx*dx+dz*dz<180*180)c.truck?this.shades.add(this.M,4.1,1.15,2.8):this.shades.add(this.M,2.1,.84,1.25*c.h);c.truck?m++:n++;
        if(night&&k<MAX){if(c.truck){this.M.scale(this.f2??=new THREE.Vector3(1.8,1.2,1.3))}this.lamp.setMatrixAt(k++,this.M)}}}
    this.shades.done();this.lamp.count=k;for(const o of this.vehicles){o.visible=o.count>0;if(o.count){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}}}
}
