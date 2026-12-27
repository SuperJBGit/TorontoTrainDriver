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
// At a turnout the heads can be less than 2.9 m apart. In these
// throats the high shoulder then overruns the lower running rail.
// Meet the two ballast beds before the high one reaches the rail.
function throat(x,z){
  return Math.abs(z+90)<14&&Math.abs(x-211)<29||
    Math.abs(z+165)<18&&Math.abs(x-686)<34||
    Math.abs(z-189)<13&&Math.abs(x+685)<29||
    Math.abs(z-462)<12&&Math.abs(x+2735)<36||
    Math.abs(z+2525)<12&&Math.abs(x+6560)<28||
    Math.abs(z+6770)<10&&Math.abs(x+18423)<22
}
function beside(G,v,out,close){out[0]=out[2]=1e9;const X=Math.floor(v.x/8),Z=Math.floor(v.z/8),nx=-v.tz,nz=v.tx;
  for(let x=X-1;x<=X+1;x++)for(let z=Z-1;z<=Z+1;z++){const c=G.get(x*4096+z);if(!c)continue;for(let i=0;i<c.length;i+=2){const a=c[i],b=c[i+1],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;if(Math.abs(dx*v.tx+dz*v.tz)<.97*l)continue;
      const den=dx*v.tx+dz*v.tz,u=((v.x-a.x)*v.tx+(v.z-a.z)*v.tz)/den;if(u<-.02||u>1.02)continue;const d=(a.x+dx*u-v.x)*nx+(a.z+dz*u-v.z)*nz,y=a.y+(b.y-a.y)*u-v.y,k=d<0?0:2,D=Math.abs(d);
      if(D>(close ? .35 : 2.9)&&D<7.4&&D<out[k]&&Math.abs(y)<.7){out[k]=D;out[k+1]=y}}}return out}
// OpenStreetMap railway=buffer_stop nodes coincident with packed yard ends.
// [node, local east cm, north cm]. No stops inferred from scenery cuts.
// The end beam, rail braces and paint are approximations.
const yardEnds={
  '-180,-42':[[1708654252,23512,812]],
  '-160,-34':[[4054960616,1531,29165]],
  '-142,-24':[[479633421,5753,6327]],
  '-81,-84':[[1665140376,572,44382]],
  '-80,-28':[[7155085688,20493,21780]],
  '-78,-88':[[2588678322,9189,15516]],
  '-75,-86':[[1608210519,12327,45766],[1608210485,12182,45356]],
  '-75,-24':[[7454369695,7790,40880],[7454369694,7306,41245]],
  '-75,-23':[[1341916114,36880,23390],[1341916107,37650,21471],[1341916104,37813,22608],[1341916105,37347,22999]],
  '-71,-69':[[2569766918,6587,1658]],
  '-68,-67':[[1710802081,11266,36595]],
  '-62,-60':[[1553392951,7395,17617]],
  '-61,-59':[[1553393025,4608,25715]],
  '-59,10':[[13639846658,38178,22660]],
  '-58,-54':[[1710855344,45312,16810]],
  '-58,10':[[2047386640,33143,35248],[2047386642,32961,35862]],
  '-56,-13':[[385977863,10029,47671],[2190509978,5195,49131],[385977884,5766,48432],[13185199937,5563,48041],[2190509990,10020,48187],[385977858,11472,48527],[2190509901,11677,48880]],
  '-55,-50':[[1710875834,44531,7191],[1710875860,34011,13664]],
  '-54,11':[[3161453011,10529,15027]],
  '-48,-41':[[7149424759,7983,1217]],
  '-46,-95':[[6883996835,47080,11576],[6883996819,46431,9273],[6883996829,46907,10859],[6883996824,46539,10012]],
  '-43,-32':[[1553394257,18827,4244]],
  '-40,13':[[2337767382,8387,25355]],
  '-34,13':[[4749954061,35814,30195]],
  '-26,-12':[[5077082392,19690,48884]],
  '-26,-11':[[1553394531,36503,6087]],
  '-22,-9':[[928624757,47720,37950],[928624865,47499,38332],[1754433028,48257,37181],[1754433032,48045,37558],[1754433025,48544,36801]],
  '-22,-8':[[1754433241,45995,14445],[12423217836,40563,13624]],
  '-22,64':[[2548173725,46528,41061]],
  '-21,-8':[[928626098,33517,12096],[928626175,33259,12501],[928626158,25603,37432]],
  '-20,-8':[[1754433488,9470,49261]],
  '-20,-7':[[1754433510,19237,4877]],
  '-18,9':[[7057415536,26328,41953]],
  '-3,-1':[[415764182,8280,12052]],
  '-2,38':[[37363163,19096,8518]],
  '4,1':[[1948135537,39589,39265],[1948136683,44533,38818],[3023515954,40584,37242],[11999590211,40301,37634],[1948136679,45489,37530],[1948136682,44878,38301],[268233763,40866,36751],[1948136681,45202,37938]],
  '14,9':[[2451194531,29989,39059]],
  '17,23':[[1725850337,43435,46394],[12207212712,42953,46271]],
  '23,78':[[3057377880,48338,32761],[3057372192,47902,32835],[3057377879,49255,32525]],
  '24,78':[[10121984854,1197,26851],[10121984839,1150,31077],[10121984848,1760,30753],[3057377127,679,31130]],
  '33,25':[[12207138097,25844,16638],[138667841,14979,19613],[12207138085,18922,20118],[12207138091,19175,19616]],
  '35,26':[[138665234,14375,10673],[1506906602,14111,11590],[1506906601,14242,11108],[9860972204,27776,12217]],
  '68,49':[[2499018287,19963,20281]],
  '70,49':[[2499018259,37248,6612]],
  '74,48':[[6475045420,20129,22209],[6475045047,25247,35491]],
  '76,48':[[6475045245,2404,34596]],
  '79,49':[[12206204949,13343,31391],[12206204948,12905,31760]],
};
function bufferStop(S,v,dir){
  const x=v.x,y=v.y,z=v.z,tx=v.tx*dir,tz=v.tz*dir,angle=Math.atan2(tx,tz)
  // dir faces down the existing rails. Put the crossbar just inboard.
  S.box(x+tx*.32,y+.91,z+tz*.32,2.35,.32,.26,[.54,.083,.041],angle)
  for(const side of [-1,1]){
    const a=x-tz*.7525*side,b=z+tx*.7525*side
    S.box(a+tx*.32,y+.36,b+tz*.32,.16,.8,.2,[.12,.105,.09],angle,true)
    // Both visible sides of a sloped steel web.
    const p=(u,h,s)=>[a+tx*u+tz*s,y+h,b+tz*u-tx*s],c=[.16,.14,.12]
    for(const s of [-.055,.055]){
      const q=[p(.34,.64,s),p(1.56,-.02,s),p(1.83,-.02,s),p(.34,.8,s)]
      S.quad(...(s<0?q:q.reverse()),c)
    }
    S.quad(p(.34,.8,-.055),p(1.83,-.02,-.055),p(1.83,-.02,.055),p(.34,.8,.055),c)
  }
}
/** ballast bed, rails and whatever `rail` adds along them, for one tile {i,j,runs}. route = first field of each run's record.
 *  Returns {bed,rail,extra} geometries, or null for a tile with no track */
