import {precast} from './precast5.js'
import {bed5} from './bed5.js'
import {farTree,nearTree} from '../fade.js'
import {tubes,wireHeight,lining,lampX,lampY} from './tube5.js'
// Line 6 Finch West, and Line 5 Eglinton, out of doors: the avenue with the track down its middle, the stops, wire, signals,
// what crosses above and below, and what stands round about. From lines/<line>.json and <line>.out.json (tools/bake_street.py).
// Line 5 (out.outdoors says where it has ground) also has long tunnels and underground platforms, drawn here unlit.
// model() is plain numbers with no drawing library, so that tools/test_street.mjs can measure all of it;
// streetScene() at the end draws it, with the libraries handed in.
import {INSET,furnish,shelters,stopMarker} from './tramstops.js'
import {park5,replaced} from './park5.js'
import {profile} from './profile.js'
import {lampLight} from './light.js'
import {attribute,detail,surface} from './ground.js'
import {LOOKS} from './lines/looks5.js'
import {LOOKS6} from './lines/looks6.js'
import {lots as paving} from './lots.js'
import {greens} from './greens.js'
import {lotLamp} from './lotlamps.js'

export const CHUNK=128
// Estimates, metres. EDGE: track centre to platform edge (a Citadis is 2.65 wide). SLAB_E: track centre to the slab's kerb
export const EDGE=1.4,HIGH=.35,SLAB_E=2.15,KERB=.15,WIRE=5.5,LANE=3.3,PLAT=56,WIDE=3
// outward from the carriageway: verge, cycle track, verge, pavement, verge, then the ground
const VERGE=[2,3.8,4.6,6.6,9],OUT=[9,16,26,40]
const ASPHALT=0x45474a,SIDE=0x4b4d50,CONC=0x8d8b85,WALK=0x9a9890,CYCLE=0x55514f,KERBC=0xb4b2aa,SLAB=0x8a8880,RUBBER=0x3c3e40,LAWN=[0x5d7d36,0x57762f,0x64843c],PANEL=[0x3f7f69,0x4a8570,0x567f6e],FLOORC=0x6f6c66
const RAIL=0xb4bcc2,GROOVE=0x3a3a3a,YELLOW=0xd9b23c,WHITE=0xdcdcd4,TACT=0xc9a227,IRON=0x42474c,POLE=0x767c80,GLASS=0x8fa9b5
// underground, shown as they are: no light falls in a tunnel, so these are the colours seen (estimated)
const TFLOOR=0x55524d,TBED=0x45423e,TWALL=0x6f6e68,TCEIL=0x474743,TILE=0xc9c7bd,JOINT=0xa9a79e,BASE=0x76746c,SCEIL=0xaaa89f,LAMP=0xfff8e0
const WALL=0x9b998e,DARKW=0x5a5955,COPE=0xbbb9ae,UNDER=0x585a5e,DECK=0x8e8c85,WATER=0x4a6b7a,EARTH=0x62703f,WOOD=0x7a5c3c,BLACK=0x17181a,WIREC=0x3a3d42,LOT=0x595a5c
const GREENS=[0x657a42,0x6e8048,0x5f733e,0x72824c,0x677a45]
const lerp=(a,b,u)=>a+(b-a)*u,clamp=(x,a,b)=>x<a?a:x>b?b:x
const hash=(x,y)=>{const v=Math.sin(x*12.9898+y*78.233)*43758.5453;return v-Math.floor(v)}
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
const shade=(c,k)=>[16,8,0].reduce((n,b)=>n|Math.min(255,Math.round((c>>b&255)*k))<<b,0)

/** triangles with a colour and a flat normal a corner, and a tag a triangle for the tests */
function mesh(){
 const p=[],n=[],c=[],i=[],tag=[]
 const lin=new Map(),rgb=h=>{let v=lin.get(h);if(!v)lin.set(h,v=[16,8,0].map(k=>Math.pow((h>>k&255)/255,2.2)));return v}
 /** face: 1 seen from above, -1 from below; 0 as given (walls, drawn both sides) */
 function quad(a,b,d,e,colour,kind='ground',light=1,face=1){
  let ux=d[0]-a[0],uy=d[1]-a[1],uz=d[2]-a[2],vx=e[0]-b[0],vy=e[1]-b[1],vz=e[2]-b[2]
  let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
  const l=Math.hypot(x,y,z)
  if(l<1e-7)return
  x/=l;y/=l;z/=l
  if(face&&Math.abs(y)>.5&&y*face<0){const t=b;b=e;e=t;x=-x;y=-y;z=-z}
  const o=p.length/3,[r,g,bl]=rgb(colour)
  for(const q of [a,b,d,e]){p.push(q[0],q[1],q[2]);n.push(x,y,z);c.push(r*light,g*light,bl*light)}
  i.push(o,o+1,o+2,o,o+2,o+3);tag.push(kind,kind)
 }
 /** one level or sloping triangle, seen from above */
 function tri(a,b,d,colour,kind){
  let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2]
  let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
  const l=Math.hypot(x,y,z),o=p.length/3,[r,g,bl]=rgb(colour)
  if(l<1e-5)return
  if(y<0){const t=b;b=d;d=t;x=-x;y=-y;z=-z}
  for(const q of [a,b,d]){p.push(q[0],q[1],q[2]);n.push(x/l,y/l,z/l);c.push(r,g,bl)}
  i.push(o,o+1,o+2);tag.push(kind)
 }
 return {p,n,c,i,tag,quad,tri,lay:[],dim:[],get empty(){return !i.length}}
}

