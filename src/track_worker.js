// Track geometry off the main thread. Two halves: the assembly of bed, rails and structures, which world.js
// also calls directly when no worker can run (one piece of code, so both give the same mesh), and the worker itself.
import * as THREE from 'three';import{MB,clamp}from'./util.js';
const TS=500;
export function heightAt(t,x,z){const n=t.n,s=(n-1)/TS,a=clamp(x*s,0,n-1.001),b=clamp(-z*s,0,n-1.001),i=a|0,j=b|0,u=a-i,v=b-j,h=t.h;return((h[j*n+i]*(1-u)+h[j*n+i+1]*u)*(1-v)+(h[(j+1)*n+i]*(1-u)+h[(j+1)*n+i+1]*u)*v)/10}
// ---------- cuts (switches.js) and neighbours
export const cutKey=(t,a,b)=>{const ox=t.i*TS,oz=t.j*TS;return(Math.round((a.x+ox)*100)+Math.round((b.x+ox)*100))+','+(Math.round((oz-a.z)*100)+Math.round((oz-b.z)*100))};
/** a run's points with extra ones where a cut starts or ends; each carries what to leave out of the stretch before it */
function cutRun(cuts,t,q){if(!cuts)return q;const out=[{...q[0]}];for(let i=1;i<q.length;i++){const a={...q[i-1]},b={...q[i]},c=cuts.get(cutKey(t,a,b));if(!c){out.push(b);continue}
    const first=out.length;
    // 'y' levels a branch with the track it joins
    for(const o of c)if(o.k==='y'){const fl=(b.x-a.x)*o.dx+(b.z-a.z)*o.dz<0,ya=fl?o.y1:o.y0,yb=fl?o.y0:o.y1;a.y+=ya;b.y+=yb;out.at(-1).y=a.y}
    // Switches.cut stores fractions from the end with smaller x (then z).
    // Split along this run, but test each midpoint in that same canonical frame.
    const reverse=b.x<a.x||(b.x===a.x&&b.z<a.z);
    const T=[0,1];for(const o of c)for(const v of[o.a,o.b])if(v>.002&&v<.998)T.push(reverse?1-v:v);T.sort((x,y)=>x-y);
    for(let k=1;k<T.length;k++){const u=T[k],mid=(u+T[k-1])/2,m=reverse?1-mid:mid;if(u-T[k-1]<.002&&u<1)continue;const v=u===1?{...b}:{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u,tx:a.tx+(b.tx-a.tx)*u,tz:a.tz+(b.tz-a.tz)*u,s:a.s+(b.s-a.s)*u,f:a.f};
      for(const o of c)if(o.k!=='y'&&m>o.a&&m<o.b){if(o.k==='plain')v.plain=true;else if(o.k==='gone')v.gone=true;else{const side=o.k*((b.x-a.x)*o.dx+(b.z-a.z)*o.dz<0?-1:1);side<0?v.noL=true:v.noR=true}}
      const p=out.length>first&&out.at(-1);if(p){if(p.plain===v.plain&&p.gone===v.gone){if(p.noL===v.noL&&p.noR===v.noR)out.pop();else p.noBed=true}}out.push(v)}}return out}
/** track segments of a tile in an 8 m grid, to find the track alongside */
function trackGrid(cuts,t){const G=new Map();for(const r of t.runs)for(let i=0;i<r.q.length-1;i++){const a=r.q[i],b=r.q[i+1];if(b.s-a.s>60||cuts?.get(cutKey(t,a,b))?.some(o=>o.k==='gone'))continue;   // (the bake leaves a few km-long chords)
    for(let x=Math.floor(Math.min(a.x,b.x)/8),x1=Math.floor(Math.max(a.x,b.x)/8);x<=x1;x++)for(let z=Math.floor(Math.min(a.z,b.z)/8),z1=Math.floor(Math.max(a.z,b.z)/8);z<=z1;z++){const k=x*4096+z;let c=G.get(k);if(!c)G.set(k,c=[]);c.push(a,b)}}return G}
/** nearest parallel track on each side of v within 2.9-7.4 m: [distance, its height over v], the left one first */
function beside(G,v,out){out[0]=out[2]=1e9;const X=Math.floor(v.x/8),Z=Math.floor(v.z/8),nx=-v.tz,nz=v.tx;
  for(let x=X-1;x<=X+1;x++)for(let z=Z-1;z<=Z+1;z++){const c=G.get(x*4096+z);if(!c)continue;for(let i=0;i<c.length;i+=2){const a=c[i],b=c[i+1],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;if(Math.abs(dx*v.tx+dz*v.tz)<.97*l)continue;
      const den=dx*v.tx+dz*v.tz,u=((v.x-a.x)*v.tx+(v.z-a.z)*v.tz)/den;if(u<-.02||u>1.02)continue;const d=(a.x+dx*u-v.x)*nx+(a.z+dz*u-v.z)*nz,y=a.y+(b.y-a.y)*u-v.y,k=d<0?0:2,D=Math.abs(d);
      if(D>2.9&&D<7.4&&D<out[k]&&Math.abs(y)<.7){out[k]=D;out[k+1]=y}}}return out}