export function trackGeo(t,cuts,route,rail){const B={p:[],n:[],d:[],i:[]},R=new MB(),RP=[],S=new MB(),G=trackGrid(cuts,t),near=[0,0,0,0],X=[0,0,0,0,0,0],Y=[0,0,0,0,0,0];
  const edges=[],side=[.23,.15,.11],stops=yardEnds[t.i+','+t.j];
  for(let ri=0;ri<t.runs.length;ri++){const q=cutRun(cuts,t,t.runs[ri].q),main=route?.[ri];let po=-1,pr=-1,ps=null;
    // First and last two original chords include both copies at a seam.
    // Collect entire index ranges, including switch-inserted subsegments.
    const raw=t.runs[ri].q;let m=1,ib=B.i.length,ir=R.i.length;
    if(stops&&!main&&q.length>1){
      const end=(v,dir)=>{if(v.f&4&&stops.some(([,x,y])=>x===Math.round(v.x*100)&&y===Math.round(-v.z*100)))bufferStop(S,v,dir)}
      if(!t.runs[ri].a)end(q[0],1)
      if(!t.runs[ri].b)end(q.at(-1),-1)
    }
    for(let i=0;i<q.length;i++){const v=q[i],nx=-v.tz,nz=v.tx,o=B.p.length/3,yard=v.f&4; // section: shoulder, tie end, tie end, shoulder
      // yards are dirty, the running lines cleaner; a slow drift along and between tracks
      const wx=v.x+t.i*TS,wz=v.z-t.j*TS,dirt=clamp((yard?.82:main?.1:.28)+.13*Math.sin(wx*.031+wz*.19)+.08*Math.sin(wx*.011-wz*.007),0,1),kind=yard?2:1;
      X[0]=-3.95;X[1]=-3;X[2]=-1.75;X[3]=1.75;X[4]=3;X[5]=3.95;Y[0]=Y[5]=-1.25;Y[1]=Y[4]=-.66;Y[2]=Y[3]=-.2;
      beside(G,v,near,throat(wx,wz));
      // two beds meet half way at one level, so the ballast runs across
      for(const k of[0,2])if(near[k]<1e9){const sg=k?1:-1,h=Math.max(.85,near[k]/2),y=near[k+1]/2-.2,e=k?5:0,m=k?4:1,in_=k?3:2;X[in_]=sg*Math.min(1.4,h);X[m]=sg*(h+.04);X[e]=sg*(h+.1);Y[m]=y;Y[e]=y-.6;
        // Through the frog the facing shoulder is already inside
        // the other track. Seat it below the lower rail.
        const low=near[k+1]
        if(low<0&&near[k]<2.15){
          const relief=Math.min(1,(2.15-near[k])/.5)
          Y[in_]+=low*relief;Y[m]+=low*.5*relief
        }}
      // The two approach profiles differ from the turnout rails here.
      // Ease the bed down 3 cm through these short transitions.
      const fade=Math.abs(wz+90)<9?Math.abs(wx-199):Math.abs(wz-463)<8?Math.abs(wx+2739):Infinity;
      if(fade<16)for(let k=0;k<6;k++)Y[k]-=.03*clamp((16-fade)/6,0,1);
      for(let k=0;k<6;k++){const a=X[k],flat=k===1&&near[0]<1e9||k===4&&near[2]<1e9;B.p.push(v.x+nx*a,v.y+Y[k],v.z+nz*a);const tl=flat?0:k<2?-.4:k>3?.4:0;B.n.push(nx*tl,.92,nz*tl);B.d.push(a,v.s,kind,dirt)}
      if(!v.noBed){if(po>=0&&!v.gone){let a=po,b=o;if(v.plain){a=B.p.length/3;b=a+6;for(const e of[po,o])for(let k=0;k<6;k++){const j=(e+k)*3,d=(e+k)*4;B.p.push(B.p[j],B.p[j+1]-.004,B.p[j+2]);B.n.push(B.n[j],B.n[j+1],B.n[j+2]);B.d.push(B.d[d],B.d[d+1],0,B.d[d+3])}}
          for(let k=0;k<5;k++)B.i.push(a+k,a+k+1,b+k+1,a+k,b+k+1,b+k)}po=o}
      // running rails: little-used ones have rusted over
      const top=yard?[.27,.19,.14]:[.52,.51,.5],w=[];for(const c of[-.7525,.7525])for(const[a,y,C,n0,ny]of[[-.036,-.172,side,-1,0],[-.036,0,side,-1,0],[-.036,0,top,0,1],[.036,0,top,0,1],[.036,0,side,1,0],[.036,-.172,side,1,0]]){w.push(R.v(v.x+nx*(c+a),v.y+y,v.z+nz*(c+a),nx*n0,ny,nz*n0,C));RP.push(ny?a/.036:0,y,v.s+1+ri*7.3)}
      if(pr>=0&&!v.gone)for(const e of[0,2,4,6,8,10])if(e<6?!v.noL:!v.noR)R.i.push(pr+e,pr+e+1,w[e+1],pr+e,w[e+1],w[e]);pr=w[0];
      if(ps)rail(t,ps,v,S);
      if(i&&v.s===raw[m].s){
        if(m<=2||m>=raw.length-2)edges.push([ri,m,ib,B.i.length,ir,R.i.length]);
        ib=B.i.length;ir=R.i.length;m++
      }
      ps=v}}
  if(!B.d.length)return null;const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3));bg.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3));bg.setAttribute('bd',new THREE.Float32BufferAttribute(B.d,4));bg.setIndex(B.i);bg.userData.trackEdges=edges;
  const rg=R.geo();rg.setAttribute('rp',new THREE.Float32BufferAttribute(RP,3));return{bed:bg,rail:rg,extra:S.empty?null:S.geo()}}