// TTC Line 5 station banners show dark letters on the pale road side.
// The passenger side still has a white name on a black fascia.
const paleStops=new Set(['Sunnybrook Park','Aga Khan Park & Museum',"O'Connor",'Hakimi Lebovic','Golden Mile','Birchmount'])
export function streetLabels(data){
 const names=data.stops.map(s=>s.name)
 const backs=data.id==='5'?names.filter(n=>paleStops.has(n)):[]
 const rows=names.concat(backs)
 function row(s){
  if(!s.wall&&s.hung&&!s.face){
   const j=backs.indexOf(s.name)
   if(j!==-1)return names.length+j
  }
  return s.stop
 }
 return {names,rows,row}
}
export function model(data,out){
 const route=profile(data,0),other=profile(data,1),END=route.dist.at(-1)
 const [O0,O1]=out.origin
 // ---- the ground on a grid
 const C=out.cell,grid=new Map()
 for(const [i,j,v] of out.ground_estimated)v.forEach((h,k)=>grid.set((i+k)+','+j,h/10))
 function G(x,z){
  const e=x/C,n=-z/C,i=Math.floor(e),j=Math.floor(n),u=e-i,v=n-j
  let a=grid.get(i+','+j),b=grid.get((i+1)+','+j),c=grid.get(i+','+(j+1)),d=grid.get((i+1)+','+(j+1))
  const any=a??b??c??d??0
  a??=any;b??=any;c??=any;d??=any
  return lerp(lerp(a,b,u),lerp(c,d,u),v)
 }
 const gz=s=>{const u=clamp(s/out.gz_step,0,out.gz_estimated.length-1.001),k=Math.floor(u);return lerp(out.gz_estimated[k],out.gz_estimated[k+1],u-k)/10}
 // ---- the two tracks seen from track 0
 const at=(s,x,y)=>{const p=route.pos(x,0,s);return [p[0],y,p[2]]}
 const rail0=s=>route.axis(s)[0].y
 const fine=[];for(let s=0;s<=END;s+=2)fine.push(route.pos(0,0,s))
 const bins=new Map(),bin=(x,z)=>Math.floor(x/32)*65536+Math.floor(z/32)
 fine.forEach((p,k)=>{const b=bin(p[0],p[2]);if(!bins.has(b))bins.set(b,[]);bins.get(b).push(k)})
 /** a world point as metres along track 0 and to its right */
 function locate(x,z,reach=8){
  let best=-1,d=1e18
  const i=Math.floor(x/32),j=Math.floor(z/32)
  for(let r=0;r<=reach;r++){
   for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b+=r&&Math.abs(a)!==r?2*r:1)for(const k of bins.get((i+a)*65536+j+b)??[]){const e=(fine[k][0]-x)**2+(fine[k][2]-z)**2;if(e<d){d=e;best=k}}
   if(best>=0&&d<(r*32)**2)break
  }
  if(best<0)return null
  const s=best*2,[p,r]=route.axis(s),u=x-p.x,v=z-p.z,along=u*r.z-v*r.x
  return {s:clamp(s+along,0,END),x:u*r.x+v*r.z,along:s+along,d:Math.sqrt(d)}
 }
 const second=[];for(let s=0;s<=other.dist.at(-1);s+=1)second.push(other.pos(0,0,s))
 const near1=new Map()
 second.forEach((p,k)=>{const b=bin(p[0],p[2]);if(!near1.has(b))near1.set(b,[]);near1.get(b).push(k)})
 /** track 1 beside metre s of track 0: how far right (less than zero: it runs on the left), and its rail */
 function beside(s){
  const [p,r]=route.axis(s),i=Math.floor(p.x/32),j=Math.floor(p.z/32)
  let q=null,d=1e18
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const k of near1.get((i+a)*65536+j+b)??[]){const v=second[k],e=(v[0]-p.x)**2+(v[2]-p.z)**2;if(e<d){d=e;q=v}}
  q??=other.pos(0,0,s)
  return {o:(q[0]-p.x)*r.x+(q[2]-p.z)*r.z,y:q[1]}
 }
 const along1=s=>{const p=other.pos(0,0,s);return locate(p[0],p[2]).s}
 // ---- what this line has: ground only where out.outdoors says (Line 6: everywhere), its bridges, its platform length
 const L5=!!out.outdoors,OUTDOORS=out.outdoors??[[0,END]]
 // stations underground have a hall of their own on Lines 5 and 6
 const HALLS=L5||data.id==='6',LOOK=L5?LOOKS:HALLS?LOOKS6:{}
 const outside=(s,m=0)=>OUTDOORS.some(([a,b])=>s>=a-m&&s<=b+m)
 const bridges=out.bridges_estimated??[out.bridge_estimated]
 const bridgeAt=(s,m=0)=>bridges.find(b=>s>=b.s0-m&&s<=b.s1+m)
 const plat=data.train==='FLEXITY'?93:PLAT      // Eglinton's platforms were built for three cars
 const far=L5?[...OUT.slice(0,-1),48]:OUT      // wide enough to meet the cells of the wider ground
 // ---- where the line is under cover. ave: in a street (a station after open track is in a cut, and a deck may be the tracks' own)
 const sections=data.sections.map(([a,b,k],i,all)=>({a,b,k,cov:k==='box'||k==='bore'||k==='station'&&['box','bore'].includes(all[i-1]?.[2]),
  ave:!(k==='station'&&all[i-1]?.[2]==='open')&&!(k==='bridge'&&bridgeAt((a+b)/2)?.avenue===false)}))
 .flatMap(q=>{   // a station open to the sky in its middle
  const st=q.k==='station'&&q.cov&&data.stops.find(st=>LOOK[st.name]?.sky&&st.s[0]>q.a&&st.s[0]<q.b);if(!st)return[q]
  const [m,n]=LOOK[st.name].sky,u=st.s[0]-m,v=st.s[0]+n
  return[{...q,b:u},{a:u,b:v,k:'open',cov:false,ave:true},{...q,a:v}]})
 const section=s=>sections.find(q=>s>=q.a&&s<q.b)??sections.at(-1)
 const covered=s=>section(s).cov
 // ---- crossings, along track 0
 const crossings=data.crossings.map((c,i)=>{
  const s1=along1(c.s[1]),a=Math.min(c.s[0],s1)-c.half,b=Math.max(c.s[0],s1)+c.half
  return {i,name:c.name,foot:c.foot,signal:c.signal,a,b,stop:[c.stop[0],along1(c.stop[1])],mouth:[null,null]}
 })
 const flush=s=>{let f=0;for(const c of crossings){if(s<c.a-6.5||s>c.b+6.5)continue;f=Math.max(f,clamp(1-Math.max(c.a-.5-s,s-c.b-.5)/6,0,1))}return f}
 // ---- platforms: one a direction, one island where both doors are to the middle
 const platforms=[]
 data.stops.forEach((st,i)=>{
  const list=[0,1].map(d=>{
   const c=d?along1(st.s[1]):st.s[0]
   let a=c-plat/2,b=c+plat/2
   for(const x of crossings){
    if(x.b<=c)a=Math.max(a,x.b+.6);else if(x.a>=c)b=Math.min(b,x.a-.6)
    else{const early=(x.a+x.b)/2>c;if(early)b=Math.min(b,x.a-.6);else a=Math.max(a,x.b+.6)}
   }
   return {stop:i,name:st.name,d,a:Math.max(0,a),b:Math.min(END,b),sg:(st.doors[d]==='right'?1:-1)*(d?-1:1),island:st.platform==='centre',under:!st.outside,tube:HALLS&&!st.outside}
  })
  if(list[0].island){const [p,q]=list;platforms.push({...p,a:Math.min(p.a,q.a),b:Math.max(p.b,q.b),dirs:[0,1]})}
  else for(const p of list)platforms.push({...p,dirs:[p.d]})
 })
 for(const p of platforms){
  // the ramp is at the end nearer a crossing
  const gap=(v,w)=>Math.min(1e9,...crossings.map(x=>Math.abs((w?x.a:x.b)-v)))
  p.ramp=gap(p.b,true)<gap(p.a,false)?1:-1
  p.len=Math.min(5,(p.b-p.a)/4)
  /** its two long sides, metres from track 0: the edge by the track first */
  p.span=s=>{
   if(p.island){const {o}=beside(s),l=Math.min(o,0),r=Math.max(o,0);return [l+EDGE,r-EDGE]}
   const t=p.d?beside(s).o:0
   return [t+p.sg*EDGE,t+p.sg*(EDGE+WIDE)]
  }
  p.top=s=>HIGH*clamp((p.ramp>0?p.b-s:s-p.a)/p.len,0,1)
 }
 const platformAt=(s,x,m=0)=>platforms.find(p=>{if(s<p.a-m||s>p.b+m)return false;const [u,v]=p.span(s);return x>Math.min(u,v)-m&&x<Math.max(u,v)+m})
 // ---- rows across the line
 const cut=new Set([0,END])
 for(let s=0;s<END;s+=4)cut.add(s)
 for(const c of crossings)for(const v of [c.a-6.5,c.a-.5,c.a,c.a+3,c.b-3,c.b,c.b+.5,c.b+6.5])cut.add(clamp(v,0,END))
 for(const p of platforms)for(const v of [p.a,p.b,p.ramp>0?p.b-p.len:p.a+p.len])cut.add(v)
 for(const q of sections)cut.add(clamp(q.a,0,END))
 for(const br of bridges)for(const v of [br.s0,br.s0+10,br.s1-10,br.s1])cut.add(v)
 // Line 5: a cut running on to a deck ends square, not tapering over a row
 if(L5)for(const br of bridges){cut.add(br.s0-.1);cut.add(br.s1+.1)}
 for(const v of OUTDOORS.flat())cut.add(clamp(v,0,END))
 const stations=[...cut].sort((a,b)=>a-b).filter((s,k,all)=>!k||s-all[k-1]>.05)
 // Finch Avenue from the map, filled across small gaps: metres from track 0 to the middle of each carriageway, and its width
 const ST=out.avenue_step,av=[0,1].map(side=>{
  const have=out.avenue.map((r,k)=>r[side*2]?k:-1).filter(k=>k>=0)
  const c=new Array(out.avenue.length).fill(0),w=c.slice()
  for(let k=0;k<c.length;k++){
   let lo=-1,hi=-1
   for(const j of have){if(j<=k)lo=j;if(j>=k){hi=j;break}}
   if(lo>=0&&k-lo>5)lo=-1
   if(hi>=0&&hi-k>5)hi=-1
   const a=lo>=0?lo:hi,b=hi>=0?hi:lo
   if(a<0)continue
   const u=b>a?(k-a)/(b-a):0
   c[k]=lerp(out.avenue[a][side*2+1],out.avenue[b][side*2+1],u)/10
   w[k]=clamp(lerp(out.avenue[a][side*2],out.avenue[b][side*2],u),2,4)*LANE
  }
  return {c,w}
 })
 const mean=(v,k,n)=>{let t=0,m=0;for(let j=k-n;j<=k+n;j++)if(v[j]){t+=v[j];m++}return m?t/m:0}
 const avAt=(side,s)=>{
  const u=clamp(s/ST,0,out.avenue.length-1.001),k=Math.floor(u),{c,w}=av[side]
  if(!w[k]||!w[k+1])return null
  return [lerp(mean(c,k,2),mean(c,k+1,2),u-k),lerp(mean(w,k,2),mean(w,k+1,2),u-k)]
 }
 // how far out the middle of the road must keep from track 0, each side: the slab, and the platforms; eased in and out
 const reach=(s,sg,o)=>{
  let m=sg>0?Math.max(0,o)+SLAB_E:-Math.min(0,o)+SLAB_E
  for(const p of platforms){
   const d=Math.max(p.a-s,s-p.b,0)
   if(d>=18)continue
   const [u,v]=p.span(clamp(s,p.a,p.b)),far=sg*(sg>0?Math.max(u,v):Math.min(u,v))+.25
   m=Math.max(m,lerp(m,far,smooth(1-Math.max(0,d-2)/16)))
  }
  return m
 }
 const rows=stations.map(s=>{
  const {o,y}=beside(s),y0=rail0(s),q=section(s),f=flush(s)
  const br=bridgeAt(s),bridge=!!br
  const street=q.k!=='open'&&!q.cov&&(q.ave||bridge)
  const ground=gz(s)
  // the road: a kerb below the rail, level with it at a crossing; beside a cut or over a tunnel it keeps to the ground
  // where a ramp comes up to the street the road comes down to meet the rails
  const near=street?0:smooth(Math.min(1e9,...sections.filter(v=>v.k!=='open'&&!v.cov&&v.ave).map(v=>Math.max(v.a-s,s-v.b,0)))/60)
  const low=y0-KERB*(1-f),road=street?low:lerp(low,Math.max(ground,low),near*(1-f)),kerb=street?y0:road+KERB*(1-f)
  const r={s,o,y:y0,y1:y,road,kerb,cov:q.cov,open:q.k==='open',street,bridge,br,f,ground}
  r.side=[-1,1].map((sg,k)=>{
   const m=reach(s,sg,o),v=avAt(k,s)
   if(!v)return {m,a:m+.5,b:m+.5,way:false}
   const a=Math.max(v[0]-v[1]/2,m+.5)
   return {m,a,b:a+v[1],way:true}
  })
  return r
 })
 const bores=L5?tubes(rows,platforms):[]
 const rowAt=s=>{let lo=0,hi=rows.length-1;while(hi-lo>1){const m=lo+hi>>1;rows[m].s<=s?lo=m:hi=m}return s-rows[lo].s<rows[hi].s-s?rows[lo]:rows[hi]}
 // The service lane returns to the north carriageway of Eglinton.
 // Its single-lane width and ramp grade are estimated.
 const eastDon=L5&&bridges.find(b=>b.under?.some(v=>v.name==='GO Transit - Bala Subdivision'))
 const valleyY=eastDon?rail0(13963)-eastDon.drop:0
 const rise=s=>lerp(valleyY+.2,rowAt(14108).road,clamp((s-14026)/78,0,1))
 // ---- the ground away from the track
 const valley=s=>{const b=bridgeAt(s);return b?clamp(Math.min(s-b.s0,b.s1-s)/6,0,1):0}
 const terrain=(x,z,s,y)=>{const v=valley(s),g=G(x,z);return v?lerp(g,Math.min(g,y-bridgeAt(s).drop),v):g}
 /** the height at x metres right of track 0: the avenue's own near it, the ground farther out */
 function H(r,x,extra=0){
  const side=r.side[x<0?0:1],d=Math.abs(x)-side.b
  const p=at(r.s,x,0),g=terrain(p[0],p[2],r.s,r.y)
  if(r.bridge&&valley(r.s)>0&&d>7.2)return g
  const h=lerp(r.kerb,g,smooth((d-9-extra)/24))
  if(eastDon&&x<0&&r.s>=14030&&r.s<=14112){
   if(d>=8.99&&r.s>=14096)return Math.min(h,rise(r.s)-.65)
   const cut=Math.min(h,rise(r.s)-.45)
   return lerp(h,cut,smooth((d-9)/6)*smooth((14108-r.s)/8))
  }
  return h
 }
 // ---- other streets: resampled, each point placed against the track
 const roads=out.roads_map.map(([kind,w,bridge,v])=>{
  const p=[]
  for(let i=0;i<v.length;i+=2)p.push([v[i]/10,-v[i+1]/10])
  const q=[]
  for(let i=1;i<p.length;i++){
   const n=Math.max(1,Math.ceil(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])/4))
   for(let j=i>1?1:0;j<=n;j++)q.push([lerp(p[i-1][0],p[i][0],j/n),lerp(p[i-1][1],p[i][1],j/n)])
  }
  return {kind,w,bridge:!!bridge,p:q.map(([x,z])=>{const l=locate(x,z,10);return {x,z,s:l?.s??-1,off:l?l.x:999,beyond:!l||Math.abs(l.along-l.s)>.5}})}
 })
 // where a side street meets the avenue, pavement and verge give way to it
 // At Don Valley the mapped divided road crosses above the covered
 // station. Fit both mouths to roads_map without creating a rail signal.
 const surface=L5&&covered(12528)&&outside(12528)?{a:12512,b:12544,mouth:[null,null]}:null
 for(const c of surface?[...crossings,surface]:crossings)for(const k of [0,1]){
  const sg=k?1:-1
  let a=1e9,b=-1e9,far=0,wide=0
  for(const road of roads){
   for(let i=1;i<road.p.length;i++){
    const u=road.p[i-1],v=road.p[i]
    // both ends of the piece: one that comes from somewhere else has its place along the line there, not here
    if(v.s<c.a-14||v.s>c.b+14||u.s<c.a-40||u.s>c.b+40)continue
    const edge=rowAt(v.s).side[k].b+4,x0=u.off*sg-edge,x1=v.off*sg-edge
    if(x0*x1>0||x0===x1)continue
    const t=x0/(x0-x1),s=lerp(u.s,v.s,t),sin=Math.max(.6,Math.abs(v.off-u.off)/Math.max(.1,Math.hypot(v.x-u.x,v.z-u.z)))
    a=Math.min(a,s-road.w/2/sin);b=Math.max(b,s+road.w/2/sin);wide=Math.max(wide,road.w)
   }
  }
  // how far the street goes on: pieces the map splits it into count too
  for(const road of roads)if(road.kind!=='motorway_link')for(const q of road.p)if(q.s>c.a-70&&q.s<c.b+70&&!q.beyond)far=Math.max(far,q.off*sg-rowAt(q.s).side[k].b)
  if(b>a&&!c.foot)c.mouth[k]={a,b,far,wide}
 }
 // Make room for the skew through both verges, using whole mesh strips.
 if(surface&&surface.mouth.every(Boolean)){
  for(const m of surface.mouth){
   m.a=4*Math.floor((m.a-1)/4)
   m.b=4*Math.ceil((m.b+1)/4)
  }
  surface.a=Math.min(...surface.mouth.map(m=>m.a))
  surface.b=Math.max(...surface.mouth.map(m=>m.b))
 }
 const mouths=surface&&surface.mouth.every(Boolean)?[...crossings,surface]:crossings
 const drive=eastDon?{mouth:[{a:14104,b:14112},null]}:null
 const entries=drive?[...mouths,drive]:mouths
 const mouthAt=(s,k,m=0)=>entries.find(c=>c.mouth[k]&&s>=c.mouth[k].a-m&&s<=c.mouth[k].b+m)
 // ---- what crosses above
 const overs=out.overs.map(v=>{
  const r=rowAt(v.s),p=at(v.s,r.o/2,0),q=at(v.s,r.o/2+1,0),rx=q[0]-p[0],rz=q[2]-p[2]
  // along the deck: dir is (ahead, right) of the track
  const ux=rz*v.dir[0]+rx*v.dir[1],uz=-rx*v.dir[0]+rz*v.dir[1],flip=Math.sign(v.dir[1])
  const half=(Math.max(r.side[0].b,r.side[1].b)+11)/Math.abs(v.dir[1])
  return {...v,c:p,u:[ux*flip,uz*flip],half,under:r.y+(v.kind==='highway'?6.5:6.3),thick:v.kind==='highway'?1.3:v.kind==='rail'?1.5:.5}
 })
 // what passes below the line's own bridges, on the valley floor
 const unders=bridges.flatMap(b=>(b.under??[]).map(v=>{
  const r=rowAt(v.s),p=at(v.s,r.o/2,0),q=at(v.s,r.o/2+1,0),rx=q[0]-p[0],rz=q[2]-p[2]
  const ux=rz*v.dir[0]+rx*v.dir[1],uz=-rx*v.dir[0]+rz*v.dir[1],flip=Math.sign(v.dir[1])||1
  return {...v,c:p,u:[ux*flip,uz*flip],half:((b.deck??30)/2+(v.kind==='rail'?75:26))/Math.max(.5,Math.abs(v.dir[1])),bridge:b}      // a railway runs on
 }))
 // East Don. The river bends west beside the Bala Subdivision here.
 // OSM ways 27054354 and 46621736. Rounded offsets in the Line 5 frame,
 // extrapolated near the scene edges. Width and levels remain estimates.
 const bala=unders.find(v=>v.bridge===eastDon&&v.kind==='rail')
 const bend=[13936,13939,13942,13942,13948,13957,13967,13973,13963,13943,13922,13901,13878,13853,13832,13820,13810]
 function channel(b,x){
  if(b!==bala?.bridge)return b.river+Math.sin(x/60)*9
  const u=clamp((x+200)/25,0,bend.length-1),i=Math.min(bend.length-2,Math.floor(u))
  return lerp(bend[i],bend[i+1],u-i)
 }
 /** is a world point within m of anything passing below */
 const onUnder=(x,z,m)=>unders.some(v=>{const t=clamp((x-v.c[0])*v.u[0]+(z-v.c[2])*v.u[1],-v.half,v.half);return Math.hypot(x-v.c[0]-v.u[0]*t,z-v.c[2]-v.u[1]*t)<v.width/2+m})
 const underDeck=(s,m=4)=>overs.some(v=>Math.abs(s-v.s)<v.width/2+m+12*Math.abs(v.dir[0]/v.dir[1]))
 const inZone=(s,m)=>crossings.some(c=>s>c.a-m&&s<c.b+m)
 /** grass between the rails: Line 5 in the street, with paved gaps at intersections and stops */
 const lawn=(a,b)=>{const s=(a.s+b.s)/2;return L5&&a.street&&b.street&&!inZone(s,5)&&!platforms.some(p=>!p.under&&s>p.a-8&&s<p.b+8)}
 // ---- poles of the wire, about every 40 m, never in a crossing or a platform
 const poles=[]
 for(let s=20,last=-20,flip=0;s<END;s+=40){
  let best=null
  for(const d of [0,-4,4,-8,8,-12,12,-16,16]){
   const v=s+d
   if(v<=0||v>=END||v-last<24||covered(v)||inZone(v,2))continue
   const r=rowAt(v),t=beside(v)
   const l=Math.min(0,t.o),h=Math.max(0,t.o),xs=[...(h-l>=3.6?[(l+h)/2]:[]),...(flip&1?[l-1.95,h+1.95]:[h+1.95,l-1.95])]
   const x=xs.find(x=>!platformAt(v,x,.3))
   if(x!==undefined){best={s:v,x,y:r.y,tracks:[0,t.o],kind:'wire'};break}
  }
  if(best){poles.push(best);last=best.s;flip++}
 }
 // ---- signals: heads for the avenue both ways, for the side street, and for the tram at each stop line
 const signals=[],lamps=[]
 const state=crossings.map(()=>({road:'red',cross:'red',tram:'stop'}))
 const facing=(s,sign)=>{const [,r]=route.axis(s);return [r.z*sign,0,-r.x*sign]}   // the track's heading, or against it
 const across=(s,sign)=>{const [,r]=route.axis(s);return [r.x*sign,0,r.z*sign]}
 const head=(c,kind,dir,s,x,y,n,tram=false)=>{
  const aspects=tram?[['stop','hbar'],['caution','dot'],['go','vbar']]:[['red','dot'],['amber','dot'],['green','dot']]
  const q=at(s,x,y)
  const sig={crossing:c.i,kind,dir,s,x,y,n,p:q};signals.push(sig)
  aspects.forEach(([aspect,shape],k)=>lamps.push({crossing:c.i,kind,aspect,shape,s,name:`${c.i}/${kind}/${dir}/${aspect}`,p:[q[0]+n[0]*.19,y+.33-k*.33,q[2]+n[2]*.19],n}))
 }
 for(const c of crossings){
  if(!c.signal)continue
  // the avenue's poles stand at the far corners, clear of the side street's mouth
  for(const [dir,k,end] of [[0,1,1],[1,0,-1]]){
   const m=c.mouth[k],s=clamp(end>0?Math.max(c.b,m?.b??c.b)+1.2:Math.min(c.a,m?.a??c.a)-1.2,0,END),r=rowAt(s),sg=k?1:-1,sd=r.side[k]
   const x=sg*(sd.b+.8),reachX=sg*(sd.a+LANE*.5),y=r.y+5.4
   poles.push({s,x,y:r.road,kind:'signal',arm:reachX,h:y+.7})
   head(c,'road',dir,s,reachX,y,facing(s,-end))
   head(c,'road',dir,s,x,r.y+3.4,facing(s,-end))
   if(c.mouth[0]||c.mouth[1])head(c,'cross',dir,s,x-sg*.45,r.y+3.4,across(s,-sg))
  }
  for(const k of [0,1]){
   const s=clamp(c.stop[k],0,END),t=k?beside(s).o:0,out_=k?-1:1
   let x=t+out_*1.9
   if(platformAt(s,x,.25))x=t-out_*1.9
   const y=rail0(s)+3.2
   poles.push({s,x,y:rail0(s),kind:'tram',h:y+.5,track:k})
   head(c,'tram',k,s,x,y,facing(s,k?1:-1),true)
  }
 }
 /** state: {road, cross: 'red'|'amber'|'green', tram: 'stop'|'caution'|'go'}; what is left out stays */
 const set=(crossing,v)=>{Object.assign(state[crossing],v)}
 const lit=l=>state[l.crossing][l.kind]===l.aspect
 // ---- name signs: a face is four corners as its reader sees them, bottom left first, going round anticlockwise
 const signs=[]
 function sign(p,s,x,y,n,w=2.2,h=.5,wall=false,plain=false,out=.04,marker=false){
  const q=at(s,x,y)
  // both sides carry the name, each the right way round to who reads it; one on a wall has one side
  for(const m of wall?[n]:[n,[-n[0],0,-n[2]]]){
   const rx=m[2],rz=-m[0]     // to the reader's right
   const v=(u,t)=>[q[0]+rx*u*w/2+m[0]*out,y+t*h/2,q[2]+rz*u*w/2+m[2]*out]
   signs.push({stop:p.stop,name:p.name,s,n:m,face:m===n,wall,plain,marker,hung:out>.1,p:[v(-1,-1),v(1,-1),v(1,1),v(-1,1)]})
  }
 }
 for(const p of platforms){
  const len=p.b-p.a
  p.look=HALLS&&LOOK[p.name]||{}
  p.paleBack=L5&&!p.island&&paleStops.has(p.name)
  p.shelters=p.under?[]:shelters(p,L5);p.shelter=p.shelters[0]??[p.a+len*.2,p.a+len*.8]

  for(const d of p.dirs){
   // across the platform, facing the train that comes
   const s=d?p.b-(p.ramp>0?p.len+1:3):p.a+(p.ramp<0?p.len+1:3),[u,v]=p.span(s),x=(u+v)/2+(p.island?(d?-.0:0):p.sg*.15),n=facing(s,d?1:-1)
   sign(p,s,x,p.island&&d===1?rail0(s)+3.25:rail0(s)+2.55,n)
   if(p.tube)continue
   // Mount Dennis: the name hung along the canopy, both ways
   if(p.island&&L5&&!section(data.stops[p.stop].s[0]).ave){
    if(d===0)for(let s=p.a+21.5;s<p.b-18;s+=18){const [u,v]=p.span(s);sign(p,s,(u+v)/2,rail0(s)+2.95,across(s,1),3,.55)}
    continue
   }
   // on the beam of each shelter, to the platform and to the road
   if(d===p.dirs[0])for(const [e,f] of p.shelters){
    const m=(e+f)/2,[u,v]=p.span(m)
    sign(p,m,p.island?(u+v)/2:v-p.sg*INSET,rail0(m)+HIGH+(L5?2.675:2.8),across(m,p.island?1:-p.sg),2.2,.5,false,false,.14)
   }
  }
  if(!L5&&data.id==='6'){
   const s=stopMarker(p)
   if(s!=null){
    p.marker=s
    const x=p.span(s)[1]-p.sg*(INSET+.10)
    sign(p,s,x,rail0(s)+HIGH+2.74,facing(s,1),.52,.16,false,false,.078,true)
   }
  }
  // underground the name is on both walls every 25 m
  // (a wider panel than the others, from its own sheet, so that its capitals stand 0.4 m and more)
  if(p.tube)for(let s=p.a+9;s<p.b-5;s+=25)for(const sg of [-1,1])sign(p,s,sg*(reach(s,sg,beside(s).o)-.06),rail0(s)+(p.look?.band?2.075:1.9),across(s,-sg),p.look?.band?6:4,p.look?.band?1.6:.9,true)
  // the band's other panels, with their dots and no name, clear of the posters
  if(p.tube&&p.look?.ink)for(const s of [3,15,28,40,53].map(d=>p.a+d).filter(s=>s<p.b-2.9))for(const sg of [-1,1])sign(p,s,sg*(reach(s,sg,beside(s).o)-.06),rail0(s)+2.075,across(s,-sg),6,1.6,true,true)
 }
 // ---- what stands on Line 5's platforms underground (columns down the middle, stairs up through the roof, benches), and
 // Mount Dennis's long canopy in its cut. blocks: [s0, s1, half width] about the middle, where nobody stands. All estimated
 const DOORS=[-22.83,-19.83,-10.97,-7.97,7.97,10.97,19.83,22.83]
 for(const p of platforms){
  p.furniture=[];p.blocks=[]
  if(p.tube){const r=rows.filter((r,k)=>k&&(rows[k-1].s+r.s)/2>p.a-4&&(rows[k-1].s+r.s)/2<p.b+4);p.hall=[rows[rows.indexOf(r[0])-1].s,r.at(-1).s]}
  if(!(L5||p.tube)||!p.island)continue
  p.canopy=!p.tube&&!section(data.stops[p.stop].s[0]).ave
  if(!p.tube&&!p.canopy)continue
  const st=data.stops[p.stop],doors=[st.s[0],along1(st.s[1])].flatMap(c=>DOORS.map(d=>c+d)),len=p.b-p.a
  const put=(kind,s,half,w)=>{p.furniture.push({kind,s,w});p.blocks.push([s-half,s+half,w/2])}
  const span=p.span((p.a+p.b)/2),wide=Math.abs(span[1]-span[0])
  const stairs=p.tube?(p.look.stairs??[1/3,2/3]).map(k=>p.a+len*k):[]
  for(const s of stairs)put('stairs',s,4.6,Math.min(2.4,wide-2.6))
  const off=(s,m)=>stairs.every(t=>Math.abs(s-t)>4.6+m)
  for(let s=p.a+(p.tube?11:17);s<p.b-(p.tube?10:16);s+=9){
   const at_=[0,1,-1,2,-2].map(d=>s+d).find(v=>off(v,1)&&doors.every(d=>Math.abs(v-d)>1.2))
   if(at_!==undefined&&!p.look.open)put('column',at_,.25,.5)
   if(off(s+4.5,1.6)&&s+5.7<p.b-10)put('bench',s+4.5,1.2,.7)
  }
  p.shelters=[];p.shelter=p.canopy?[p.a+15,p.b-15]:[p.a+len*.2,p.a+len*.8]
 }
 // the cut a station stands in, as far as the first bridge past it
 const cutting=platforms.filter(p=>p.look?.cut).map(p=>({p,to:Math.min(...bridges.map(br=>br.s0).filter(s=>s>p.b))}))[0]
 // ---- trees and street lamps in the verges
 const trees=[],lights=[]
 const free=(s,k,m)=>!inZone(s,m)&&!mouthAt(s,k,m*.6)&&!underDeck(s)&&!covered(s)&&!(valley(s)>0)
 for(const k of [0,1]){
  const sg=k?1:-1
  for(let s=7+k*6;s<END;s+=11){
   const r=rowAt(s),sd=r.side[k]
   if(!free(s,k,9)||!sd.way&&!r.street)continue
   const u=hash(s,k),x=sg*(sd.b+(u<.7?1.1:7.6)),q=at(s,x,r.kerb)
   if(hash(k,s)<.86)trees.push({s,x,p:q,h:.75+u*.55,turn:u*31})
  }
  for(let s=18+k*16;s<END;s+=32){
   const r=rowAt(s),sd=r.side[k]
   if(!free(s,k,6)||!sd.way)continue
   const x=sg*(sd.b+.55),q=at(s,x,r.kerb),[,v]=route.axis(s)
   lights.push({s,x,p:q,arm:[-v.x*sg,-v.z*sg]})
  }
 }
 // ---- buildings: footprints as world.js takes them, with the walls that look at the line marked as fronts
 const buildings=out.buildings_map.map(([base,h,...v])=>{
  const p=[]
  if(v.length===5){
   const [cx,cy,ux,uy,d]=v.map(n=>n/2),l=Math.hypot(ux,uy)||1,vx=-uy/l*d,vy=ux/l*d
   p.push([cx-ux-vx,cy-uy-vy],[cx+ux-vx,cy+uy-vy],[cx+ux+vx,cy+uy+vy],[cx-ux+vx,cy-uy+vy])
  }else for(let i=0;i<v.length;i+=2)p.push([v[i]/2,v[i+1]/2])
  let area=0,ce=0,cn=0
  p.forEach((a,i)=>{const b=p[(i+1)%p.length];area+=a[0]*b[1]-b[0]*a[1];ce+=a[0]/p.length;cn+=a[1]/p.length})
  if(area<0)p.reverse()
  const l=locate(O0+ce,-(O1+cn),12),s=l?.s??0,[t]=route.axis(s),dx=t.x-(O0+ce),dz=t.z+(O1+cn)
  const street=[]
  if(l&&l.d<90)p.forEach((a,i)=>{const b=p[(i+1)%p.length],nx=b[1]-a[1],ny=a[0]-b[0];if((nx*dx-ny*dz)/(Math.hypot(nx,ny)*Math.hypot(dx,dz)||1)>.6)street.push(i)})
  return {s,x:l?.x??999,rec:[base,h,0,p.flatMap(([e,n])=>[Math.round((O0+e)*10),Math.round((O1+n)*10)]),street]}
 })
 // ---- a paved lot with its stalls between the pavement and a long low building (a plaza or a works): estimated
 const lots=[]
 if(!out.lots)for(const b of buildings){      // only where the map's own lots are not at hand
  const q=b.rec[3],h=b.rec[1]/10
  let area=0,s0=1e9,s1=-1e9,near=1e9,sg=Math.sign(b.x)
  for(let i=0;i<q.length;i+=2){const j=(i+2)%q.length;area+=(q[i]*q[j+1]-q[j]*q[i+1])/200}
  if(h>16||Math.abs(area)<600||Math.abs(b.x)>110)continue
  for(let i=0;i<q.length;i+=2){const l=locate(q[i]/10,-q[i+1]/10,10);if(!l)continue;s0=Math.min(s0,l.s);s1=Math.max(s1,l.s);near=Math.min(near,l.x*sg)}
  if(s1-s0>12&&s1-s0<300&&near>rowAt((s0+s1)/2).side[sg<0?0:1].b+19)lots.push({s:b.s,s0,s1,sg,near:near-1.5})
 }
 // ---- shared out by chunks of track
 const count=Math.ceil(END/CHUNK)
 const chunks=Array.from({length:count},()=>({pairs:[],roads:[],cells:[],bld:[],trees:[],lights:[],lamps:[],signs:[],poles:[],platforms:[],overs:[],unders:[],lots:[],skirts:[]}))
 const chunk=s=>chunks[clamp(Math.floor(s/CHUNK),0,count-1)]
 for(let k=1;k<rows.length;k++)chunk(rows[k-1].s).pairs.push([rows[k-1],rows[k]])
 for(const road of roads)for(let i=1;i<road.p.length;i++){const q=road.p[i];if(q.s>=0)chunk(q.s).roads.push([road,road.p[i-1],q,i])}
 for(const b of buildings)chunk(b.s).bld.push(b)
 for(const [name,list] of [['trees',trees],['lights',lights],['lamps',lamps],['signs',signs],['poles',poles],['platforms',platforms],['overs',overs],['unders',unders],['lots',lots]])for(const v of list)chunk(v.s??v.a)[name].push(v)
 // the wider ground: cells of the grid beyond what the strips beside the line cover
 const node=new Map()
 const inside=(i,j)=>{const k=i+','+j;if(!node.has(k)){const l=locate(i*C,-j*C,7);node.set(k,!!l&&outside(l.s,60)&&Math.abs(l.along-l.s)<8&&Math.abs(l.x)<rowAt(l.s).side[l.x<0?0:1].b+18)}return node.get(k)}
 // one height per corner, shared by the cells round it. In the valley the floor runs on under the deck, and back behind the abutments
 const corners=new Map()
 function corner(i,j){
  const k=i+','+j
  if(!corners.has(k)){
   const x=i*C,z=-j*C,l=locate(x,z,14),r=l&&rowAt(l.s),low=!!l&&valley(l.s)>0
   const near=l&&bridgeAt(l.s,2*C)
   let y=!l?G(x,z):!low&&near&&inside(i,j)?r.y-near.drop:terrain(x,z,l.s,r.y)
   if(l&&!outside(l.s)&&Math.abs(l.x)<r.side[l.x<0?0:1].m+30)y=Math.max(y,r.y+6.4)      // over a tunnel the ground stays above its roof
   // Keep the 20 m ground cells from climbing through the channel
   // and the railway at the ends of the old rectangular valley.
   if(bala&&l&&Math.abs(l.s-bala.s)<270&&Math.abs(l.x)<250){
    const dx=x-bala.c[0],dz=z-bala.c[2]
    const t=clamp(dx*bala.u[0]+dz*bala.u[1],-bala.half,bala.half)
    const d=Math.min(Math.abs(l.s-channel(bala.bridge,l.x))-38,Math.hypot(dx-t*bala.u[0],dz-t*bala.u[1])-31)
    if(l.s>=14025&&l.s<14125&&l.x< -20&&l.x> -70)y=Math.min(y,rise(l.s)-.8)
    if(d<35)y=lerp(Math.min(y,valleyY),y,smooth(d/35))
   }
   corners.set(k,{low,y})
  }
  return corners.get(k)
 }
 for(const k of grid.keys()){
  const [i,j]=k.split(',').map(Number)
  if(!grid.has((i+1)+','+j)||!grid.has(i+','+(j+1))||!grid.has((i+1)+','+(j+1)))continue
  const four=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]]
  if(four.some(q=>inside(...q))&&!four.some(q=>corner(...q).low))continue
  const l=locate((i+.5)*C,-(j+.5)*C,10)
  if(l)chunk(l.s).cells.push([i,j])
 }
 // Line 5's short stretches end in sky 200 m out: the ground at the edge of the grid runs on 260 m, but never into a tunnel
 if(L5){
  const has=(i,j)=>grid.has(i+','+j)&&grid.has((i+1)+','+j)&&grid.has(i+','+(j+1))&&grid.has((i+1)+','+(j+1))
  const R=260/C
  for(const k of grid.keys()){
   const [i,j]=k.split(',').map(Number)
   if(!has(i,j))continue
   for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    if(has(i+di,j+dj)||di&&dj&&(has(i+di,j)||has(i,j+dj)))continue
    // the edge (or corner) of this cell that looks that way, and the same moved out
    const e=di&&dj?[[i+(di>0),j+(dj>0)]]:di?[[i+(di>0),j],[i+(di>0),j+1]]:[[i,j+(dj>0)],[i+1,j+(dj>0)]]
    const to=di&&dj?[[e[0],0,0],[e[0],di*R,0],[e[0],di*R,dj*R],[e[0],0,dj*R]]:[[e[0],0,0],[e[1],0,0],[e[1],di*R,dj*R],[e[0],di*R,dj*R]]
    const mx=to.reduce((n,[q,a])=>n+q[0]+a,0)/4,mz=to.reduce((n,[q,,b])=>n+q[1]+b,0)/4,m=locate(mx*C,-mz*C,10)
    if(m&&!outside(m.s)&&Math.abs(m.x)<150)continue
    const l=locate((i+.5)*C,-(j+.5)*C,10)
    if(l)chunk(l.s).skirts.push(to)
   }
  }
 }
 /** the wider ground as it is drawn, at a world point */
 function floorAt(x,z){
  const e=x/C,n=-z/C,i=Math.floor(e),j=Math.floor(n),u=e-i,v=n-j
  // a square is drawn as two triangles, split from (i,j) to (i+1,j+1)
  const a=corner(i,j).y,d=corner(i+1,j+1).y
  return (u>v?a+(corner(i+1,j).y-a)*u+(d-corner(i+1,j).y)*v:a+(corner(i,j+1).y-a)*v+(d-corner(i,j+1).y)*u)-.3
 }
 // ---- Line 5's buildings stand on the ground as drawn: the massing's levels are not those of its valleys, cuts and skirts
 if(L5){
  const listed=new Set(chunks.flatMap(c=>c.cells.map(q=>q[0]+','+q[1])))
  const drawn=(x,z)=>{
   const i=Math.floor(x/C),j=Math.floor(-z/C),l=locate(x,z,14)
   let y=listed.has(i+','+j)?floorAt(x,z):null
   if(l&&outside(l.s)&&Math.abs(l.along-l.s)<.5){const r=rowAt(l.s),sd=r.side[l.x<0?0:1];if(!r.bridge&&Math.abs(l.x)>sd.b&&Math.abs(l.x)<sd.b+46)y=Math.max(y??-1e9,H(r,l.x))}
   if(y!==null)return y
   // beyond the grid: a skirt, if one reaches here (its lowest corner will do)
   const e=x/C,n=-z/C
   for(const s of skirts)if(e>=s.e0&&e<=s.e1&&n>=s.n0&&n<=s.n1&&s.to.every(([q,u,v],k)=>{const [r,a,b]=s.to[(k+1)%4],ax=q[0]+u,ay=q[1]+v;return ((r[0]+a-ax)*(n-ay)-(r[1]+b-ay)*(e-ax))*s.turn>=-1e-6}))y=Math.min(y??1e9,s.y)
   return y
  }
  const skirts=chunks.flatMap(c=>c.skirts).map(to=>{
   const es=to.map(([q,u])=>q[0]+u),ns=to.map(([q,,v])=>q[1]+v),area=es.reduce((n,v,k)=>n+v*ns[(k+1)%4]-es[(k+1)%4]*ns[k],0)
   return {to,turn:Math.sign(area),e0:Math.min(...es),e1:Math.max(...es),n0:Math.min(...ns),n1:Math.max(...ns),y:Math.min(...to.map(([q])=>corner(...q).y))-.75}
  })
  for(const c of chunks)c.bld=c.bld.filter(b=>{
   const q=b.rec[3],ys=[]
   for(let i=0;i<q.length;i+=2){const j=(i+2)%q.length;for(const u of [0,.5]){const y=drawn(lerp(q[i],q[j],u)/10,-lerp(q[i+1],q[j+1],u)/10);if(y===null)return false;ys.push(y)}}      // half over the edge of the world: not drawn
   const low=Math.round((Math.min(...ys)-.2)*10)
   if(low<b.rec[0]){
    // partly on a slope: it reaches down to it. Wholly in the air: it comes down
    if(Math.max(...ys)*10>=b.rec[0])b.rec[1]+=b.rec[0]-low
    b.rec[0]=low
   }
   return true
  })
 }
 // ---- the lots, driveways and parked cars of the map; no tree or lamp stands in a driveway
 const paved=out.lots?paving({chunks,locate,outside,rows,rowAt,bridgeAt,floorAt,H,at,CHUNK},out.lots,out.origin,C,[9,...far.filter(d=>d>9)]):null
 if(paved)for(const c of chunks){c.trees=c.trees.filter(t=>!paved.onDrive(t.p[0],t.p[2],1.2));c.lights=c.lights.filter(t=>!paved.onDrive(t.p[0],t.p[2],.4))}
 // ---- the mapped trees, fences and hedges behind the sidewalks
 // the Ismaili Centre by its stop on Line 5
 const park=L5?park5(at,floorAt):null
 if(park)for(const c of chunks)c.bld=c.bld.filter(b=>!replaced(b))
 const green=paved&&out.greens?greens(paved,out.greens,out.origin,CHUNK):null
 if(green)for(const t of green.trees)chunks[Math.floor(t.s/CHUNK)]?.trees.push(t)
 // Illustrative riparian planting. Keep the service lane, railway,
 // water and the entire space under the Eglinton deck clear.
 if(bala)for(const side of [-1,1])for(let j=0;j<19;j++){
  const x=side*(33+j*7+hash(side,j)*3)
  for(const bank of [-1,1])for(let k=0;k<2;k++){
   const u=hash(j+7*k,bank+side*4)
   if(u<.21)continue
   const off=x+3*k,s=channel(eastDon,off)+bank*(14+9*k+3*hash(j,off))
   const p=at(s,off,0),h=.72+u*.87
   if(!outside(s)||onUnder(p[0],p[2],4.5)||paved?.onDrive(p[0],p[2],4))continue
   if(!bridgeAt(s)&&Math.abs(off)<44)continue
   const r=rowAt(s),floor=floorAt(p[0],p[2])
   const y=!r.bridge&&Math.abs(off)<r.side[off<0?0:1].b+48?Math.max(floor,H(r,off)):floor
   if(y>valleyY+2)continue
   p[1]=y-.32
   const t={s,x:off,p,h,turn:17*u}
   trees.push(t);chunk(s).trees.push(t)
  }
 }
 const wood=new Set();for(const c of chunks)for(const t of c.trees)for(const a of [-1,0,1])for(const b of [-1,0,1])wood.add((Math.floor(t.p[0]/2)+a)+','+(Math.floor(t.p[2]/2)+b))
 const lotlamps=paved?paved.lamps((x,z)=>wood.has(Math.floor(x/2)+','+Math.floor(z/2))):[]
 for(const c of chunks)c.lotlamps=[]
 for(const l of lotlamps)chunks[Math.floor(l.s/CHUNK)]?.lotlamps.push(l)
 // ---------------------------------------------------------------- the triangles of one chunk, a slice at a time
 function*build(k,quality=1){
  const c=chunks[k],M=mesh(),P=mesh(),U=mesh()      // P: paint, drawn just over the road. U: underground, unlit
  let quad=M.quad
  if(!c)return {solid:M,paint:P}
  /** a band between two rows, from x0 to x1 metres right of track 0 on each; h a function of the row or a number */
  const band=(T,a,b,x0,x1,z0,z1,ha,colour,kind,light=1)=>{const h=typeof ha==='function'?ha:()=>ha;T.quad(at(a.s,x0,h(a,x0)),at(a.s,x1,h(a,x1)),at(b.s,z1,h(b,z1)),at(b.s,z0,h(b,z0)),colour,kind,light)}
  const wall=(a,b,xa,xb,a0,a1,b0,b1,colour,kind='wall',light=1)=>quad(at(a.s,xa,a0),at(a.s,xa,a1),at(b.s,xb,b1),at(b.s,xb,b0),colour,kind,light,0)
  /** a box along the line: s0..s1, x0..x1, y0..y1 above nothing */
  function box(s0,s1,x0,x1,y0,y1,colour,kind,light=1){
   const v=(s,x,y)=>at(s,x,y)
   quad(v(s0,x0,y1),v(s0,x1,y1),v(s1,x1,y1),v(s1,x0,y1),colour,kind,light)
   for(const x of [x0,x1])quad(v(s0,x,y0),v(s1,x,y0),v(s1,x,y1),v(s0,x,y1),colour,kind,light*.85,0)
   for(const s of [s0,s1])quad(v(s,x0,y0),v(s,x1,y0),v(s,x1,y1),v(s,x0,y1),colour,kind,light*.75,0)
  }
  /** a square post, or a beam from one point to another */
  function beam(p,q,w,colour,kind,light=1){
   const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],h=Math.hypot(dx,dz)
   const a=h<1e-3?[w/2,0,0]:[-dz/h*w/2,0,dx/h*w/2],b=h<1e-3?[0,0,w/2]:[0,w/2,0]
   const e=(o,i,j)=>[o[0]+a[0]*i+b[0]*j,o[1]+a[1]*i+b[1]*j,o[2]+a[2]*i+b[2]*j]
   for(const [i,j,m,n,l] of [[-1,-1,1,-1,.8],[1,-1,1,1,1],[1,1,-1,1,.9],[-1,1,-1,-1,.7]])quad(e(p,i,j),e(p,m,n),e(q,m,n),e(q,i,j),colour,kind,light*l,0)
  }
  /** an upright round post of eight sides */
  function round(s,x,y0,y1,r,colour){
   const p=at(s,x,0),e=(i,y)=>[p[0]+r*Math.cos(i*Math.PI/4),y,p[2]+r*Math.sin(i*Math.PI/4)]
   for(let i=0;i<8;i++)quad(e(i,y0),e(i,y1),e(i+1,y1),e(i+1,y0),colour,'pole',.85+.15*Math.cos(i*Math.PI/4),0)
   for(const i of [0,2,4])quad(e(0,y1),e(i+1,y1),e(i+2,y1),e(i+3>7?0:i+3,y1),colour,'pole',1,1)
  }
  const ORANGE=parseInt((data.colour??'#8a999a').slice(1),16)
  /** a finished cut: pale precast panels between ribs on a dark foot, a window wall along the platform's one side,
   *  and a pier each side where it stops at the bridge */
  function cutWall(a,b,sg,A,B){
   const {to,p}=cutting,x=(S,d)=>sg*(S.m-d),len=b.s-a.s
   const on=(s0,s1,h0,h1,d,colour,light=1)=>{const u=(s0-a.s)/len,v=(s1-a.s)/len,y0=lerp(a.y,b.y,u),y1=lerp(a.y,b.y,v),k0=lerp(a.kerb,b.kerb,u)-y0,k1=lerp(a.kerb,b.kerb,v)-y1
    if(h0<Math.min(k0,k1))quad(at(s0,lerp(x(A,d),x(B,d),u),y0+h0),at(s0,lerp(x(A,d),x(B,d),u),y0+Math.min(h1,k0)),at(s1,lerp(x(A,d),x(B,d),v),y1+Math.min(h1,k1)),at(s1,lerp(x(A,d),x(B,d),v),y1+h0),colour,'wall',light,0)}
   const window_=sg===p.look.cut.window&&a.s>=p.a-.1&&b.s<=p.b+.1
   on(a.s,b.s,-.05,.9,.03,0x55534c)
   on(a.s,b.s,.9,40,.02,Math.floor(a.s/4)&1?0xb9b6aa:0xaeab9f)
   on(a.s,b.s,3.55,3.65,.04,0x6c6a63)
   if(window_){
    on(a.s,b.s,1.15,4.6,.05,0xb4dcee,1.35)
    for(const h of [1.1,3.5,4.55])on(a.s,b.s,h,h+.1,.07,0xffffff,1.8)
    for(let s=a.s;s<b.s-.1;s+=2)on(s,s+.1,1.15,4.6,.08,0xffffff,1.8)
   }else{
    const t=a.s+.45
    on(a.s,t,0,40,.16,0xcbc8bc)
    for(const s of [a.s,t])quad(at(s,x(A,0),a.y),at(s,x(A,.16),a.y),at(s,x(A,.16),a.kerb),at(s,x(A,0),a.kerb),0x77756d,'wall',1,0)
   }
   if(a.s<to-.2&&b.s>=to-.2){
    const top=b.kerb+.45,x0=Math.min(x(B,.2),x(B,-.9)),x1=Math.max(x(B,.2),x(B,-.9))
    box(b.s-1.8,b.s,x0,x1,b.y-.05,top,0xc6c3b7,'wall')
    box(b.s-1.95,b.s+.15,x0-.15,x1+.15,top,top+.25,COPE,'wall')
    box(b.s-1.82,b.s-1.8,x0+.1,x1-.1,top-.45,top-.25,ORANGE,'wall')
   }
  }
  /** what one station has and the others have not (lines/looks5.js), under its roof. All sizes and places estimated */
  function ownThings(p){
   const L=p.look,len=p.b-p.a
   const flatAt=(s0,s1,x0,x1,h,colour,kind='tunnel')=>U.quad(at(s0,x0,rail0(s0)+h),at(s0,x1,rail0(s0)+h),at(s1,x1,rail0(s1)+h),at(s1,x0,rail0(s1)+h),colour,kind)
   /** upright, across the line at s; or along it at x */
   const across_=(s,x0,x1,h0,h1,colour,kind='tunnel')=>U.quad(at(s,x0,rail0(s)+h0),at(s,x1,rail0(s)+h0),at(s,x1,rail0(s)+h1),at(s,x0,rail0(s)+h1),colour,kind,1,0)
   const along_=(x,s0,s1,h0,h1,colour,kind='tunnel')=>U.quad(at(s0,x,rail0(s0)+h0),at(s1,x,rail0(s1)+h0),at(s1,x,rail0(s1)+h1),at(s0,x,rail0(s0)+h1),colour,kind,1,0)
   const walls=s=>{const r=rowAt(s);return [-r.side[0].m,r.side[1].m]}
   /** a beam across the whole hall */
   const girder=(s,h0,h1,colour)=>{const [x0,x1]=walls(s);for(const d of [-.22,.22])across_(s+d,x0,x1,h0,h1,shade(colour,d<0?.86:.8));flatAt(s-.22,s+.22,x0,x1,h0,colour)}
   const stairs=p.furniture.filter(f=>f.kind==='stairs').map(f=>f.s)
   // mined halls, and the tall one, have their mezzanine only where the stairs come up
   if(L.vault||L.daylight)for(const c of L.daylight?stairs.slice(1):stairs){
    const s0=c-.5,s1=c+5.2,[x0,x1]=walls(c),u=x0+.7,v=x1-.7
    flatAt(s0,s1,u,v,5.95,0x9d9b93)
    for(const s of [s0,s1]){
     across_(s,u,v,5.95,6.4,0xe6e4dc);across_(s+(s===s0?-.02:.02),u,v,5.97,6.1,L.edges??ORANGE)
     // glass over the edge; where the windows lean out, dark and in panes
     if(L.windows&&s===s0)for(let x=u;x<v-.5;x+=2)U.quad(at(s,x+.1,rail0(s)+6.4),at(s,x+1.9,rail0(s)+6.4),at(s-.55,x+1.9,rail0(s)+7.55),at(s-.55,x+.1,rail0(s)+7.55),0x39536a,'tunnel',1,0)
     else across_(s,u,v,6.45,7.15,0x7896a8)
     for(let x=u;x<=v;x+=(v-u)/5)across_(s+(s===s0?-.03:.03),x-.04,x+.04,6.4,7.2,IRON)
    }
   }
   // a pale well up through the ceiling, narrowing to a skylight (drawn just under the flat ceiling at its foot)
   if(L.well)for(const [k0,k1] of L.well){
    const s0=p.a+len*k0,s1=p.a+len*k1,n=Math.ceil((s1-s0)/4),m=[0,1,2].map(i=>i/2)
    const X=(s,u)=>{const [x0,x1]=walls(s);return (x0+x1)/2+u},top=s=>Math.min(6.9,Math.max(6.25,rowAt(s).kerb-rail0(s)-.3))
    const w=s=>lerp(2.3,1.7,(s-s0)/(s1-s0))
    for(let i=0;i<n;i++){
     const s=lerp(s0,s1,i/n),t=lerp(s0,s1,(i+1)/n)
     const P=(s,u,h)=>at(s,X(s,u),rail0(s)+h)
     // seen from below, the well reads by its shades: bright glass in the middle, paler and darker slopes beside it
     U.quad(P(s,-w(s),5.93),P(s,-.6,5.93),P(t,-.6,5.93),P(t,-w(t),5.93),0xd8cfc6,'tunnel')
     U.quad(P(s,.6,5.93),P(s,w(s),5.93),P(t,w(t),5.93),P(t,.6,5.93),0xeae3db,'tunnel')
     U.quad(P(s,-.6,5.92),P(s,.6,5.92),P(t,.6,5.92),P(t,-.6,5.92),0xf6fbff,'light')
    }
   }
   if(L.edges)for(const sg of [0,1])for(let s=p.a;s<p.b-.1;s+=4){
    const t=Math.min(p.b,s+4),e=p.span(s)[sg],f=p.span(t)[sg],d=e<(p.span(s)[0]+p.span(s)[1])/2?.45:-.45
    for(const o of [0,d*.5])U.quad(at(s,e+d+o,rail0(s)+3.35),at(t,f+d+o,rail0(t)+3.35),at(t,f+d+o,rail0(t)+3.8),at(s,e+d+o,rail0(s)+3.8),L.edges,'platform',1,0)
    U.quad(at(s,e+d,rail0(s)+3.35),at(s,e+d*1.5,rail0(s)+3.35),at(t,f+d*1.5,rail0(t)+3.35),at(t,f+d,rail0(t)+3.35),LAMP,'light')
   }
   if(L.sky){
    const c=data.stops[p.stop].s[0],s0=c-L.sky[0],s1=c+L.sky[1]
    for(let s=s0;s<s1-.1;s+=4){
     const t=Math.min(s1,s+4),A=walls(s),B=walls(t)
     for(const i of [0,1]){const d=i?-.04:.04
      M.quad(at(s,A[i]+d,rail0(s)+1.2),at(t,B[i]+d,rail0(t)+1.2),at(t,B[i]+d,rail0(t)+2.95),at(s,A[i]+d,rail0(s)+2.95),L.band,'platform',1,0)}
    }
    // canopies: a dark roof with a lit underside on dark posts, glass between them
    for(const [m,n] of L.canopies){
     const a=c+m,b=c+n,[u,v]=p.span((a+b)/2),x=(u+v)/2,y=rail0((a+b)/2)+HIGH,w=Math.min(2.2,Math.abs(v-u)/2-.35)
     box(a,b,x-w,x+w,y+2.75,y+3.15,0x2a2c30,'platform')
     for(const k of [-1,1])M.quad(at(a+.3,x+k*w*.6-.06,y+2.74),at(a+.3,x+k*w*.6+.06,y+2.74),at(b-.3,x+k*w*.6+.06,y+2.74),at(b-.3,x+k*w*.6-.06,y+2.74),LAMP,'light',1,-1)
     for(let s=a+.5;s<=b-.4;s+=(b-a-1)/3)box(s-.12,s+.12,x-.12,x+.12,y,y+2.75,0x2a2c30,'platform')
     for(let k=0;k<3;k++){const g=(b-a-1)/3,s=a+.5+k*g;M.quad(at(s+.2,x,y+.25),at(s+g-.2,x,y+.25),at(s+g-.2,x,y+2.3),at(s+.2,x,y+2.3),GLASS,'platform',.8,0)}
    }
   }
   // the entrance buildings over both ends: glass at the ground, a dark canopy round it, a white metal box on top
   for(const [m,n] of L.houses??[]){
    const c=data.stops[p.stop].s[0],a=c+m,b=c+n,[w0,w1]=walls((a+b)/2),x0=w0-.6,x1=w1+.6
    // the foot follows the street, which slopes here, and never shows under the hall's ceiling
    const low=s=>rowAt(s).kerb-.06,g=Math.max(rowAt(a).kerb,rowAt(b).kerb),top=g+3.3
    for(let i=0;i<9;i++){const s=lerp(a+.25,b-.25,i/9),t=lerp(a+.25,b-.25,(i+1)/9);box(s,t,x0+.25,x1-.25,Math.min(low(s),low(t)),top,0x4d6672,'wall')}
    // posts and rails of the glass, and a warm line of lamps under the canopy
    const post=(s,x)=>box(s-.07,s+.07,x-.07,x+.07,low(s),top,0x22252a,'wall')
    for(let i=0;i<=6;i++)for(const x of [x0+.22,x1-.22])post(lerp(a+.25,b-.25,i/6),x)
    for(let i=1;i<6;i++)for(const s of [a+.22,b-.22])post(s,lerp(x0+.25,x1-.25,i/6))
    box(a+.2,b-.2,x0+.2,x1-.2,g+2.5,g+2.62,0x22252a,'wall')
    box(a-1.8,b+1.8,x0-1.8,x1+1.8,top,top+.32,0x24262b,'wall')
    for(const x of [x0-.7,x1+.7])U.quad(at(a-.8,x-.06,top-.01),at(a-.8,x+.06,top-.01),at(b+.8,x+.06,top-.01),at(b+.8,x-.06,top-.01),LAMP,'light')
    box(a,b,x0,x1,top+.32,g+8.4,0xe4e7e9,'wall')
    // joints between the panels, and a louvre on each long side
    for(const [x,d] of [[x0,-.02],[x1,.02]]){
     for(let s=a+3;s<b-1;s+=3)M.quad(at(s-.03,x+d,top+.4),at(s+.03,x+d,top+.4),at(s+.03,x+d,g+8.35),at(s-.03,x+d,g+8.35),0xb3b8bc,'wall',1,0)
     M.quad(at(a+6.2,x+d*1.5,g+5.6),at(a+11.8,x+d*1.5,g+5.6),at(a+11.8,x+d*1.5,g+7.3),at(a+6.2,x+d*1.5,g+7.3),0x9aa0a5,'wall',1,0)
    }
    for(const [s,d] of [[a,-.02],[b,.02]])for(let x=x0+3;x<x1-1;x+=3)M.quad(at(s+d,x-.03,top+.4),at(s+d,x+.03,top+.4),at(s+d,x+.03,g+8.35),at(s+d,x-.03,g+8.35),0xb3b8bc,'wall',1,0)
    box(a,b,x0,x1,g+8.4,g+8.55,0x8d9296,'wall')
    // the station's post beside the door: orange over black
    const s=m<0?a-3.2:b+3.2,u=x1-1
    box(s-.09,s+.09,u-.09,u+.09,rowAt(s).kerb-.2,rowAt(s).kerb+2.6,0x8b9094,'wall');box(s-.16,s+.16,u-.55,u+.55,rowAt(s).kerb+2.6,rowAt(s).kerb+4.1,0x15171a,'wall');box(s-.17,s+.17,u-.56,u+.56,rowAt(s).kerb+4.1,rowAt(s).kerb+4.9,0xe0702a,'wall')
   }
   if(L.daylight){
    // the shaft the daylight comes down, towards one end
    const s0=p.a+12,s1=p.a+40,[x0,x1]=walls(s0),c=(x0+x1)/2
    flatAt(s0,s1,c-3.6,c+3.6,L.roof-.08,L.daylight,'light')
    for(let s=s0;s<=s1;s+=4)flatAt(s-.12,s+.12,c-3.8,c+3.8,L.roof-.11,0xf4f4f0)
    for(const x of [c-3.7,c+3.7])along_(x,s0,s1,L.roof-.7,L.roof-.05,0xdfe6ea)
   }
   if(L.mosaic){
    // high on both walls over the tracks: blocks of lettering as on a fairground bill, no words made up
    const [ink,paper]=L.mosaic
    for(const sg of [-1,1])for(let s=p.a+4,n=0;s<p.b-9;s+=12,n++){
     const x=walls(s+4)[sg<0?0:1]-sg*.05,dark=(n+(sg>0))%2===0,bg=dark?ink:paper,fg=dark?paper:ink
     along_(x,s,s+8.5,4.75,8.6,bg,'platform')
     let h=8.3
     for(const [tall,cells] of [[.75,7],[1.5,4+n%2],[.55,10]]){
      const w=7.7/cells
      for(let k=0;k<cells;k++)if(hash(n+k*7+cells,sg)>.08)along_(x-sg*.02,s+.4+k*w,s+.4+k*w+w*(.55+.3*hash(k,n+cells)),h-tall,h,fg,'platform')
      h-=tall+.28
     }
    }
   }
   if(L.girders)for(let s=p.a+len*.3;s<p.a+len*.7;s+=4.5)girder(s,6,6.75,L.girders)
   if(L.girders)for(const k of [.3,.5,.7]){const [x0,x1]=walls(p.a+len/2),x=lerp(x0,x1,k);for(const d of [-.15,.15])along_(x+d,p.a+len*.3,p.a+len*.7-1,6.75,7.4,shade(L.girders,.78))}
   if(L.beams)for(let s=p.a+2;s<p.b;s+=L.beams)girder(s,L.roof-.75,L.roof-.03,L.beam??0xeeeee9)
   if(L.soffit){
    const s0=p.a+4,s1=p.a+25,ends=[s0,(s0+s1)/2,s1].map(t=>p.span(t).sort((a,b)=>a-b)),x0=Math.max(...ends.map(e=>e[0]))+.55,x1=Math.min(...ends.map(e=>e[1]))-.55,h=L.soffit
    flatAt(s0,s1,x0,x1,h,0x6d6b65)
    for(const s of [s0,s1])across_(s,x0,x1,h,5.95,0xd9d7cf)
    for(const x of [x0,x1]){along_(x,s0,s1,h,5.95,0xc2c0b7);along_(x+(x===x0?-.02:.02),s0,s1,h,h+.22,L.edges??ORANGE)}
    for(const k of [.25,.75])flatAt(s0+.6,s1-.6,lerp(x0,x1,k)-.14,lerp(x0,x1,k)+.14,h-.02,LAMP,'light')
   }
   if(L.glass&&stairs.length){
    // hung over the foot of the first flight, facing both ways along it
    const s=stairs[0]-3.2,[u,v]=p.span(s),x0=Math.min(u,v)+.45,x1=Math.max(u,v)-.45,nx=12,ny=5,w=(x1-x0)/nx,h=2.55/ny
    across_(s,x0-.12,x1+.12,3.28,5.95,0x3c4250,'platform')
    for(const d of [-.03,.03])for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
     const colour=L.glass[Math.floor(hash(i+(d>0)*31,j)*L.glass.length)],y=3.35+j*h,lean=hash(j,i)*.12
     U.quad(at(s+d,x0+i*w+.03,rail0(s)+y+.03),at(s+d,x0+(i+1)*w-.03,rail0(s)+y+.03+lean),at(s+d,x0+(i+1)*w-.03,rail0(s)+y+h-.03),at(s+d,x0+i*w+.03,rail0(s)+y+h-.03-lean),colour,'platform',1,0)
    }
   }
  }
  // how much of a station's light, or the day's, still falls in at s: 1 at the end of the hall, 0 from 24 m on (an estimate)
  const spill=s=>{
   let u=0
   for(const p of platforms)if(p.tube)u=Math.max(u,1-Math.max(p.a-4-s,s-p.b-4,0)/24)
   for(const r of rows)if(!r.cov&&Math.abs(r.s-s)<24)u=Math.max(u,1-Math.abs(r.s-s)/24)
   return u
  }
  /** for all of U from corner n on: metres to the lamps on both walls, above the rail and along the line, and the light without lamps (0: as painted) */
  function lit(n,a,b,xa,xb,rings=null){
   while(U.dim.length<n){U.lay.push(0,0,0,0);U.dim.push(0)}
   const A=at(a.s,0,0),B=at(b.s,0,0),dx=B[0]-A[0],dz=B[2]-A[2],l=Math.hypot(dx,dz),R=at(a.s,1,0),sg=Math.sign((R[0]-A[0])*-dz+(R[2]-A[2])*dx)||1
   const ends=[spill(a.s),spill(b.s)]
   for(let k=n;k<U.p.length/3;k++){
    const px=U.p[k*3]-A[0],pz=U.p[k*3+2]-A[2],u=(px*dx+pz*dz)/l/l,x=sg*(px*-dz+pz*dx)/l,v=clamp(u,0,1)
    U.lay.push(x-lerp(xa[0],xb[0],v)-.1,lerp(xa[1],xb[1],v)-.1-x,U.p[k*3+1]-lerp(a.y,b.y,v),lerp(a.s,b.s,u)*(rings&&k>=rings[0]&&k<rings[1]?-1:1))
    // lamps and rails keep their brightness
    U.dim.push(Math.max(U.c[k*3],U.c[k*3+1],U.c[k*3+2])>.38?0:-(rings?.[2]||0)+(rings?-1:1)*(.38+.62*lerp(ends[0],ends[1],v)))
   }
  }
  function inside_(a,b){
   const from=U.p.length/3
   const q=U.quad,mid=(a.s+b.s)/2,hall=platforms.find(p=>p.tube&&mid>p.a-4&&mid<p.b+4),st=!!hall,look=hall?.look
   // At a transition the box must meet the full width of both rims.
   const walls=r=>r.tubeIn||r.tubeOut?[r.o-3.06,3.06]:[-r.side[0].m,r.side[1].m]
   const xa=walls(a),xb=walls(b),bored=a.tubeOut&&b.tubeIn&&!st
   // Laird approaches and Brentcliffe. Mark only the existing concrete
   // faces. Leave stations, rails, lights and the circular lining alone.
   const cast=L5&&!st&&!bored&&mid>=10096&&mid<11112?[]:null
   const flat=(x0,x1,z0,z1,h,colour,kind)=>q(at(a.s,x0,a.y+h),at(a.s,x1,a.y+h),at(b.s,z1,b.y+h),at(b.s,z0,b.y+h),colour,kind)
   const side=(x,z,y0,y1,colour,kind='tunnel')=>q(at(a.s,x,a.y+y0),at(a.s,x,a.y+y1),at(b.s,z,b.y+y1),at(b.s,z,b.y+y0),colour,kind,1,0)
   // The tracks at the Mount Dennis box entrance differ by 8 mm.
   // Keep the lip below both recessed rails where the street ends.
   if(!bored){
    const y=(covered(a.s-.01)?a.y:Math.min(a.y,a.y1))-.004
    cast?.push([U.p.length/3,4])
    q(at(a.s,xa[0],y),at(a.s,xa[1],y),at(b.s,xb[1],b.y-.004),at(b.s,xb[0],b.y-.004),TFLOOR,'slab')
   }
   for(const t of [0,1]){
    const base=U.p.length/3
    const p=t?a.o:0,r=t?b.o:0,ya=t?a.y1:a.y,yb=t?b.y1:b.y
    const lane=(u,v,h,colour,kind)=>q(at(a.s,p+u,ya+h),at(a.s,p+v,ya+h),at(b.s,r+v,yb+h),at(b.s,r+u,yb+h),colour,kind)
    if(bored)bed5(U,at,a,b,quality,t,t?1:-1)
    else{cast?.push([base,2,t]);lane(-1.3,1.3,.001,TBED,'slab')}
    if(L5&&st&&!bored){
     // Only the existing station lane takes the continuous slab pattern.
     // The normal of this upward quad is already positive. Its four
     // corners are left/right on row a, then right/left on row b.
     while(U.dim.length<base){U.lay.push(0,0,0,0);U.dim.push(0)}
     for(let i=0;i<4;i++){
      const x=i===0||i===3?-1.3:1.3
      U.lay.push(x,-x,x,i<2?a.s:b.s);U.dim.push(13)
     }
    }
    for(const e of [-.7525,.7525]){lane(e-.045,e+.045,.018,RAIL,'rail');lane(e-.11,e+.11,.01,GROOVE,'rail')}
    const w=p+.18*Math.sin(a.s*Math.PI/40),z=r+.18*Math.sin(b.s*Math.PI/40)
    const ha=L5?wireHeight(a.s):WIRE,hb=L5?wireHeight(b.s):WIRE
    if(!bored)q(at(a.s,w,ya+ha),at(a.s,w,ya+ha+.025),at(b.s,z,yb+hb+.025),at(b.s,z,yb+hb),WIREC,'wire',1,0)
    if(bored){
     const cap=U.p.length/3,rings=lining(U,at,a,b,quality,t),d=lampX+.1
     lit(base,{s:a.s,y:ya},{s:b.s,y:yb},[p-d,p+d],[r-d,r+d],rings)
     if(cap<rings[0]){
      // tube5 emits a small projecting lip then a flat fan quad.
      // Keep the lip intact. Use one plane across both openings.
      const row=!a.tubeIn?a:b,[origin,right]=route.axis(row.s)
      for(let k=cap+4;k<rings[0];k+=8)for(let j=k;j<k+4;j++){
       const x=(U.p[j*3]-origin.x)*right.x+(U.p[j*3+2]-origin.z)*right.z-row.o*.5
       U.lay[j*4]=x;U.lay[j*4+1]=-x;U.lay[j*4+2]=U.p[j*3+1]-row.y;U.lay[j*4+3]=row.s
       U.dim[j]=10.85
      }
     }
    }
   }
   if(bored)return
   // the roof, and joints round the bore so that speed shows
   const ring=!st&&Math.floor(a.s/8)!==Math.floor(b.s/8)
   const high=look?.vault||look?.roof
   cast?.push([U.p.length/3,6])
   if(!high)flat(xa[0],xa[1],xb[0],xb[1],5.95,st?look.ceiling??SCEIL:TCEIL,'tunnel')
   else hallRoof(hall,a,b,xa,xb)
   if(ring)q(at(a.s,xa[0],a.y+5.92),at(a.s,xa[1],a.y+5.92),at(a.s+.3,xa[1],a.y+5.92),at(a.s+.3,xa[0],a.y+5.92),0x34342f,'tunnel')
   for(const i of [0,1]){
    const x=xa[i],z=xb[i],inx=i?-.02:.02
    if(look?.band){
     side(x,z,-.05,5.95,Math.floor(a.s/6)&1?0xa09d95:0x9a978f)
     side(x+inx,z+inx,1.2,2.95,look.band);side(x+inx,z+inx,2.95,3,0x8f9296)
     if(Math.floor(a.s/6)!==Math.floor(b.s/6))for(const [u,v] of [[0,1.2],[3,5.95]])q(at(a.s,x+inx,a.y+u),at(a.s,x+inx,a.y+v),at(a.s+.06,x+inx,a.y+v),at(a.s+.06,x+inx,a.y+u),0x7f7c75,'tunnel',1,0)
    }else if(st){
     side(x,z,-.05,.55,BASE);side(x,z,.55,4.5,Math.floor(a.s/6)&1?TILE:0xc4c2b8);side(x,z,4.5,5.95,SCEIL)
     side(x+inx,z+inx,2.45,2.95,ORANGE)
     if(Math.floor(a.s/6)!==Math.floor(b.s/6))q(at(a.s,x+inx,a.y+.55),at(a.s,x+inx,a.y+2.45),at(a.s+.09,x+inx,a.y+2.45),at(a.s+.09,x+inx,a.y+.55),JOINT,'tunnel',1,0)
    }else{
     cast?.push([U.p.length/3,8])
     side(x,z,-.05,5.95,TWALL)
     if(ring)q(at(a.s,x+inx*.6,a.y-.05),at(a.s,x+inx*.6,a.y+5.95),at(a.s+.3,x+inx*.6,a.y+5.95),at(a.s+.3,x+inx*.6,a.y-.05),0x4a4944,'tunnel',1,0)
     side(x+inx,z+inx,1.5,1.68,0x34363a);side(x+inx,z+inx,3.9,3.98,0xb9b6a2)
     const m=Math.ceil(a.s/12)*12
     if(m<b.s)q(at(m-.7,x+inx*2,a.y+4.3),at(m-.7,x+inx*2,a.y+4.55),at(m+.7,x+inx*2,a.y+4.55),at(m+.7,x+inx*2,a.y+4.3),LAMP,'light',1,0)
    }
   }
   if(!st)lit(from,a,b,xa,xb)
   // dim stores the material class above the normal 0.38–1 ambient.
   // The lane is flat at +1 mm so its height slot carries lateral metres.
   if(cast)for(const [first,kind,t] of cast)for(let k=first;k<first+4;k++){
    U.dim[k]+=kind
    if(kind===2){
     const row=U.lay[k*4+3]<mid?a:b
     const [p,r]=route.axis(row.s)
     const x=(U.p[k*3]-p.x)*r.x+(U.p[k*3+2]-p.z)*r.z-(t?row.o:0)
     U.lay[k*4+2]=x
    }
   }
   // two unbroken lines of light down a station's roof
   if(st&&!high)for(const u of [.3,.7]){const x=lerp(xa[0],xa[1],u),z=lerp(xb[0],xb[1],u);flat(x-.18,x+.18,z-.18,z+.18,5.92,LAMP,'light')}
   for(const r of [a,b])if(r.s<.01||r.s>END-.01)q(at(r.s,-r.side[0].m,r.y),at(r.s,r.side[1].m,r.y),at(r.s,r.side[1].m,r.y+6),at(r.s,-r.side[0].m,r.y+6),0x0c0d0e,'end',1,0)
  }
  /** a station's own roof: an arch or a high flat one, closed at each end down to the tunnel's */
  function hallRoof(p,a,b,xa,xb){
   const q=U.quad,L=p.look,N=L.vault?8:4,top=L.vault||L.roof
   const P=(r,x,i,drop=0)=>{const t=Math.PI*i/N,c=(x[0]+x[1])/2,h=(x[1]-x[0])/2
    return L.vault?at(r.s,c-Math.cos(t)*(h-drop),r.y+5.95+Math.sin(t)*(top-5.95-drop)):at(r.s,x[0]+(x[1]-x[0])*i/N,r.y+top-drop)}
   const strip=(i,j,colour,kind,drop=0)=>q(P(a,xa,i,drop),P(a,xa,j,drop),P(b,xb,j,drop),P(b,xb,i,drop),colour,kind,1,0)
   // lighter towards the crown, so that the curve reads with no light falling on it
   for(let i=0;i<N;i++)strip(i,i+1,shade(L.lining??0xb4b2a9,L.vault?.74+.3*Math.sin(Math.PI*(i+.5)/N):1),'tunnel')
   for(const i of L.vault?[2.2,5.8]:[1,3])strip(i-.09,i+.09,LAMP,'light',.04)
   if(!L.vault)for(const k of [0,1])q(at(a.s,xa[k],a.y+5.95),at(a.s,xa[k],a.y+top),at(b.s,xb[k],b.y+top),at(b.s,xb[k],b.y+5.95),k?0xbab8af:0xb2b0a7,'tunnel',1,0)
   // ribs of the lining
   if(L.ribs)for(let s=Math.ceil(a.s/L.ribs)*L.ribs;s<b.s;s+=L.ribs){
    const u=(s-a.s)/(b.s-a.s),r={s,y:lerp(a.y,b.y,u)},x=[lerp(xa[0],xb[0],u),lerp(xa[1],xb[1],u)],w={s:s+.22,y:r.y}
    for(let i=0;i<N;i++)q(P(r,x,i,.03),P(r,x,i+1,.03),P(w,x,i+1,.03),P(w,x,i,.03),0xf1efe8,'tunnel',1,0)
   }
   for(const [r,x,end] of [[a,xa,p.hall[0]],[b,xb,p.hall[1]]])if(Math.abs(r.s-end)<.01)for(let i=0;i<N;i++){
    const u=P(r,x,i),v=P(r,x,i+1),c=(x[0]+x[1])/2,h=(x[1]-x[0])/2
    const x0=L.vault?c-Math.cos(Math.PI*i/N)*h:x[0]+(x[1]-x[0])*i/N,x1=L.vault?c-Math.cos(Math.PI*(i+1)/N)*h:x[0]+(x[1]-x[0])*(i+1)/N
    q(at(r.s,x0,r.y+5.95),at(r.s,x1,r.y+5.95),v,u,0x8c8a83,'tunnel',1,0)
   }
  }
  /** behind a portal the ground closes over the tunnel's mouth, so that it is not a box standing in the air */
  function apron(a,b){
   const top=(r,x)=>{const sd=r.side[x<0?0:1],p=at(r.s,x,0),lid=Math.max(r.y+6.4,r.kerb),u=smooth((Math.abs(x)-sd.m-6)/24);return at(r.s,x,lerp(lid,Math.max(G(p[0],p[2]),r.y-2),u))}
   for(const sg of [-1,1]){
    const i=sg<0?0:1,A=a.side[i],B=b.side[i],d=[0,6,14,22,30,Math.max(52,A.b+48-A.m)]
    for(let m=0;m<d.length;m++){
     const x=r=>m?sg*(r.side[i].m+d[m-1]):0,z=r=>sg*(r.side[i].m+d[m])
     M.quad(top(a,x(a)),top(a,z(a)),top(b,z(b)),top(b,x(b)),GREENS[(m+i)%5],'far')
    }
   }
  }
  let done=0
  for(const [a,b] of c.pairs){
   if(++done%3===0)yield
   const seg=Math.floor(a.s/8)&1
   const tube=HALLS&&a.cov&&b.cov
   const junction=tube&&surface&&surface.mouth.every(Boolean)&&a.s>=surface.a&&b.s<=surface.b
   if(tube){
    inside_(a,b)
    const mid=(a.s+b.s)/2
    // (the cells stop short 60 m in; the lid runs on past that)
    if(!outside(mid)){if(outside(mid,90))apron(a,b);continue}
   }
   // ---- the track's own ground: slab with kerbs, or the floor of a cut or tunnel
   const xa=[Math.min(0,a.o)-SLAB_E,Math.max(0,a.o)+SLAB_E],xb=[Math.min(0,b.o)-SLAB_E,Math.max(0,b.o)+SLAB_E]
   const sunk=!a.street||!b.street,wide=[[-a.side[0].m,a.side[1].m],[-b.side[0].m,b.side[1].m]]
   const fx=sunk?wide[0]:xa,gx=sunk?wide[1]:xb
   // the slab: rail height, from the one track's rail to the other's
   // The two track profiles differ in height on grades. Keep the
   // slab flat through both running rails and their grooves, taking
   // the crossfall between them rather than through a railhead.
   const margin=.7525+.21 // same outside edge as the rubber strips
   const top=(r,x)=>{
    return lerp(r.y,r.y1,r.o?clamp((x*Math.sign(r.o)-margin)/(Math.abs(r.o)-2*margin),0,1):0)-.004
   }
   if(!tube&&lawn(a,b)){
    // Line 5's green track: pale edges, ribbed rubber along the rails, grass between
    const cut=o=>{const l=Math.min(0,o),h=Math.max(0,o),e=.7525,w=.21;return [l-SLAB_E,l-SLAB_E+.32,l-e-w,l-e+w,l+e-w,l+e+w,h-e-w,h-e+w,h+e-w,h+e+w,h+SLAB_E-.32,h+SLAB_E]}
    const u=cut(a.o),v=cut(b.o)
    for(let m=0;m<11;m++)band(M,a,b,u[m],u[m+1],v[m],v[m+1],top,m%10===0?KERBC:m&1?LAWN[Math.floor(hash(Math.floor(a.s/12),m)*3)]:RUBBER,'slab')
   }else if(!tube)for(let m=0;m<3;m++){
    const u=(x,r,i)=>i===0?x[0]:i===3?x[1]:i===1?Math.min(0,r.o)+margin:Math.max(0,r.o)-margin
    band(M,a,b,u(fx,a,m),u(fx,a,m+1),u(gx,b,m),u(gx,b,m+1),top,sunk?FLOORC:SLAB,'slab',seg?1:.94)
   }
   if(a.street&&b.street)for(const i of [0,1]){
    // the kerb face down to the road, pale along its top
    wall(a,b,xa[i],xb[i],a.road-.05,a.y,b.road-.05,b.y,KERBC,'kerb',.8)
    if(a.f<1||b.f<1)band(P,a,b,xa[i],xa[i]+(i?-.18:.18),xb[i],xb[i]+(i?-.18:.18),(r,x)=>top(r,x)+.008,KERBC,'kerb')
   }
   // ---- rails of both tracks, sunk in the slab: a bright head and its groove
   if(!tube)for(const t of [0,1]){
    const p=t?a.o:0,q=t?b.o:0,ya=t?a.y1:a.y,yb=t?b.y1:b.y
    for(const e of [-.7525,.7525]){
     band(P,a,b,p+e-.045,p+e+.045,q+e-.045,q+e+.045,r=>(r===a?ya:yb)+.006,RAIL,'rail')
     const g=e-Math.sign(e)*.085
     band(P,a,b,p+g-.025,p+g+.025,q+g-.025,q+g+.025,r=>(r===a?ya:yb)+.003,GROOVE,'rail')
    }
   }
   // ---- the wire: contact and messenger over each track
   if(!tube)for(const t of [0,1]){
    const p=(t?a.o:0)+.18*Math.sin(a.s*Math.PI/40),q=(t?b.o:0)+.18*Math.sin(b.s*Math.PI/40)
    const ya=(t?a.y1:a.y)+WIRE,yb=(t?b.y1:b.y)+WIRE
    wall(a,b,p,q,ya,ya+.022,yb,yb+.022,WIREC,'wire')
    if(!a.cov&&!b.cov)wall(a,b,p,q,ya+.52,ya+.536,yb+.52,yb+.536,WIREC,'wire')
   }
   // ---- each side of the avenue
   for(const i of [0,1]){
    const sg=i?1:-1,A=a.side[i],B=b.side[i],mid=(a.s+b.s)/2
    const road=r=>r.road,kerb=r=>r.kerb,way=A.way&&B.way
    const X=(sd,d)=>sg*(sd.b+d)
    const strip=(T,d0,d1,h,colour,kind,light)=>band(T,a,b,X(A,d0),X(A,d1),X(B,d0),X(B,d1),h,colour,kind,light)
    const zone=junction||crossings.find(c=>mid>c.a&&mid<c.b)
    const sunkHere=!a.street||!b.street
    // from the slab, or the lip of the cut, to the carriageway
    const e=i?[xa[1],xb[1]]:[xa[0],xb[0]],lip=sunkHere?[sg*A.m,sg*B.m]:e
    if(way){
     const h=sunkHere&&!junction?kerb:road
     band(M,a,b,lip[0],sg*A.a,lip[1],sg*B.a,h,junction?ASPHALT:sunkHere?CONC:a.f>.5?ASPHALT:CONC,sunkHere&&!junction?'walk':'road',.92)
     band(M,a,b,sg*A.a,sg*(A.a+A.b)/2,sg*B.a,sg*(B.a+B.b)/2,road,ASPHALT,'road',seg?1:.97)
     band(M,a,b,sg*(A.a+A.b)/2,sg*A.b,sg*(B.a+B.b)/2,sg*B.b,road,ASPHALT,'road',seg?.97:1)
     // the lips of the carriageway
     if(sunkHere&&!junction&&(a.kerb>a.road||b.kerb>b.road))wall(a,b,sg*A.a,sg*B.a,a.road,a.kerb,b.road,b.kerb,KERBC,'kerb',.8)
     // lines: yellow by the middle, white at the edge, the lanes dashed
     if(!zone){
      const lift=r=>r.road+.012
      band(P,a,b,sg*(A.a+.2),sg*(A.a+.35),sg*(B.a+.2),sg*(B.a+.35),lift,YELLOW,'paint')
      strip(P,-.4,-.25,lift,WHITE,'paint')
      const n=Math.round((A.b-A.a)/LANE)
      for(let l=1;l<n;l++)for(let d=Math.floor(a.s/9)*9;d<b.s;d+=9){
       const u=clamp((d-a.s)/(b.s-a.s),0,1),v=clamp((d+3-a.s)/(b.s-a.s),0,1)
       if(v<=u)continue
       const x=t=>sg*lerp(lerp(A.a,B.a,t),lerp(A.b,B.b,t),l/n),h=t=>lerp(a.road,b.road,t)+.012,s=t=>lerp(a.s,b.s,t)
       P.quad(at(s(u),x(u)-.07,h(u)),at(s(u),x(u)+.07,h(u)),at(s(v),x(v)+.07,h(v)),at(s(v),x(v)-.07,h(v)),WHITE,'paint')
      }
     }
    }else if(!sunkHere)band(M,a,b,e[0],X(A,0),e[1],X(B,0),(r,x)=>Math.abs(x)<r.side[i].m+.3?r.road:r.kerb,GREENS[seg],'ground')
    else band(M,a,b,sg*A.m,X(A,0),sg*B.m,X(B,0),kerb,GREENS[seg],'ground')
    const mouth=mouthAt(mid,i)
    const deck=a.bridge&&b.bridge
    const own=deck&&a.br.avenue===false
    if(own){
     // walkway from the slab to a parapet at the deck's edge
     const x=r=>r.o/2+sg*r.br.deck/2
     band(M,a,b,i?xa[1]:x(a),i?x(a):xa[0],i?xb[1]:x(b),i?x(b):xb[0],r=>r.y-.004,CONC,'walk')
     wall(a,b,x(a),x(b),a.y-1.8,a.y+.95,b.y-1.8,b.y+.95,DECK,'deck')
     wall(a,b,x(a),x(b),a.y+.95,a.y+1.07,b.y+.95,b.y+1.07,COPE,'deck')
    }else if(mouth){
     // the side street's mouth: asphalt right across the verges, at the road's level
     strip(M,0,9,road,ASPHALT,'road')
     if(mouth===surface){
      for(let t=0;t<4;t++){
       const p=(n,d)=>at(lerp(a.s,b.s,n),sg*(lerp(A.b,B.b,n)+d),lerp(a.road,b.road,n)+.018)
       const u=t/4,v=u+.125
       P.quad(p(u,4.6),p(u,6.6),p(v,6.6),p(v,4.6),WHITE,'stripe')
      }
     }
    }else{
     if(way&&(a.kerb>a.road||b.kerb>b.road))wall(a,b,X(A,0),X(B,0),a.road,a.kerb,b.road,b.kerb,KERBC,'kerb',.85)
     const tone=GREENS[Math.floor(hash(Math.floor(a.s/24),i)*5)]
     // Line 5 off the avenue (in a cut, or a ramp): grass, no pavement of its own
     if(L5&&!way&&!deck)strip(M,0,9,kerb,tone,'verge')
     else{
     strip(M,0,.22,kerb,KERBC,'kerb')
     strip(M,.22,VERGE[0],kerb,tone,'verge')
     strip(M,VERGE[0],VERGE[1],kerb,CYCLE,'walk')
     strip(M,VERGE[1],VERGE[2],kerb,tone,'verge')
     strip(M,VERGE[2],VERGE[3],kerb,WALK,'walk',seg?1:.93)
     if(deck){
      strip(M,VERGE[3],7.2,kerb,CONC,'walk')
     }else strip(M,VERGE[3],VERGE[4],kerb,tone,'verge')
     }
    }
    // Retain the verge where the service ramp cuts into the bank.
    if(eastDon&&!i&&mid>=14090&&mid<=14116){
     const x=-A.b-9,z=-B.b-9
     wall(a,b,x,z,H(a,x)-.1,mouth?a.road:a.kerb,H(b,z)-.1,mouth?b.road:b.kerb,DARKW,'bank')
    }
    if(!deck)for(let m=1;m<far.length;m++){
     const q=(r,sd,d)=>at(r.s,sg*(sd.b+d),H(r,sg*(sd.b+d)))
     quad(q(a,A,far[m-1]),q(a,A,far[m]),q(b,B,far[m]),q(b,B,far[m-1]),GREENS[Math.floor(hash(Math.floor(a.s/40)+m,i*7)*5)],'ground')
    }
    // ---- the walls of a cut, and of a tunnel
    if(sunkHere&&!(a.cov&&b.cov)){
     wall(a,b,sg*A.m,sg*B.m,a.y-.05,a.kerb,b.y-.05,b.kerb,seg?WALL:0x928f85,'wall',.9)
     if(cutting&&a.s<cutting.to)cutWall(a,b,sg,A,B)
     if(a.kerb-a.y>.4||b.kerb-b.y>.4){
      wall(a,b,sg*(A.m-.02),sg*(B.m-.02),a.kerb,a.kerb+.18,b.kerb,b.kerb+.18,COPE,'wall')
      for(const h of [.75,1.15])wall(a,b,sg*A.m,sg*B.m,a.kerb+h,a.kerb+h+.06,b.kerb+h,b.kerb+h+.06,IRON,'fence')
      beam(at(a.s,sg*A.m,a.kerb),at(a.s,sg*A.m,a.kerb+1.2),.08,IRON,'fence')
     }
    }
    if(a.cov&&b.cov&&!tube){
     wall(a,b,sg*A.m,sg*B.m,a.y-.05,a.y+5.95,b.y-.05,b.y+5.95,seg?DARKW:0x52514d,'tunnel')
     wall(a,b,sg*(A.m-.03),sg*(B.m-.03),a.y+3.9,a.y+4.02,b.y+3.9,b.y+4.02,0xd8d6c4,'tunnel')
    }
    // ---- the bridge's edges
    if(deck&&!own){
     const x=[X(A,7.2),X(B,7.2)]
     wall(a,b,x[0],x[1],a.y-1.8,a.kerb+.25,b.y-1.8,b.kerb+.25,DECK,'deck')
     for(const h of [.75,1.2])wall(a,b,x[0],x[1],a.kerb+h,a.kerb+h+.09,b.kerb+h,b.kerb+h+.09,IRON,'fence')
     for(const [r,sd] of [[a,A]]){beam(at(r.s,X(sd,7.2),r.kerb),at(r.s,X(sd,7.2),r.kerb+1.25),.12,IRON,'fence')}
    }
   }
   if(a.cov&&b.cov){
    const r=[[-a.side[0].m,a.side[1].m],[-b.side[0].m,b.side[1].m]]
    if(!tube)quad(at(a.s,r[0][0],a.y+5.95),at(a.s,r[0][1],a.y+5.95),at(b.s,r[1][1],b.y+5.95),at(b.s,r[1][0],b.y+5.95),seg?0x3c3c3a:0x343432,'tunnel',1,-1)
    // the ground over it, where the road does not cover it
    if(junction){
     band(M,a,b,r[0][0],r[0][1],r[1][0],r[1][1],x=>x.road,ASPHALT,'road')
     // Crosswalks across Eglinton at the two ends of the opening.
     if(a.s===surface.a||b.s===surface.b){
      const u=a.s+1,v=b.s-1,h=t=>lerp(a.road,b.road,t)+.023
      for(let x=-a.side[0].b+.4;x<a.side[1].b-.6;x+=1.1)
       P.quad(at(u,x,h(.25)),at(u,x+.55,h(.25)),at(v,x+.55,h(.75)),at(v,x,h(.75)),WHITE,'stripe')
     }
    }else band(M,a,b,r[0][0],r[0][1],r[1][0],r[1][1],x=>Math.max(x.kerb,x.y+6.3),GREENS[0],'over')
    // (just outside the unlit wall of a Line 5 tunnel, or the two would flicker)
    for(const sg of [-1,1]){const i=sg<0?0:1,e=tube?.08:0;if(a.y+6.3>a.kerb)wall(a,b,sg*(a.side[i].m+e),sg*(b.side[i].m+e),a.kerb,a.y+6.3,b.kerb,b.y+6.3,WALL,'wall')}
    if(!tube&&Math.floor(a.s/12)!==Math.floor(b.s/12))for(const i of [0,1]){const x=(i?a.side[1].m:-a.side[0].m)*.96;box(a.s,a.s+1.6,x-.12,x+.12,a.y+4.6,a.y+4.75,0xf4f1d8,'light',1.3)}
   }else if(a.cov!==b.cov){
    // the portal: a headwall over the mouth, up past the ground
    const r=a.cov?a:b,x0=-r.side[0].m,x1=r.side[1].m,low=r.y+5.85,high=Math.max(r.y+7,r.kerb+1)
    box(r.s-.35,r.s+.35,x0-1,x1+1,low,high,WALL,'portal')
    box(r.s-.42,r.s+.42,x0-1.1,x1+1.1,high,high+.25,COPE,'portal')
    for(const [u,v] of [[x0-1,x0],[x1,x1+1]])box(r.s-.35,r.s+.35,u,v,r.y-.05,low,WALL,'portal')
   }
   if((a.s<.01||b.s>END-.01)&&!tube){
    const r=a.s<.01?a:b
    // the end of the line: dark, as a tunnel goes on; Line 5's open end at Mount Dennis is the wall of its cut
    const h=L5&&!r.cov?Math.max(r.y+1,r.kerb):r.y+6
    quad(at(r.s,-r.side[0].m,r.y),at(r.s,r.side[1].m,r.y),at(r.s,r.side[1].m,h),at(r.s,-r.side[0].m,h),L5&&!r.cov?WALL:0x0c0d0e,'end',1,0)
   }
   // ---- the deck's underside, its girders and the piers down to the valley floor
   if(a.bridge&&b.bridge){
    const br=a.br,own=br.avenue===false,span=br.s1-br.s0,girder=br.deck===undefined?3:2.6
    const u=(r,i)=>own?r.o/2+(i?1:-1)*br.deck/2:i?r.side[1].b+7.2:-r.side[0].b-7.2
    quad(at(a.s,u(a,0),a.y-1.8),at(a.s,u(a,1),a.y-1.8),at(b.s,u(b,1),b.y-1.8),at(b.s,u(b,0),b.y-1.8),UNDER,'deck',1,-1)
    if(br.deck===undefined){
     for(const x of [-14,-6,4,14])wall(a,b,x,x,a.y-3,a.y-1.8,b.y-3,b.y-1.8,DECK,'deck',.85)
     for(const s of [br.s0+30,br.s0+62,br.s0+94])if(a.s<=s&&b.s>s)for(const x of [-16,-6,5,15])box(s-.8,s+.8,x-1,x+1,a.y-br.drop-1,a.y-3,DECK,'pier')
    }else{
     // girders and piers spaced from the deck's width and the span, the piers moved off what passes below and the water
     const w=u(a,1)-u(a,0),ng=Math.max(2,Math.round(w/9)+1),np=Math.max(1,Math.round(w/11))
     for(let g=0;g<ng;g++){
      const x=r=>lerp(u(r,0)+1.1,u(r,1)-1.1,g/(ng-1))
      wall(a,b,x(a),x(b),a.y-girder,a.y-1.8,b.y-girder,b.y-1.8,DECK,'deck',.85)
     }
     const bays=Math.ceil(span/34)
     for(let n=1;n<bays;n++)for(let j=0;j<np;j++){
      const x=lerp(u(a,0),u(a,1),(j+.5)/np),wide=own?1.6:1
      const clear=s=>{const p=at(s,x,0);return !onUnder(p[0],p[2],2)&&(br.river===null||Math.abs(s-channel(br,x))>br.width/2+1.4)}
      const s=[0,3,-3,6,-6,9,-9].map(d=>br.s0+span*n/bays+d).find(clear)
      if(s!==undefined&&a.s<=s&&b.s>s)box(s-.8,s+.8,x-wide,x+wide,a.y-br.drop-1,a.y-girder,DECK,'pier')
     }
    }
    for(const s of [br.s0,br.s1])if(Math.abs(a.s-s)<.3||Math.abs(b.s-s)<.3){
     const r=Math.abs(a.s-s)<.3?a:b,w=r.side[0].b+9,v=r.side[1].b+9
     // where the approach stands higher than the rail (a cut running on to the bridge), the wall goes up to it
     const land=rowAt(clamp(s+(s===br.s0?-4:4),0,END)).kerb
     if(br.deck!==undefined&&land>r.y+.2)for(const [e,f] of [[-w,Math.min(u(r,0),-r.side[0].m)],[Math.max(u(r,1),r.side[1].m),v]])quad(at(s,e,r.y-.3),at(s,f,r.y-.3),at(s,f,land),at(s,e,land),DECK,'abutment',.9,0)
     quad(at(s,-w,r.y-br.drop-1),at(s,v,r.y-br.drop-1),at(s,v,r.y-.3),at(s,-w,r.y-.3),DECK,'abutment',.9,0)
     // beside the abutment the ground goes down to the floor as a bank
     // (short of anything that passes close behind the abutment)
     const room=Math.min(14,...(br.under??[]).map(q=>Math.abs(q.s-s)-q.width/2-1))
     const foot=s+(s===br.s0?1:-1)*Math.max(2,room)
     for(const sg of [-1,1])for(let m=1;m<far.length;m++){
      const q=d=>sg*(r.side[sg<0?0:1].b+d),top=d=>at(s,q(d),H({...r,bridge:false},q(d))),low=d=>at(foot,q(d),r.y-br.drop-.4)
      quad(top(far[m-1]),top(far[m]),low(far[m]),low(far[m-1]),GREENS[(m+(sg>0?2:0))%5],'ground',.95,1)
     }
    }
    if(br.river!==null&&a.s<=br.river&&b.s>br.river){
     const h=br===bala?.bridge?valleyY+.12:a.y-br.drop+.25,w=br.width/2
     for(let x=-200;x<200;x+=25){const q=(x,d)=>at(channel(br,x)+d,x,h);quad(q(x,-w),q(x+25,-w),q(x+25,w),q(x,w),WATER,'water')
      if(br===bala?.bridge)for(const side of [-1,1]){
       const edge=t=>{const p=q(t,side*(w+4));p[1]=floorAt(p[0],p[2])-.12;return p}
       quad(q(x,side*w),q(x+25,side*w),edge(x+25),edge(x),0x756443,'bank')
      }
     }
    }
   }
  }
  // ---- crossings: walkers' stripes on road and track, stop lines for cars and trams
  yield
  for(const x of crossings){
   const mine=s=>Math.floor(s/CHUNK)===k
   const lines=x.foot?[[(x.a+x.b)/2-1.5,(x.a+x.b)/2+1.5]]:[[x.a+.3,x.a+3],[x.b-3,x.b-.3]]
   for(const [u,v] of lines){
    if(!mine(u))continue
    const r=rowAt(u),lo=r.side[0].way?-r.side[0].b:-r.side[0].m-1,hi=r.side[1].way?r.side[1].b:r.side[1].m+1
    for(let w=lo+.3;w<hi-.5;w+=1.1)P.quad(at(u,w,rowAt(u).y+.014),at(u,w+.55,rowAt(u).y+.014),at(v,w+.55,rowAt(v).y+.014),at(v,w,rowAt(v).y+.014),WHITE,'stripe')
   }
   // over the side street's mouth, in line with the pavement
   for(const i of [0,1]){
    const m=x.mouth[i]
    if(!m||!mine(x.a))continue
    const sg=i?1:-1
    for(let s=m.a+.3;s<m.b-.5;s+=1.1){const r=rowAt(s),e=r.side[i].b;P.quad(at(s,sg*(e+4.6),r.road+.016),at(s,sg*(e+6.6),r.road+.016),at(s+.55,sg*(e+6.6),r.road+.016),at(s+.55,sg*(e+4.6),r.road+.016),WHITE,'stripe')}
   }
   for(const [i,s] of [[1,x.a-1.2],[0,x.b+1.2]]){
    const r=rowAt(s),sd=r.side[i],sg=i?1:-1
    if(mine(s)&&sd.way&&!x.foot)P.quad(at(s-.22,sg*(sd.a+.4),r.road+.015),at(s-.22,sg*(sd.b-.3),r.road+.015),at(s+.22,sg*(sd.b-.3),r.road+.015),at(s+.22,sg*(sd.a+.4),r.road+.015),WHITE,'stopline')
   }
   for(const t of [0,1]){
    const s=clamp(x.stop[t],0,END)
    if(!mine(s))continue
    const r=rowAt(s),o=t?beside(s).o:0,y=rail0(s)+.018
    P.quad(at(s-.18,o-1.15,y),at(s-.18,o+1.15,y),at(s+.18,o+1.15,y),at(s+.18,o-1.15,y),WHITE,'stopline')
   }
  }
  // ---- platforms
  for(const p of c.platforms){
   yield
   if(!L5&&!p.under){
    // the green panels painted across the track beside every platform of Line 6, and a little past its ends
    for(const t of p.dirs)for(let s=Math.max(2,p.a-5),n=0;s<Math.min(END-3,p.b+5);s+=2.2,n++){
     if(inZone(s+.5,1.6))continue
     const o=x=>(t?beside(s).o:0)+x,g=PANEL[Math.floor(hash(n,p.stop*2+t)*3)],y=(r,x)=>rowAt(r)[t?'y1':'y']+.002,v=x=>s+.38*x
     for(const [l,h] of [[-1.36,-.8],[-.64,.64],[.8,1.36]])P.quad(at(v(l),o(l),y(v(l))),at(v(h),o(h),y(v(h))),at(v(h)+1.1,o(h),y(v(h)+1.1)),at(v(l)+1.1,o(l),y(v(l)+1.1)),g,'paint')
    }
    // a low railing between the tracks where two platforms face each other
    const q=!p.island&&!p.d&&platforms.find(q=>q.stop===p.stop&&q!==p),lo=q?Math.max(p.a,q.a)+1:0,hi=q?Math.min(p.b,q.b)-1:0
    if(hi-lo>12&&Math.abs(beside((lo+hi)/2).o)>3.3)for(let s=lo;s<hi-.1;s+=2){
     const e=Math.min(hi,s+2),x=beside(s).o/2,z=beside(e).o/2,y=rail0(s),w=rail0(e)
     beam(at(s,x,y-.02),at(s,x,y+.95),.06,POLE,'railing')
     for(const h of [.42,.92])beam(at(s,x,y+h),at(e,z,w+h),.05,POLE,'railing')
    }
   }
   quad=p.tube?U.quad:M.quad
   const list=[p.a,p.b,p.ramp>0?p.b-p.len:p.a+p.len]
   for(let s=Math.ceil(p.a/4)*4;s<p.b;s+=4)list.push(s)
   list.sort((x,y)=>x-y)
   for(let i=1;i<list.length;i++){
    const s=list[i-1],t=list[i]
    if(t-s<.02)continue
    const a=rowAt(s),ya=rail0(s),yb=rail0(t),ha=ya+p.top(s),hb=yb+p.top(t),[u,v]=p.span(s),[w,z]=p.span(t)
    const Q=(x0,y0,x1,y1,z1,w1,z0,w0,colour,kind,light,face)=>quad(at(s,x0,y0),at(s,x1,y1),at(t,z1,w1),at(t,z0,w0),colour,kind,light,face)
    Q(u,ha,v,ha,z,hb,w,hb,p.look?.tile??WALK,'platform',1,1)
    Q(u,ya-.05,u,ha,w,hb,w,yb-.05,COPE,'platform',.75,0)
    Q(v,ya-.2,v,ha,z,hb,z,yb-.2,CONC,'platform',.85,0)
    // the tactile strip along each edge by a track
    for(const [e,f,d] of p.island?[[u,w,1],[v,z,-1]]:[[u,w,p.sg]])quad(at(s,e+d*.05,ha+.012),at(s,e+d*.5,ha+.012),at(t,f+d*.5,hb+.012),at(t,f+d*.05,hb+.012),TACT,'platform')
    if(!p.island){
     const x=v-p.sg*.12,y=z-p.sg*.12
     // towards the road: Line 5 has glass between steel posts, Line 6 a low concrete wall with frosted glass on it
     const pane=(d,h0,h1,colour,light)=>quad(at(s,x+d,ha+h0),at(s,x+d,ha+h1),at(t,y+d,hb+h1),at(t,y+d,hb+h0),colour,'platform',light,0)
     if(!L5){for(const d of [-.07,.07])pane(d,-.05,.8,CONC,.92);quad(at(s,x-.07,ha+.8),at(s,x+.07,ha+.8),at(t,y+.07,hb+.8),at(t,y-.07,hb+.8),CONC,'platform')}
     pane(0,L5?.12:.84,L5?1.04:1.3,L5?0xb9cad0:0xb4c6bb,.95);pane(0,L5?1.04:1.3,L5?1.11:1.36,IRON,1)
     beam(at(s,x,ha+(L5?0:.8)),at(s,x,ha+(L5?1.11:1.36)),.07,IRON,'platform')
    }
   }
   // Line 5's platforms end in a face; underground they have benches, not a shelter
   if(L5||p.tube)for(const s of [p.a,p.b]){const [u,v]=p.span(s),y=rail0(s);quad(at(s,u,y-.05),at(s,v,y-.05),at(s,v,y+p.top(s)),at(s,u,y+p.top(s)),CONC,'platform',.8,0)}
   for(const f of p.furniture){
    yield
    const s=f.s,[u,v]=p.span(s),x=(u+v)/2,y=rail0(s)+HIGH
    if(f.kind==='bench'){
     box(s-1.2,s+1.2,x-.3,x+.3,y+.42,y+.52,WOOD,'platform')
     box(s-1.2,s+1.2,x-.05,x+.05,y+.52,y+.95,WOOD,'platform')
     for(const d of [-1,1])box(s+d-.05,s+d+.05,x-.22,x+.22,y,y+.42,IRON,'platform')
    }else if(f.kind==='column'){
     if(p.canopy)box(s-.12,s+.12,x-.12,x+.12,y,y+3.3,IRON,'platform')
     else{const top_=rail0(s)+5.95;box(s-.25,s+.25,x-.25,x+.25,y,top_,0xb9b7ad,'platform');box(s-.27,s+.27,x-.27,x+.27,y,y+1.1,ORANGE,'platform');box(s-.34,s+.34,x-.34,x+.34,top_-.22,top_,BASE,'platform')}
    }else{
     // stairs and escalator rising up the line through the roof: the flight, a stripe a step, solid sides, a dark well above
     const s0=s-4.5,s1=s+4.5,h=f.w/2,top_=rail0(s)+5.95,up=v=>lerp(y,top_,(v-s0)/9)
     const flight=(a,b,x0,x1,lift,colour)=>quad(at(a,x0,up(a)+lift),at(a,x1,up(a)+lift),at(b,x1,up(b)+lift),at(b,x0,up(b)+lift),colour,'platform',1,0)
     flight(s0,s1,x-h,x+h,0,0x75756f)
     for(let k=0;k<16;k++)flight(s0+k*9/16,s0+k*9/16+.18,x-h+.12,x+h-.12,.015,0xd4d2c8)
     flight(s0,s1,x-.04,x+.04,.03,IRON)
     for(const e of [-h,h]){
      quad(at(s0,x+e,y),at(s1,x+e,y),at(s1,x+e,top_),at(s0,x+e,y+.02),0x8d8f8c,'platform',.9,0)
      quad(at(s0,x+e,y+.85),at(s1,x+e,top_-.05),at(s1,x+e,top_),at(s0,x+e,y+1),IRON,'platform',1,0)
     }
     quad(at(s1,x-h,y),at(s1,x+h,y),at(s1,x+h,top_),at(s1,x-h,top_),0x80827f,'platform',.9,0)
     quad(at(s1-4,x-h-.2,top_-.02),at(s1-4,x+h+.2,top_-.02),at(s1+.4,x+h+.2,top_-.02),at(s1+.4,x-h-.2,top_-.02),0x2e2f2c,'platform',1,0)
    }
   }
   if(p.canopy){
    const [s0,s1]=p.shelter
    for(let s=s0;s<s1;s+=4){
     const t=Math.min(s1,s+4),[u,v]=p.span(s),x=(u+v)/2,w=Math.min(2.6,Math.abs(v-u)/2-.9)
     const roof=(h,colour,face)=>quad(at(s,x-w,rail0(s)+h),at(s,x+w,rail0(s)+h),at(t,x+w,rail0(t)+h),at(t,x-w,rail0(t)+h),colour,'platform',1,face)
     roof(HIGH+3.3,0xf2f0e6,-1);roof(HIGH+3.45,IRON,1)      // pale under: it is lit from below only by the sky's bounce
     for(const e of [-w,w])quad(at(s,x+e,rail0(s)+HIGH+3.25),at(s,x+e,rail0(s)+HIGH+3.45),at(t,x+e,rail0(t)+HIGH+3.45),at(t,x+e,rail0(t)+HIGH+3.25),ORANGE,'platform',1,0)
    }
    continue
   }
   if(p.tube){
    ownThings(p)
    // framed posters and a line map, across the tracks, between the names
    for(let s=p.a+21.5,n=0;s<p.b-8;s+=25,n++)for(const sg of [-1,1]){
     const r=rowAt(s),x=sg*(r.side[sg<0?0:1].m-.04),y=rail0(s),map=(n+(sg>0))%2===0
     const card=(w,y0,y1,inset,colour,ds=0)=>quad(at(s+ds-w/2,x-sg*inset,y+y0),at(s+ds+w/2,x-sg*inset,y+y0),at(s+ds+w/2,x-sg*inset,y+y1),at(s+ds-w/2,x-sg*inset,y+y1),colour,'platform',1,0)
     card(map?2.4:1.3,.72,2.32,0,0x2b2d30)
     card(map?2.25:1.15,.8,2.24,.01,map?0xf1efe6:[0x2f6d8c,0xb8552f,0x4d7a45][n%3])
     if(map){
      card(1.9,1.48,1.56,.02,ORANGE);card(.07,1,2.05,.02,0x2e8b57,-.45);card(.07,1.1,1.95,.02,0xd9b23c,.5)
      for(let k=0;k<9;k++)card(.08,1.46,1.58,.03,0x33363a,-.9+k*.225)
     }else{card(.85,1.75,2.05,.02,0xf1efe6);card(.6,1.15,1.55,.02,0xe8d9a0)}
    }
    continue
   }
   furnish(p,{at,rail:rail0,high:HIGH,M,U},L5)
  }
  // ---- posts of the name signs
  for(const v of c.signs)if(v.face&&!v.wall&&!v.hung&&!v.marker){
   quad=platforms.some(p=>p.tube&&p.stop===v.stop)?U.quad:M.quad
   const [a,b,,e]=v.p,y=rail0(v.s)+HIGH
   for(const u of [.12,.88]){const x=lerp(a[0],b[0],u)-v.n[0]*.04,z=lerp(a[2],b[2],u)-v.n[2]*.04;beam([x,y,z],[x,a[1],z],.06,IRON,'sign')}
   beam([a[0]-v.n[0]*.04,e[1]+.03,a[2]-v.n[2]*.04],[b[0]-v.n[0]*.04,e[1]+.03,b[2]-v.n[2]*.04],.05,IRON,'sign')
  }
  quad=M.quad
  // ---- what passes below the bridges, on the valley floor
  for(const v of c.unders){
   yield
   const [ux,uz]=v.u,wx=-uz,wz=ux,n=Math.ceil(v.half/3)
   if(v.bridge===eastDon&&v.kind==='road'){
    // OSM service way 1417951123 and the adjoining Kitchen Sink path
    // (1430883750). Rounded scene offsets, with a flared avenue entrance.
    const lane=(points,col)=>{
     const edges=points.map(([s,x,w],i)=>{
      const [a,u]=points[Math.max(0,i-1)],[b,v]=points[Math.min(i+1,points.length-1)]
      const len=Math.hypot(b-a,v-u),ds=(u-v)/len,dx=(b-a)/len
      const y=rise(s)+.055
      return [-1,1].map(side=>{
       const end=s===14108,t=s+side*w*(end?-1:ds)
       const off=end?-rowAt(t).side[0].b-9:x+side*w*dx
       const top=at(t,off,end?rowAt(t).road:y)
       const foot=at(t+side*ds*2.5,off+side*dx*2.5,0)
       foot[1]=end?top[1]-.1:floorAt(foot[0],foot[2])-.2
       return [top,foot]
      })
     })
     for(let i=1;i<edges.length;i++){
      const a=edges[i-1],b=edges[i]
      M.quad(a[0][0],b[0][0],b[1][0],a[1][0],col,'service')
      for(const j of [0,1])M.quad(a[j][0],b[j][0],b[j][1],a[j][1],0x766954,'bank')
     }
    }
    lane([[14000,17,2.4],[14005,9,2.4],[14025,-20,2.4],[14034,-30,2.4],[14043,-40,2.4],[14052,-46,2.4],[14060,-47,2.4],[14067,-45,2.4],[14077,-45,2.4],[14086,-41,2.4],[14095,-35,2.4],[14102,-28,2.6],[14108,-23.6,4]],SIDE)
    lane([[14005,9,.9],[14010,18,.9],[14014,26,.9],[14013,35,.9],[14020,44,.9],[14019,53,.9],[14016,60,.9],[14010,76,.9]],0x977956)
    continue
   }
   if(v===bala){
    // A continuous shallow grade, with embankments down to the valley
    // floor. Following each terrain sample made the rail climb 11 m.
    const q=(t,w,h)=>{const x=v.c[0]+ux*t+wx*w,z=v.c[2]+uz*t+wz*w
     return [x,h==null?floorAt(x,z)-.15:valleyY+.65-.003*t+h,z]}
    const strip=(a,b,l,r,h,k,col,T=M)=>T.quad(q(a,l,h),q(b,l,h),q(b,r,k),q(a,r,k),col,'under')
    for(let i=-n;i<n;i++){
     const a=v.half*i/n,b=v.half*(i+1)/n
     strip(a,b,-2.75,2.75,0,0,0x55504a)
     for(const side of [-1,1]){
      strip(a,b,side*2.75,side*5.5,0,null,0x655e51)
      const w=side*.75
      strip(a,b,w-.055,w+.055,.14,.14,RAIL,P)
     }
    }
    for(let t=-v.half+.32;t<v.half;t+=.67)strip(t-.11,t+.11,-1.26,1.26,.055,.055,0x40372f)
    continue
   }
   // over the water it is carried across, not laid in it
   const b=v.bridge,wet=(x,z)=>{if(b.river===null)return -1e9;const l=locate(x,z,8);return l&&Math.abs(l.s-channel(b,l.x))<b.width/2+4?rail0(b.river)-b.drop+.2:-1e9}
   const q=(t,w,lift)=>{const x=v.c[0]+ux*t+wx*w,z=v.c[2]+uz*t+wz*w;return [x,Math.max(floorAt(x,z),wet(x,z))+lift,z]}
   const run=(w0,w1,lift,colour,kind,T=M)=>{for(let i=-n;i<n;i++){const a=v.half*i/n,b=v.half*(i+1)/n;T.quad(q(a,w0,lift),q(b,w0,lift),q(b,w1,lift),q(a,w1,lift),colour,kind)}}
   const W=v.width/2
   run(-W,W,v.kind==='road'?.32:.3,v.kind==='rail'?0x55504a:v.kind==='foot'?WALK:SIDE,'under')
   if(v.kind==='rail')for(const w of [-.75,.75])run(w-.06,w+.06,.42,RAIL,'under',P)
   else if(v.kind==='road')run(-.08,.08,.37,YELLOW,'under',P)
  }
  yield
  // ---- poles: wire, road signals, tram signals
  for(const p of c.poles){
   if(p.kind==='wire'){
    if(!L5){
     // Line 6: a round pole, level arms, and braces that rise from the pole to them
     round(p.s,p.x,p.y-.2,p.y+7,.15,POLE)
     beam(at(p.s,p.x,p.y-.2),at(p.s,p.x,p.y+.05),.5,CONC,'pole')
     for(const y of [5.55,6.2])round(p.s,p.x,p.y+y-.09,p.y+y+.09,.19,POLE)
     for(const x of p.tracks){
      const w=x+.18*Math.sin(p.s*Math.PI/40),d=Math.sign(w-p.x),y=p.y
      beam(at(p.s,p.x,y+6.2),at(p.s,w+d*.3,y+6.2),.07,POLE,'arm')
      beam(at(p.s,p.x,y+5.55),at(p.s,lerp(p.x,w,.8),y+6.17),.055,POLE,'arm')
      beam(at(p.s,lerp(p.x,w,.38),y+5.79),at(p.s,w+d*.12,y+5.68),.04,IRON,'arm')
      beam(at(p.s,w,y+6.2),at(p.s,w,y+WIRE+.53),.03,IRON,'arm');beam(at(p.s,w,y+5.69),at(p.s,w,y+WIRE),.03,IRON,'arm')
     }
     continue
    }
    const base=at(p.s,p.x,p.y-.2),top_=at(p.s,p.x,p.y+6.7)
    beam(base,top_,.24,POLE,'pole')
    for(const x of p.tracks){
     const w=x+.18*Math.sin(p.s*Math.PI/40)
     beam(at(p.s,p.x,p.y+6.15),at(p.s,w,p.y+6.05),.07,POLE,'arm')
     beam(at(p.s,p.x,p.y+6.65),at(p.s,w,p.y+6.08),.04,IRON,'arm')
     beam(at(p.s,w,p.y+6.05),at(p.s,w,p.y+WIRE),.035,IRON,'arm')
    }
   }else if(p.kind==='signal'){
    beam(at(p.s,p.x,p.y-.1),at(p.s,p.x,p.h),.22,POLE,'pole')
    beam(at(p.s,p.x,p.h-.1),at(p.s,p.arm,p.h-.1),.12,POLE,'arm')
    beam(at(p.s,p.arm,p.h-.1),at(p.s,p.arm,p.h-.4),.06,POLE,'arm')
   }else beam(at(p.s,p.x,p.y-.05),at(p.s,p.x,p.h),.14,POLE,'pole')
  }
  // the heads' black boxes; the lenses are drawn apart, so that they can change
  for(const l of c.lamps)if(l.aspect==='amber'||l.aspect==='caution'){
   const n=l.n,p=[l.p[0]-n[0]*.19,l.p[1],l.p[2]-n[2]*.19],rx=n[2],rz=-n[0],tram=l.kind==='tram',w=tram?.2:.2
   const v=(a,b,d)=>[p[0]+rx*a*w+n[0]*d,p[1]+b*.52,p[2]+rz*a*w+n[2]*d]
   for(const d of [-.14,.14])quad(v(-1,-1,d),v(1,-1,d),v(1,1,d),v(-1,1,d),tram?BLACK:0x1d1e1c,'head',1,0)
   for(const a of [-1,1])quad(v(a,-1,-.14),v(a,-1,.14),v(a,1,.14),v(a,1,-.14),BLACK,'head',1,0)
   for(const b of [-1,1])quad(v(-1,b,-.14),v(1,b,-.14),v(1,b,.14),v(-1,b,.14),BLACK,'head',1,0)
  }
  // ---- what crosses above: deck, parapets, piers clear of the road, and the bank it comes in on
  for(const v of c.overs){
   yield
   const [ux,uz]=v.u,wx=-uz,wz=ux,W=v.width/2,y0=v.under,y1=y0+v.thick
   const q=(t,w,y)=>[v.c[0]+ux*t+wx*w,y,v.c[2]+uz*t+wz*w]
   const h=v.half,n=Math.ceil(h/6)
   for(let i=-n;i<n;i++){
    const a=h*i/n,b=h*(i+1)/n
    quad(q(a,-W,y0),q(b,-W,y0),q(b,W,y0),q(a,W,y0),UNDER,'over',1,-1)
    quad(q(a,-W,y1),q(b,-W,y1),q(b,W,y1),q(a,W,y1),v.kind==='highway'?ASPHALT:v.kind==='rail'?0x55504a:CONC,'over')
    for(const w of [-W,W]){
     quad(q(a,w,y0),q(b,w,y0),q(b,w,y1),q(a,w,y1),v.kind==='rail'?0x4c5356:DECK,'over',w>0?1:.8,0)
     if(v.kind==='highway')quad(q(a,w,y1),q(b,w,y1),q(b,w,y1+.9),q(a,w,y1+.9),COPE,'over',.95,0)
     else{quad(q(a,w,y1+1),q(b,w,y1+1),q(b,w,y1+1.1),q(a,w,y1+1.1),IRON,'over',1,0);beam(q(a,w,y1),q(a,w,y1+1.1),.1,IRON,'over')}
    }
    if(v.kind==='rail')for(const w of [-.75,.75])quad(q(a,w-.05,y1+.15),q(b,w-.05,y1+.15),q(b,w+.05,y1+.15),q(a,w+.05,y1+.15),RAIL,'over')
   }
   const floor=rail0(v.s)-.4
   for(const e of [-1,1]){
    // piers beyond the pavements
    const t=e*(h-3.2)
    for(const w of [-W+1,0,W-1])if(w||v.width>12)beam(q(t,w,floor),q(t,w,y0+.02),v.kind==='foot'?.4:1.1,DECK,'pier')
    beam(q(t,-W,y0-.45),q(t,W,y0-.45),.9,COPE,'over')
    // the bank behind the abutment
    const far=e*(h+(v.kind==='foot'?10:22))
    if(v.kind==='foot'){quad(q(e*h,-W,y1),q(e*h,W,y1),q(far,W,floor+.5),q(far,-W,floor+.5),CONC,'over');continue}
    quad(q(e*h,-W,floor),q(e*h,W,floor),q(e*h,W,y1),q(e*h,-W,y1),DECK,'abutment',.85,0)
    quad(q(e*h,-W,y1),q(e*h,W,y1),q(far,W,floor),q(far,-W,floor),v.kind==='rail'?0x55504a:ASPHALT,'bank')
    for(const w of [-1,1])quad(q(e*h,w*W,y1),q(far,w*W,floor),q(far,w*(W+9),floor-.2),q(e*h,w*(W+9),floor-.2),EARTH,'bank',.9,1)
    for(const w of [-1,1])quad(q(e*h,w*W,y1),q(e*h,w*(W+9),floor-.2),q(e*h,w*W,floor),q(e*h,w*W,floor),EARTH,'bank',.8,1)
   }
  }
  for(const v of c.lots){
   yield
   const k=v.sg<0?0:1,n=Math.ceil((v.s1-v.s0)/8),x=(s,d)=>{const r=rowAt(s);return at(s,v.sg*d,H(r,v.sg*d)+.07)}
   for(let i=0;i<n;i++){
    const a=v.s0+(v.s1-v.s0)*i/n,b=v.s0+(v.s1-v.s0)*(i+1)/n,m=(a+b)/2
    if(covered(m)||rowAt(m).bridge||mouthAt(m,k,2)||inZone(m,4))continue
    const e=s=>rowAt(s).side[k].b,cuts=s=>[e(s)+9.5,e(s)+16,e(s)+26,e(s)+40].map(d=>Math.min(d,v.near)).concat(v.near)
    const p=cuts(a),q=cuts(b)
    for(let j=1;j<p.length;j++)if(p[j]-p[j-1]>.1||q[j]-q[j-1]>.1)quad(x(a,p[j-1]),x(a,p[j]),x(b,q[j]),x(b,q[j-1]),LOT,'lot')
    if(v.near-p[0]>8)for(let s=a;s<b;s+=2.7)P.quad(x(s,v.near-6),x(s+.12,v.near-6),x(s+.12,v.near-1),x(s,v.near-1),WHITE,'paint')
   }
  }
  if(paved)yield*paved.build(k,V=>M.tri(...V,LOT,'lot'))
  park?.build(k*CHUNK,(k+1)*CHUNK,(a,b,d,e,colour,kind,light,face)=>M.quad(a,b,d,e,colour,kind,light,face))
  green?.build(k,(a,b,d,e,colour,kind,light,top)=>M.quad(a,b,d,e,colour,kind,light,top?1:0))
  // ---- the other streets and ramps, from the avenue's edge outward
  done=0
  for(const [road,u,v,i] of c.roads){
   if(++done%8===0)yield
   const dx=v.x-u.x,dz=v.z-u.z,l=Math.hypot(dx,dz)
   if(l<.05)continue
   const nx=-dz/l,nz=dx/l,w=road.w/2
   const ra=rowAt(Math.max(0,u.s)),rb=rowAt(Math.max(0,v.s))
   if(L5&&!outside(ra.s,60))continue      // over the long tunnels there is no street
   const edge=(q,r)=>r.side[q.off<0?0:1].b
   let da=Math.abs(u.off)-edge(u,ra),db=Math.abs(v.off)-edge(v,rb)
   if(u.beyond)da=99
   if(v.beyond)db=99
   if(da<=0&&db<=0)continue
   const from=(lim,d0,d1)=>d0>=lim?[0,1]:d1>=lim?null:null
   /** the part of this piece farther than lim from the avenue, as two points */
   const part=lim=>{
    if(da<lim&&db<lim)return null
    const t=da<lim?(lim-da)/(db-da):0,e=db<lim?(da-lim)/(da-db):1
    return [t,e]
   }
   const height=(q,r)=>{
    const d=Math.abs(q.off)-edge(q,r)
    const g=terrain(q.x,q.z,r.s,r.y)
    // A flush join at the kerb, then follow the actual verge mesh.
    // Raw ground alone buries both divided approaches behind the footway.
    if(surface&&road.kind==='secondary'&&Math.abs(q.s-12528)<50&&d<48){
     const span=Math.abs(v.s-u.s)/l*w
     // Interpolate the drawn strips, including the coarse outer slope.
     const verge=offset=>{
      const dist=d+offset,sg=Math.sign(q.off)
      const y=t=>H(r,sg*(edge(q,r)+t))
      for(let n=1;n<far.length;n++){
       const a=far[n-1],b=far[n]
       if(dist<=b)return lerp(y(a),y(b),clamp((dist-a)/(b-a),0,1))
      }
      return y(dist)
     }
     const top=Math.max(verge(0),verge(-span),verge(span))+.1
     return lerp(r.road,top,smooth(clamp(d/8,0,1)))
    }
    if(road.bridge&&Math.abs(q.off)<70)return r.road
    if(L5&&!outside(r.s))return Math.max(g,r.y+6.4)+.1
    // a street near one of Line 5's bridges stays on the floor under it, it does not climb to the deck
    if(L5&&bridgeAt(q.s,8)&&Math.abs(q.off)<70)return floorAt(q.x,q.z)+.35
    return q.beyond?g+.1:lerp(r.road,g+.1,smooth((d-9)/24))
   }
   const ha=height(u,ra),hb=height(v,rb)
   const entry=surface&&Math.abs(u.s-12528)<50&&road.kind==='secondary'
   const Q=(t,o,lift)=>{
    const y=lerp(ha,hb,t)+lift
    // Start the grade just beyond the painted crosswalk.
    const h=entry?lerp(lerp(ra.road,rb.road,t)+.006,y,clamp((lerp(da,db,t)-7.2)/2,0,1)):y
    return [u.x+dx*t+nx*o,h,u.z+dz*t+nz*o]
   }
   const strip=(T,lim,o0,o1,lift,colour,kind,light=1)=>{const p=part(lim);if(p)T.quad(Q(p[0],o0,lift),Q(p[0],o1,lift),Q(p[1],o1,lift),Q(p[1],o0,lift),colour,kind,light)}
   strip(M,entry?7.2:0,-w,w,.02+(road.w%1)*.03,SIDE,'side')
   if(road.kind!=='service'&&road.kind!=='motorway_link'){
    strip(P,entry?8:1,-.08,.08,.075,YELLOW,'paint')
    for(const s of [-1,1])strip(M,entry?9:6.6,s*(w+1.2),s*(w+3),.09,WALK,'sidewalk')
   }else for(const s of [-1,1])strip(P,1,s*(w-.45),s*(w-.3),.075,WHITE,'paint')
   if(road.bridge&&(ha-terrain(u.x,u.z,ra.s,ra.y)>2)){
    for(const s of [-w,w]){const p=part(7.2);if(!p)continue
     quad(Q(p[0],s,-1.6),Q(p[0],s,.3),Q(p[1],s,.3),Q(p[1],s,-1.6),DECK,'deck',1,0);quad(Q(p[0],s,1),Q(p[0],s,1.1),Q(p[1],s,1.1),Q(p[1],s,1),IRON,'fence',1,0)}
    const p=part(7.2);if(p)quad(Q(p[0],-w,-1.6),Q(p[0],w,-1.6),Q(p[1],w,-1.6),Q(p[1],-w,-1.6),UNDER,'deck',1,-1)
   }
  }
  // ---- the ground farther out
  done=0
  for(const [i,j] of c.cells){
   if(++done%24===0)yield
   const P_=(a,b)=>[a*C,corner(a,b).y-.3,-b*C]
   quad(P_(i,j),P_(i+1,j),P_(i+1,j+1),P_(i,j+1),GREENS[Math.floor(hash(i*.37,j*.61)*5)],'far')
  }
  // one colour and a little low, so that where two overlap nothing shows
  for(const to of c.skirts){
   const [a,b,d,e]=to.map(([q,u,v])=>[(q[0]+u)*C,corner(...q).y-.55-hash(...q)*.2,-(q[1]+v)*C])
   quad(a,b,d,e,GREENS[0],'far')
  }
  return U.empty?{solid:M,paint:P}:{solid:M,paint:P,inner:U}
 }
 return {bores,paved,green,lotlamps,bridges,unders,outside,floorAt,rows,rowAt,at,locate,beside,H,G,terrain,covered,crossings,platforms,platformAt,poles,signals,lamps,signs,trees,lights,overs,roads,buildings,chunks,corner,inside,build,state,set,lit,mouthAt,route,other,END}
}