/** ballast bed, rails and whatever `rail` adds along them, for one tile {i,j,runs}. route = first field of each run's record.
 *  Returns {bed,rail,extra} geometries, or null for a tile with no track */
export function trackGeo(t,cuts,route,rail){const B={p:[],n:[],d:[],i:[]},R=new MB(),RP=[],S=new MB(),G=trackGrid(cuts,t),near=[0,0,0,0],X=[0,0,0,0,0,0],Y=[0,0,0,0,0,0];
  const side=[.23,.15,.11];
  for(let ri=0;ri<t.runs.length;ri++){const q=cutRun(cuts,t,t.runs[ri].q),main=route?.[ri];let po=-1,pr=-1,ps=null;
    for(let i=0;i<q.length;i++){const v=q[i],nx=-v.tz,nz=v.tx,o=B.p.length/3,yard=v.f&4; // section: shoulder, tie end, tie end, shoulder
      // yards are dirty, the running lines cleaner; a slow drift along and between tracks
      const wx=v.x+t.i*TS,wz=v.z-t.j*TS,dirt=clamp((yard?.82:main?.1:.28)+.13*Math.sin(wx*.031+wz*.19)+.08*Math.sin(wx*.011-wz*.007),0,1),kind=yard?2:1;
      X[0]=-3.95;X[1]=-3;X[2]=-1.75;X[3]=1.75;X[4]=3;X[5]=3.95;Y[0]=Y[5]=-1.25;Y[1]=Y[4]=-.66;Y[2]=Y[3]=-.2;
      beside(G,v,near);
      // two beds meet half way at one level, so the ballast runs across
      for(const k of[0,2])if(near[k]<1e9){const sg=k?1:-1,h=near[k]/2,y=near[k+1]/2-.2,e=k?5:0,m=k?4:1,in_=k?3:2;X[in_]=sg*Math.min(1.4,h);X[m]=sg*(h+.04);X[e]=sg*(h+.1);Y[m]=y;Y[e]=y-.6}
      for(let k=0;k<6;k++){const a=X[k],flat=k===1&&near[0]<1e9||k===4&&near[2]<1e9;B.p.push(v.x+nx*a,v.y+Y[k],v.z+nz*a);const tl=flat?0:k<2?-.4:k>3?.4:0;B.n.push(nx*tl,.92,nz*tl);B.d.push(a,v.s,kind,dirt)}
      if(!v.noBed){if(po>=0&&!v.gone){let a=po,b=o;if(v.plain){a=B.p.length/3;b=a+6;for(const e of[po,o])for(let k=0;k<6;k++){const j=(e+k)*3,d=(e+k)*4;B.p.push(B.p[j],B.p[j+1]-.004,B.p[j+2]);B.n.push(B.n[j],B.n[j+1],B.n[j+2]);B.d.push(B.d[d],B.d[d+1],0,B.d[d+3])}}
          for(let k=0;k<5;k++)B.i.push(a+k,a+k+1,b+k+1,a+k,b+k+1,b+k)}po=o}
      // running rails: little-used ones have rusted over
      const top=yard?[.27,.19,.14]:[.52,.51,.5],w=[];for(const c of[-.7525,.7525])for(const[a,y,C,n0,ny]of[[-.036,-.172,side,-1,0],[-.036,0,side,-1,0],[-.036,0,top,0,1],[.036,0,top,0,1],[.036,0,side,1,0],[.036,-.172,side,1,0]]){w.push(R.v(v.x+nx*(c+a),v.y+y,v.z+nz*(c+a),nx*n0,ny,nz*n0,C));RP.push(ny?a/.036:0,y,v.s+1+ri*7.3)}
      if(pr>=0&&!v.gone)for(const e of[0,2,4,6,8,10])if(e<6?!v.noL:!v.noR)R.i.push(pr+e,pr+e+1,w[e+1],pr+e,w[e+1],w[e]);pr=w[0];
      if(ps)rail(t,ps,v,S);
      ps=v}}
  if(!B.d.length)return null;const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3));bg.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3));bg.setAttribute('bd',new THREE.Float32BufferAttribute(B.d,4));bg.setIndex(B.i);
  const rg=R.geo();rg.setAttribute('rp',new THREE.Float32BufferAttribute(RP,3));return{bed:bg,rail:rg,extra:S.empty?null:S.geo()}}