// ---------- across the thread boundary: runs as flat doubles (exact), geometry as its own typed arrays
export const packRuns=runs=>runs.map(r=>{const a=new Float64Array(r.q.length*7);let k=0;for(const v of r.q){a[k++]=v.x;a[k++]=v.y;a[k++]=v.z;a[k++]=v.tx;a[k++]=v.tz;a[k++]=v.s;a[k++]=v.f}return a});
const openRuns=(p,ends)=>p.map((a,i)=>{const q=[];for(let k=0;k<a.length;k+=7)q.push({x:a[k],y:a[k+1],z:a[k+2],tx:a[k+3],tz:a[k+4],s:a[k+5],f:a[k+6]});return{q,a:ends[i][0],b:ends[i][1]}});
/** buffers to hand over; the bounding sphere is worked out here so the main thread need not */
function send(g,T){g.computeBoundingSphere();const a=[];for(const k in g.attributes){const o=g.attributes[k];a.push([k,o.array,o.itemSize,o.normalized]);T.add(o.array.buffer)}
  T.add(g.index.array.buffer);const s=g.boundingSphere;return{a,i:g.index.array,edges:g.userData.trackEdges,s:[s.center.x,s.center.y,s.center.z,s.radius]}}
export function openGeo(d){const g=new THREE.BufferGeometry();if(d.edges)g.userData.trackEdges=d.edges;for(const[k,a,n,norm]of d.a)g.setAttribute(k,new THREE.BufferAttribute(a,n,norm));g.setIndex(new THREE.BufferAttribute(d.i,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(d.s[0],d.s[1],d.s[2]),d.s[3]);return g}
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