// measuring a whole street takes a while: the menu does it ahead, a step at a time, so that Start does not wait for it
const made=new WeakMap()
export function prepare(data,out,step=0){
 let m=made.get(out)
 if(!m)made.set(out,m=model(data,out))
 if(step&&m.paved&&!m.paved.kept){const r=m.paved.rows();m.paved.rows=()=>r;m.paved.kept=true}
 return m
}

// ---------------------------------------------------------------- drawing
/** For faces seen from both sides: the shift that keeps a face out of its own shadow always goes toward the sun, or half of them get stripes */
function sunward(T,mat){
 const first=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.onBeforeCompile=(s,r)=>{first.call(mat,s,r);s.vertexShader=s.vertexShader.replace('#include <shadowmap_vertex>',T.ShaderChunk.shadowmap_vertex.replace(/(vec3 shadowWorldNormal = [^;]*;)/,`$1\n#if NUM_DIR_LIGHT_SHADOWS>0\n{mat4 M=directionalShadowMatrix[0];if(dot(shadowWorldNormal,vec3(M[0][2],M[1][2],M[2][2]))>0.)shadowWorldNormal=-shadowWorldNormal;}\n#endif`))}
 mat.customProgramCacheKey=()=>key+'sunward'
 return mat
}
/** lib: {MB, addBuilding, buildMat, snowy, canvasTex, TREES, treeMat, leafMat} from the game; T: three.
 *  Returns {update(forward), set(crossing,state), model, stats}; chunks are built a slice at a time and freed behind */