// ---------- across the thread boundary: runs as flat doubles (exact), geometry as its own typed arrays
export const packRuns=runs=>runs.map(r=>{const a=new Float64Array(r.q.length*7);let k=0;for(const v of r.q){a[k++]=v.x;a[k++]=v.y;a[k++]=v.z;a[k++]=v.tx;a[k++]=v.tz;a[k++]=v.s;a[k++]=v.f}return a});
const openRuns=(p,ends)=>p.map((a,i)=>{const q=[];for(let k=0;k<a.length;k+=7)q.push({x:a[k],y:a[k+1],z:a[k+2],tx:a[k+3],tz:a[k+4],s:a[k+5],f:a[k+6]});return{q,a:ends[i][0],b:ends[i][1]}});
/** buffers to hand over; the bounding sphere is worked out here so the main thread need not */
function send(g,T){g.computeBoundingSphere();const a=[];for(const k in g.attributes){const o=g.attributes[k];a.push([k,o.array,o.itemSize,o.normalized]);T.add(o.array.buffer)}
  T.add(g.index.array.buffer);const s=g.boundingSphere;return{a,i:g.index.array,s:[s.center.x,s.center.y,s.center.z,s.radius]}}
export function openGeo(d){const g=new THREE.BufferGeometry();for(const[k,a,n,norm]of d.a)g.setAttribute(k,new THREE.BufferAttribute(a,n,norm));g.setIndex(new THREE.BufferAttribute(d.i,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(d.s[0],d.s[1],d.s[2]),d.s[3]);return g}
export const bytes=d=>d.a.reduce((n,a)=>n+a[1].byteLength,d.i.byteLength);
// ---------- the worker
function serve(){
  // materials.js and bridge_kit.js paint textures as they load. Nothing here shows them, so a canvas that does nothing will do
  const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:()=>true});
  self.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
  // bridges.js builds in slices between frames; there are no frames here, so its timers are run straight through
  const later=self.setTimeout.bind(self),todo=[];self.setTimeout=f=>{todo.push(f);return 0};
  let lib;
  // imported only now, after the canvas stand-in exists
  const loading=Promise.all([import('./bridges.js'),import('./bridge_kit.js'),import('./materials.js')]).then(([b,k,m])=>{lib={...b,mats:new Map([[k.bridgeMat,'bridge'],[k.fenceMat,'fence'],[m.vcMat,'vc']])};postMessage({ready:true})});
  loading.catch(e=>postMessage({failed:String(e)}));
  /** the meshes bridges.js hung on the group, as plain data */
  const tree=(o,T)=>{const n={p:o.position.toArray()};
    if(o.isLOD)n.levels=o.levels.map(l=>[tree(l.object,T),l.distance]);
    else if(o.isMesh){const m=lib.mats.get(o.material);if(!m||o.isInstancedMesh)throw Error('track worker: a mesh it cannot send');n.mat=m;n.geo=send(o.geometry,T);n.cast=o.castShadow;n.recv=o.receiveShadow}
    else n.kids=o.children.map(c=>tree(c,T));
    return n};
  self.onmessage=async({data:m})=>{const T=new Set();try{
      const t={...m.t,runs:openRuns(m.t.runs,m.t.ends)};t.ctx=Object.freeze({...t});
      const W={have:new Set(),height:heightAt,isSpur:(t,v)=>v.y-heightAt(t,v.x,v.z)>5.5};
      if(m.kind==='trk'){const g=trackGeo(t,m.cuts&&new Map(m.cuts),m.route,(t,a,b,S)=>lib.railBridge(W,t,a,b,S)),out=g&&{};
        if(g)for(const k in g)out[k]=g[k]&&send(g[k],T);postMessage({id:m.id,out},[...T])}
      else{const g=new THREE.Group();t.g=g;W.have=new Set(Object.keys(m.near));W.region=(a,b)=>Promise.resolve({[a+','+b]:m.near[a+','+b]});
        todo.length=0;lib.roadBridges(W,t,m.d);await new Promise(r=>later(r,0));while(todo.length)todo.shift()();
        const out=g.children.map(c=>tree(c,T));postMessage({id:m.id,out},[...T])}
    }catch(e){todo.length=0;postMessage({id:m.id,error:String(e?.stack||e)})}};
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)serve();