export function streetScene(T,lib,scene,camera,data,out,signal){
 const W=prepare(data,out)
 const solid=sunward(T,lib.snowy(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),.75,'street'))
 if(detail())surface(solid)
 const paint=sunward(T,lib.snowy(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),.45,'streetpaint'))
 const metal=lib.snowy(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),.5,'streetlamp')
 const lens=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,fog:false})
 const under=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})      // Line 5 underground
 // Caledonia's skylight, the only blue this pale in there (daylight in looks5.js), takes the sky's colour as it gets dark
 // and each lamp in the tunnels lights the walls round it (lit(), above); in a mesh without lamps lay and dim read as 0
 const eyeS={value:0}   // how far along the line the eye is
 const liningMap=out.outdoors?precast(T,scene.userData.quality===2):null
 under.onBeforeCompile=s=>{
  s.uniforms.uCast={value:liningMap}
  s.vertexShader='attribute vec4 lay;attribute float dim;varying vec4 vLay;varying float vDim;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLay=lay;vDim=dim;')
  const high=scene.userData.quality>1
  // Negative dim stores the track (-2 or -4) and ambient intensity.
  // Negative chainage marks the curved lining alone. No extra mesh.
  // The same stain, paired plates and clips cross the tube/box join.
  const slab=`   float grain=texture2D(uCast,vec2(x*.127+y*.16,z/14.)).r;
   diffuseColor.rgb*=.77+.36*grain;
   if(y>-.001&&y<.003&&abs(x)<.58){
    float pat=.5+.25*sin(z*1.63+4.*x)+.25*sin(z*3.3-5.*x);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.45,.414,.36),pat*.64);
   }
   // Paired plates and steel clips at two-thirds of a metre. Draw the
   // pattern on the slab to avoid thousands of subpixel triangles.
   float rx=abs(abs(x)-.7525);
   if(abs(y-.001)<.004 && rx<.23){
    float width=clamp(fwidth(z),.01,.32);
    float edge=abs(fract(z*1.5)-.5)*.666667;
    float plate=1.-smoothstep(.102-width*.5,.102+width*.5,edge);
    float clip=step(.115,rx)*(1.-step(.185,rx))*(1.-smoothstep(.035,.055+width,edge));
    diffuseColor.rgb*=1.-.89*plate+.21*clip;
   }`
  let after=`if(vDim!=0.){
 vec3 n=vec3(0.),v=n;
 float z=abs(vLay.w),h=(vDim<0.?${lampY.toFixed(2)}:4.42)-vLay.z;
 ${high?'float py=(vDim>1.5&&vDim<3.5||vDim>11.5)?.001:vLay.z;vec3 pt=vec3(vLay.x,py,z);n=normalize(cross(dFdx(pt),dFdy(pt)));v=vec3((vLay.y-vLay.x)*.5,2.45-py,uEyeS-z);if(dot(n,v)<0.)n=-n;v=normalize(v);':''}
if(vDim< -1.5){
  float x=(vLay.x-vLay.y)*.5, y=vLay.z;
  bool left=vDim< -3.5;
  float walk=left?1.:-1.,dx=-walk*2.12-x;
  float dim=-vDim-(left?4.:2.);
  if(vLay.w<0.){
   float a=atan(x,y-2.05);
   vec3 d=texture2D(uCast,vec2(a*.15915494+.5,z/9.)).rgb;
   diffuseColor.rgb=vec3(.405,.356,.287)*d.r*d.r*1.72;
   ${high?'n=normalize(n+(d.g-.5)*vec3(cos(a),-sin(a),0.)+(d.b-.5)*vec3(0.,0.,1.));':''}
  }else if(y<1.2){
   ${slab}
  }
  // Soft pools on the pipe side. Reduce brightness slowly in the distance.
  float side=smoothstep(-2.5,2.5,-walk*x);
  float falloff=1.-.24*smoothstep(25.,165.,abs(uEyeS-z));
  float pool=.5+.5*cos(z*1.04719755);
  vec3 localLight=lampLight(vec2(dx,100.),h,z,6.,1.1,false,n,v);
  float ambient=max(.50,dim)*(.79+.21*side)*(1.+pool*(.12+.14*side));
  diffuseColor.rgb*=falloff*(ambient+vec3(.27,.25,.22)*localLight/(1.+localLight));
  diffuseColor.rgb=min(diffuseColor.rgb,vec3(.71,.68,.61));
 }else if(vDim>1.5){
  float part=2.*floor(vDim*.5),ambient=vDim-part;
  bool lane=part==2.||part==12.;
  float x=lane?vLay.z:(vLay.x-vLay.y)*.5,y=lane?.001:vLay.z;
  if(lane){
   float side=x<0.?0.:7.;
   float stain=.42+.07*sin((z+side)*.43)+.04*sin((z+side)*.16);
   diffuseColor.rgb=mix(vec3(.373,.275,.205),vec3(.416,.389,.342),min(1.,abs(x)/stain));
   ${slab}
  }else{
   // Cast walls have formwork joints instead of circular segment marks.
   // Across the end face chainage is constant. Sample its height and width.
   float u=part>=8.?y:x,w=part==10.?x:z;
   float grain=texture2D(uCast,vec2(u*.116+w*.031,w*.078-u*.021)).r;
   float joint=smoothstep(.015,.05+min(.16,fwidth(w)),abs(fract(w*.25+.5)-.5)*4.);
   diffuseColor.rgb=(part==4.?vec3(.346,.317,.277):part==6.?vec3(.246,.226,.197):vec3(.387,.350,.295))
                     *(.78+.3*grain)*(.87+.13*joint);
  }
  // The open station bed has its full platform fill. The headwall has no
  // longitudinal lamp strip. Let the far end recede as in the adjoining tubes.
  if(part!=12.){
   float fade=1.-.34*smoothstep(24.,148.,abs(uEyeS-z));
   if(part==10.)diffuseColor.rgb*=ambient*.44*fade;
   else{
    // Restore the 1.4 m pools on the existing twelve-metre lamp centres.
    // Preserve daylight and station spill in the last 24 m of the box.
    vec3 lamps=lampLight(vec2(-vLay.x,vLay.y),4.42-y,z,12.,.7,false,n,v);
    float spill=clamp((ambient-.38)/.62,0.,1.);
    float fill=mix(part<=4.?.256:.226,1.,spill);
    diffuseColor.rgb*=mix(fade,1.,spill)*(fill+vec3(.84,.80,.72)*lamps);
    diffuseColor.rgb=min(diffuseColor.rgb,vec3(.71,.68,.61));
   }
  }
 }else{
 diffuseColor.rgb*=abs(vDim)+vec3(1.05,1.,.9)*lampLight(vec2(-vLay.x,vLay.y),h,z,12.,.7,false,n,v);
 }
 }`

  if(lib.U){s.uniforms.uN=lib.U.night;s.uniforms.uS=lib.U.sky;after+='if(vColor.b>.985&&vColor.r<.85)diffuseColor.rgb=mix(diffuseColor.rgb,uS,uN);'}
  s.uniforms.uEyeS=eyeS;s.fragmentShader=lampLight(scene.userData.quality)+'uniform sampler2D uCast;varying vec4 vLay;varying float vDim;uniform float uN,uEyeS;uniform vec3 uS;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+after)
 }
 // ---- the names, all on one sheet (and a second, wider lettered, for the walls of stations underground)
 const {names,rows:labels,row:labelRow}=streetLabels(data),H_=64
 const sheet=lib.canvasTex(512,H_*labels.length,g=>{
  labels.forEach((n,i)=>{
   const pale=i>=names.length
   g.fillStyle=pale?'#e6e8e8':'#14171c';g.fillRect(0,i*H_,512,H_)
   if(!pale){g.fillStyle=data.colour??'#8a999a';g.fillRect(0,i*H_+H_-8,512,8)}
   g.fillStyle=pale?'#37383b':'#fff';g.textAlign='center';g.textBaseline='middle'
   let px=pale?34:40
   do g.font=(pale?'500 ':'600 ')+(px--)+'px "Segoe UI",Arial,sans-serif';while(g.measureText(n).width>488)
   g.fillText(n,256,i*H_+(pale?32:28))
  })
 })
 const signMat=new T.MeshBasicMaterial({map:sheet})
 const looks=data.id==='6'?LOOKS6:out.outdoors?LOOKS:{},WX=450,WY=120
 const wallSheet=(out.outdoors||data.id==='6')&&lib.canvasTex(WX*2,WY*names.length,g=>{   // left: with the name, right: the dots alone
  g.textAlign='center';g.textBaseline='middle'
  names.forEach((n,i)=>{const k=looks[n];if(!k?.band)return
   // panels with a pattern of dots, as if from letters taller than the band, then the name and its street
   const y0=i*WY,ink=k.ink??'#e9eaec',fit=(t,px,w,y)=>{do g.font=`600 ${px--}px "Segoe UI",Arial,sans-serif`;while(g.measureText(t).width>w);g.fillText(t,WX/2,y0+y)}
   g.fillStyle='#'+k.band.toString(16).padStart(6,'0');g.fillRect(0,y0,WX*2,WY)
   if(k.ink){g.fillStyle='rgba(235,230,222,.42)'
    for(let c=0;c<89;c++){const run=Math.floor(c/4);if(hash(run,i)<.35)continue
     for(let d=0;d<14;d++){const x=6+c*10+d*1.1,y=6+d*8.3;if(x>WX*2-4||Math.abs(x-WX)<4||Math.abs(x-WX/2)<150&&y>32&&y<92||hash(run+Math.floor(d/5)*7,i+3)<.25)continue
      g.beginPath();g.arc(x,y0+y,1.4+1.1*hash(c,d),0,7);g.fill()}}}
   g.fillStyle=ink;const t=n.toUpperCase();fit(t,46,k.sub?330:400,k.sub?52:60);if(k.sub)fit(k.sub,19,300,82)
  })
 })
 const wallMat=wallSheet&&new T.MeshBasicMaterial({map:wallSheet})
 // ---- shapes made once
 const shape=quads=>{const M=mesh();quads(M);return geometry(M)}
 function geometry(M){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(M.p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(M.n,3))
  g.setAttribute('color',new T.Float32BufferAttribute(M.c,3))
  if(M.dim.length){
   const n=M.p.length/3,lay=new Float32Array(n*4),dim=new Float32Array(n)
   lay.set(M.lay);dim.set(M.dim);g.setAttribute('lay',new T.BufferAttribute(lay,4));g.setAttribute('dim',new T.BufferAttribute(dim,1))
  }
  g.setIndex(M.i)
  return g
 }
 // a street lamp: a tapering post, an arm towards +x, a flat head
 const lamp=shape(M=>{
  const bx=(x0,x1,y0,y1,z,col)=>{for(const s of [-z,z])M.quad([x0,y0,s],[x1,y0,s],[x1,y1,s],[x0,y1,s],col,'m',1,0);for(const x of [x0,x1])M.quad([x,y0,-z],[x,y0,z],[x,y1,z],[x,y1,-z],col,'m',.8,0);M.quad([x0,y1,-z],[x1,y1,-z],[x1,y1,z],[x0,y1,z],col,'m',1.1,0);M.quad([x0,y0,-z],[x1,y0,-z],[x1,y0,z],[x0,y0,z],col,'m',.6,0)}
  bx(-.11,.11,-.1,9,.11,0x6d7376);bx(0,2.4,8.85,9,.06,0x6d7376);bx(2,2.8,8.68,8.86,.2,0x383c40);bx(2.1,2.7,8.65,8.68,.15,0xe8e4c8)
 })
 const post=shape(M=>lotLamp((x0,x1,y0,y1,z,col)=>{for(const s of [-z,z])M.quad(...(s>0?[[x0,y0,s],[x1,y0,s],[x1,y1,s],[x0,y1,s]]:[[x1,y0,s],[x0,y0,s],[x0,y1,s],[x1,y1,s]]),col,'m',1,0);for(const x of [x0,x1])M.quad(...(x===x1?[[x,y0,z],[x,y0,-z],[x,y1,-z],[x,y1,z]]:[[x,y0,-z],[x,y0,z],[x,y1,z],[x,y1,-z]]),col,'m',.8,0);M.quad([x0,y1,z],[x1,y1,z],[x1,y1,-z],[x0,y1,-z],col,'m',1.1,0);M.quad([x0,y0,-z],[x1,y0,-z],[x1,y0,z],[x0,y0,z],col,'m',.6,0)}))
 const disc=new T.CircleGeometry(.115,10),bar=new T.PlaneGeometry(.085,.27),flat=new T.PlaneGeometry(.27,.085)
 const COLOUR={red:0xff2a1c,amber:0xffb016,green:0x22ff8c,stop:0xf4f7ff,caution:0xf4f7ff,go:0xf4f7ff}
 const dim=c=>new T.Color(c).multiplyScalar(.055)
 const chunks=new Map()
 // each tree changes on its own from its plain to its leafy shape about 150 m away, and the last ones grow in before the land ends at 900 m
 const LEAFY=150,reach_={value:new T.Vector2(LEAFY,880)},treeFar=lib.treeMat&&farTree(lib.treeMat,reach_),treeNear=lib.leafMat&&nearTree(lib.leafMat,reach_)
 let job=null,at_=-1
 const obj=new T.Object3D(),col=new T.Color()
 function colour(m){const list=m.userData.lamps;list.forEach((l,i)=>m.setColorAt(i,W.lit(l)?col.set(COLOUR[l.aspect]):dim(COLOUR[l.aspect])));m.instanceColor.needsUpdate=true}
 function*make(k){
  const c=W.chunks[k],group=new T.Group();group.visible=false
  const add=m=>{group.add(m);return m}
  const steps=W.build(k,scene.userData.quality)
  let q
  for(;;){const r=steps.next();if(r.done){q=r.value;break}yield}
  yield
  for(const [M,mat] of [[q.solid,solid],[q.paint,paint],[q.inner,under]])if(M&&!M.empty){const m=add(new T.Mesh(geometry(M),mat));if(mat===solid&&detail())m.geometry.setAttribute('kind',attribute(M));m.castShadow=mat===solid;m.receiveShadow=mat!==under;m.geometry.computeBoundingSphere();yield}
  const inst=(list,geo,mat,place,name)=>{
   if(!list.length)return
   const m=add(new T.InstancedMesh(geo,mat,list.length));m.name=name
   list.forEach((v,i)=>{obj.position.set(0,0,0);obj.rotation.set(0,0,0);obj.scale.set(1,1,1);place(v);obj.updateMatrix();m.setMatrixAt(i,obj.matrix)})
   m.castShadow=mat!==lens;m.computeBoundingSphere();return m
  }
  // the GO lines' own trees, broad and narrow; update() gives the near ones their leaves
  for(const i of [0,1]){
   const list=c.trees.filter((v,n)=>n%2===i)
   const m=inst(list,lib.TREES.lo[i],treeFar,v=>{obj.position.set(...v.p);obj.scale.setScalar(v.h*6.8/lib.TREES.tall[i]);obj.rotation.y=v.turn},'trees')
   if(!m)continue
   m.userData.wood=i
   list.forEach((v,n)=>{const f=q=>Math.abs(v.turn)*q%1;m.setColorAt(n,col.setRGB(.8+f(7)*.55,.85+f(13)*.4,.7+f(29)*.5))})
   const leafy=add(new T.InstancedMesh(lib.TREES.hi[i],treeNear,1));leafy.instanceMatrix=m.instanceMatrix;leafy.instanceColor=m.instanceColor;leafy.count=m.count
   leafy.boundingSphere=m.boundingSphere;leafy.receiveShadow=m.receiveShadow;leafy.name='leafy trees';leafy.userData.leafy=true;leafy.visible=false
  }
  inst(c.lights,lamp,metal,v=>{obj.position.set(...v.p);obj.rotation.y=Math.atan2(-v.arm[1],v.arm[0])},'lamps')
  inst(c.lotlamps,post,metal,v=>{obj.position.set(...v.p);obj.rotation.y=Math.atan2(-v.arm[1],v.arm[0])},'lotlamps')
  for(const [shape_,geo] of [['dot',disc],['vbar',bar],['hbar',flat]]){
   const list=c.lamps.filter(l=>l.shape===shape_)
   const m=inst(list,geo,lens,v=>{obj.position.set(...v.p);obj.rotation.y=Math.atan2(v.n[0],v.n[2])},'lenses-'+shape_)
   if(m){m.userData.lamps=list;colour(m)}
  }
  yield
  for(const [list,mat,name] of [[c.signs.filter(s=>!s.wall),signMat,'signs'],[c.signs.filter(s=>s.wall),wallMat,'wallsigns']])if(list.length){
   const p=[],uv=[],idx=[]
   list.forEach((s,i)=>{
    const r=labelRow(s),count=s.wall?names.length:labels.length
    const v1=1-r/count,v0=1-(r+1)/count
    for(const q of s.p)p.push(...q)
    const u0=s.plain?.5:0,u1=s.wall&&!s.plain?.5:1;uv.push(u0,v0,u1,v0,u1,v1,u0,v1);const o=i*4;idx.push(o,o+1,o+2,o,o+2,o+3)
   })
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
   add(new T.Mesh(g,mat)).name=name
  }
  // balconies, awnings, canopies and door hoods stand out from the walls of the buildings by the avenue
  const kit=v=>Math.abs(v.x)<75?()=>true:null
  let b=new lib.MB(1),n=0
  const flush=()=>{if(!b.empty){const m=add(new T.Mesh(b.geo(),lib.buildMat));m.name='buildings';m.castShadow=m.receiveShadow=true};b=new lib.MB(1);n=0}
  for(const v of c.bld){lib.addBuilding(b,v.rec,0,0,kit(v));if(++n===40){yield;flush();yield}else if(n%4===0)yield}
  flush()
  return group
 }
 const free=g=>{g.traverse(m=>{if(m.isInstancedMesh)m.dispose();else if(m.geometry)m.geometry.dispose()});scene.remove(g)}
 const fresh=()=>{if(scene.userData.shade)scene.userData.shade.fresh=true}   // the sun's shadows have to be drawn again
 const stats={slices:0,worst:0,total:0}
 /** forward: 1 when driving up the metres of track 0. budget: milliseconds of building a frame; Infinity to fill at once. back: metres kept behind */
 function update(forward=1,budget=3,back=220){
  const eye=camera.position,l=W.locate(eye.x,eye.z,12)
  if(l)eyeS.value=l.s
  if(!l)return false
  at_=l.s
  end(l.s,forward)
  const want=[]
  for(let k=Math.floor((l.s-(forward>0?back:900))/CHUNK);k<=Math.floor((l.s+(forward>0?900:back))/CHUNK);k++)if(k>=0&&k<W.chunks.length)want.push(k)
  for(const [k,g] of chunks)if(!want.includes(k)){free(g);chunks.delete(k)}
  if(job&&!want.includes(job.k)){job=null}
  for(const [k,g] of chunks){
   const near=Math.abs((k+.5)*CHUNK-l.s)<CHUNK/2+LEAFY*1.18
   if(g.userData.near!==near){g.userData.near=near;for(const m of g.children)if(m.userData.leafy)m.visible=near}
  }
  const start=performance.now()
  for(;;){
   if(!job){
    const k=want.filter(k=>!chunks.has(k)).sort((a,b)=>Math.abs((a+.5)*CHUNK-l.s)-Math.abs((b+.5)*CHUNK-l.s))[0]
    if(k===undefined)return false
    job={k,steps:make(k)}
   }
   const t=performance.now(),r=job.steps.next(),d=performance.now()-t
   stats.slices++;stats.total+=d;if(d>stats.worst)stats.worst=d
   if(r.done){r.value.visible=true;scene.add(r.value);chunks.set(job.k,r.value);job=null;fresh()}
   if(performance.now()-start>budget)return true
  }
 }
 function set(crossing,v){
  W.set(crossing,v)
  for(const g of chunks.values())for(const m of g.children)if(m.userData.lamps?.some(l=>l.crossing===crossing))colour(m)
 }
 // Line 5 underground: a dark end 450 m on, or the sky would show where the built tunnel stops
 let cap=null,capAt=-1e9
 if(out.outdoors){
  cap=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x1b1b19,side:T.DoubleSide,fog:false}));cap.visible=false;scene.add(cap)
 }
 function end(s,forward){
  if(!cap||Math.abs(s-capAt)<4)return
  capAt=s
  const v=s+forward*450
  cap.visible=v>0&&v<W.END&&W.covered(v)&&!W.outside(v)
  if(!cap.visible)return
  const r=W.rowAt(v),[,x]=W.route.axis(r.s),l=-r.side[0].m,h=r.side[1].m
  cap.position.set(...W.at(r.s,(l+h)/2,r.y+2.95));cap.scale.set(h-l,6,1);cap.rotation.y=Math.atan2(x.z,-x.x)
 }
 signal?.addEventListener('abort',()=>{if(cap){scene.remove(cap);cap.geometry.dispose();cap.material.dispose()}for(const g of chunks.values())free(g);chunks.clear();for(const v of [lamp,post,disc,bar,flat,solid,paint,metal,lens,under,liningMap,signMat,sheet,wallMat,wallSheet,treeFar,treeNear])v?.dispose()},{once:true})
 // one of each kind of thing a chunk may hold, for the first picture (warm.js)
 const flatOne=new T.BufferGeometry();flatOne.setAttribute('position',new T.Float32BufferAttribute(9,3));flatOne.setAttribute('uv',new T.Float32BufferAttribute(6,2))
 const kinds=[[lamp,solid,{shade:true}],[lamp,paint],[lamp,under],[lamp,metal,{many:true,shade:true}],[disc,lens,{many:true,tint:true}],[flatOne,signMat],...wallMat?[[flatOne,wallMat]]:[]]
 if(lib.TREES)kinds.push([lib.TREES.lo[0],treeFar,{many:true,tint:true,shade:true}],[lib.TREES.hi[0],treeNear,{many:true,tint:true,shade:true}])
 return {update,set,model:W,stats,chunks,kinds}
}
