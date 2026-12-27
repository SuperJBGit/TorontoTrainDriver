import {joinWalks,sidewalk,drawYorkdale} from './footends.js'
import {wilsonLinks,drawWilsonLink,powerGap} from './wilsonSwitch.js'
import {yardWalk,wilsonWidth,wilsonFrame,wilsonShop,wilsonRoad} from './wilsonShop.js'
import {park,crossing,yardLights,drawOffice,stationFences,drawStorage,shopWidth,drawCarhouse,localMesh,shopLeads} from './subyards.js'
import {yardApproach,drawSiding} from './yardTracks.js'
// What a subway line passes where it is outside: the ground, the walls and slopes of its cut, the lanes beside it,
// the streets that bridge it and the buildings round about. From lines/<id>.out.json (tools/bake_subway_out.py).
// Plain numbers, no drawing library, so that tools/test_subway_out.mjs can measure all of it.
import {profile} from './profile.js'
import {mouths as gatesAt,SHARED,skylight} from './lineScene.js'
import {BRIDGE_FLOOR,BRIDGE_PAD,PEBBLE,TIES} from './infrastructure.js'

export const CHUNK=128
// The same three byte samples recur across thousands of faces.
const LINEAR=Array.from({length:256},(_,i)=>Math.pow(i/255,2.2))
const FLOOR=.75,LID=5.9,TUBE=2.78,ROOF=5.35
const WALL=0x9b998e,SEAM=0x84837b,COPE=0xb9b7ac,IRON=0x3f4448,GRAVEL=0x6d6862,LIDS=0xaeaba0,SLAB=0x8f8c84,UNDER=0x55565a
// Retaining walls and trackside screens use one concrete mix each.
// North from Glencairn, 7 August 2025 (Commons, Subway Tracks along
// Allen Road). Palette and the reach of dry summer grass are estimates.
export const ALLEN={bed:0x826b5c,stone:0xbaafa5,path:0xd1bfaa,wall:0xa18b77,road:0x93908d,sand:0xd0c2ae}
const CUT=0x908e85,SCREEN=0xaba99e
const RAIL=0x9aa2a8,TIE=0x6f6a63,BALLAST=0x4f4b48
const POWER=0xb7b5ae,STEEL=0x737d80,STONE=0xb3a78f,WATER=0x557783
const GREENS=[0x6b7c4a,0x748253,0x68764c,0x7d8560,0x5f7345,0x838372],BANK=[0x5f7340,0x6a7c46,0x576a3b],GRASS=new Set([...GREENS,...BANK])
const lerp=(a,b,u)=>a+(b-a)*u
const hash=(x,y)=>{const v=Math.sin(x*12.9898+y*78.233)*43758.5453;return v-Math.floor(v)}
const tint=(e,n,set)=>set[Math.floor(hash(Math.round(e/3),Math.round(n/3))*set.length)]

/** own: the direction driven. The headwalls stand where that track's tunnel ends, and its sleepers are drawn elsewhere */
export function outside(data,out,own=0){
 const route=profile(data,0),other=profile(data,1),mine=own?other:route
 // Line 1 runs between the two roadways of Allen Road from here to there
 const stopAt=n=>data.stops.find(st=>n.includes(st.name))?.s[0],verges=data.id==='1'?[stopAt(['Eglinton West','Cedarvale']),stopAt(['Wilson'])].sort((a,b)=>a-b):null
 // how far out from the wall the ground is drawn with the track; with valleys farther, or a slit shows on their sides
 const APRON=out.spans_estimated?[0,6,14,32,58]:[0,6,14,40]
 const onto=(line,p)=>{let best=1e18,at=0;const end=line.dist.at(-1)
  for(const [step,reach] of [[8,1e9],[1,8]])for(let c=at,s=Math.max(0,c-reach);s<Math.min(end,c+reach+.5);s+=step){const q=line.pos(0,0,s),d=(q[0]-p[0])**2+(q[2]-p[2])**2;if(d<best){best=d;at=s}}
  for(let s=at-1;s<=at+1;s+=.05){const q=line.pos(0,0,s),d=(q[0]-p[0])**2+(q[2]-p[2])**2;if(d<best){best=d;at=s}}return at}
 /** the rows of one stretch, each mouth moved to where the lining of the driven track stops */
 function align(list){
  const rows=list.map(r=>r.slice())
  for(let k=1;k<rows.length;k++){
   const a=rows[k-1],b=rows[k]
   if((a[5]&1)===(b[5]&1)||b[0]-a[0]>.01)continue
   const near=Math.round(onto(mine,route.pos(0,0,a[0]))/4)*4
   let found=null
   for(let s=near-40;s<=near+40;s+=4)for(const [,z] of gatesAt(mine,s))if(found===null||Math.abs(z-near)<Math.abs(found.z-near))found={z,bore:mine.section(s)==='bore'}
   if(!found)continue
   const s=onto(route,mine.pos(0,0,found.z))
   a[0]=b[0]=s;a[6]=b[6]=found.bore?1:2
   let i=k-2
   while(i>=0&&rows[i][0]>s-.5){rows.splice(i,1);i--;k--}
   while(k+1<rows.length&&rows[k+1][0]<s+.5)rows.splice(k+1,1)
  }
  return rows
 }
 // ground heights on a grid
 const C=out.cell,grid=new Map()
 for(const [i,j,v] of out.ground_estimated)v.forEach((h,k)=>grid.set((i+k)+','+j,h/10))
 const [O0,O1]=out.origin
 // A street ends where the land does: past it the map has no height, and the street would dive to the datum.
 const landed=p=>{const i=Math.floor(p[0]/C),j=Math.floor(-p[2]/C);return grid.has(i+','+j)||grid.has((i+1)+','+j)||grid.has(i+','+(j+1))||grid.has((i+1)+','+(j+1))}
 const onAllen=s=>verges&&s>=verges[0]&&s<verges[1]
 const roads=out.roads_map.flatMap(([kind,w,bridge,v])=>{
  const runs=[[]]
  for(let i=0;i<v.length;i+=3){
   const p=[O0+v[i]/10,v[i+2]/10,-(O1+v[i+1]/10)]
   if(landed(p))runs.at(-1).push(p);else if(runs.at(-1).length)runs.push([])
  }
  return runs.filter(p=>p.length>1).map(p=>({kind,w,bridge:!!bridge,p}))
 })
 // Share the pavement edge between adjacent spans on curved roads.
 function edges(points){
  const result=new Map()
  for(let i=1;i<points.length-1;i++){
   const a=points[i-1],b=points[i+1],x=b[0]-a[0],z=b[2]-a[2],l=Math.hypot(x,z)
   if(l>.05)result.set(points[i],[-z/l,x/l])
  }
  return result
 }
 const valley=data.id==='2'?rosedale(roads,edges):null
 const apronAt=r=>valley&&r.s>14200&&r.s<15700?valley.samples:APRON
 function G(e,n){
  const x=e/C,y=n/C,i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
  let a=grid.get(i+','+j),b=grid.get((i+1)+','+j),c=grid.get(i+','+(j+1)),d=grid.get((i+1)+','+(j+1))
  const any=a??b??c??d??0
  a??=any;b??=any;c??=any;d??=any
  const h=lerp(lerp(a,b,u),lerp(c,d,u),v)
  return valley?valley.ground(e,-n,h):h
 }
 // the second track, a point a metre
 const second=[],seek=new Map(),cell=(x,z,m)=>Math.floor(x/m)+','+Math.floor(z/m)
 for(let s=0;s<other.dist.at(-1);s+=1){
  const p=other.pos(0,0,s)
  second.push(p)
  const k=cell(p[0],p[2],24);if(!seek.has(k))seek.set(k,[]);seek.get(k).push(p)
 }
 const rows=[],stretches=[]
 for(const q of out.stretches){
  const list=align(q.rows).map(([s,L,R,cL,cR,flags,gate])=>{
   const p=route.pos(0,0,s),r=route.pos(1,0,s)
   const row={s,L,R,cL,cR,cov:!!(flags&1),stn:!!(flags&2),br:!!(flags&4),gate,x:p[0],z:p[2],h:p[1],rx:r[0]-p[0],rz:r[2]-p[2],o1:0,h1:p[1],depth:0}
   let best=900
   const i=Math.floor(p[0]/24),j=Math.floor(p[2]/24)
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of seek.get((i+a)+','+(j+b))??[]){
    const d=Math.hypot(t[0]-p[0],t[2]-p[2])
    if(d<best){best=d;row.o1=(t[0]-p[0])*row.rx+(t[2]-p[2])*row.rz;row.h1=t[1]}
   }
   return row
  })
  // how far under cover each row is, from the nearest mouth
  const mouths=[]
  for(let k=1;k<list.length;k++)if(list[k].cov!==list[k-1].cov)mouths.push(list[k].s)
  for(const row of list)if(row.cov)row.depth=Math.min(1e9,...mouths.map(m=>Math.abs(m-row.s)))
  stretches.push({s0:q.s0,s1:q.s1,rows:list,mouths})
  rows.push(...list)
 }
 const near=new Map(),spot=(i,j)=>i*65536+j
 for(const r of rows){const k=spot(Math.floor(r.x/48),Math.floor(r.z/48));if(!near.has(k))near.set(k,[]);near.get(k).push(r)}
 /** the row beside a world point, with how far across to the right and along it lies */
 function locate(x,z,reach=5){
  const i=Math.floor(x/48),j=Math.floor(z/48)
  let best=null,d=1e18
  for(let n=0;n<=reach;n++){
   for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b+=n&&Math.abs(a)!==n?2*n:1){
    const cell=near.get(spot(i+a,j+b))
    if(cell)for(const r of cell){const e=(r.x-x)**2+(r.z-z)**2;if(e<d){d=e;best=r}}
   }
   if(best&&Math.sqrt(d)<n*48)break
  }
  if(!best)return null
  const u=x-best.x,v=z-best.z
  return {row:best,across:u*best.rx+v*best.rz,along:u*best.rz-v*best.rx,d:Math.sqrt(d)}
 }
 const at=(r,x,h)=>[r.x+r.rx*x,h,r.z+r.rz*x]
 const ground=(r,x)=>G(r.x+r.rx*x,-(r.z+r.rz*x))
 /** one side of a row: foot of the wall, its top, and where the slope above it meets the ground */
 function side(r,sg){
  const x=sg<0?r.L:r.R,floor=r.h-FLOOR
  // a covered piece on a bridge stands in the air: the ground is far below it
  if(r.cov&&r.br){const T=ground(r,x);return {x,q:[[x,T],[x,T],[x,T]],run:0,T}}
  if(r.cov){const h=Math.max(ground(r,x),r.h+LID);return {x,q:[[x,h],[x,h],[x,h]],run:0,T:h}}
  const T=ground(r,x),H=T-floor
  if(H<=3)return {x,q:[[x,floor],[x,T],[x,T]],run:0,T}
  const w=Math.max(2,6-H),run=Math.min(14,(H-w)*1.4)
  return {x,q:[[x,floor],[x,floor+w],[x+sg*run,ground(r,x+sg*run)]],run,T}
 }
 const wilson=data.id==='1'?wilsonFrame(route):null
 const switches=wilson&&rows.some(r=>r.s>10280)?wilsonLinks(route,rows):[]
 const davis=data.id==='1'?stopAt(['Davisville']):null
 for(const r of rows){
  if(wilson)r.R=Math.max(r.R,wilsonWidth(r.s))
  if(davis!=null&&Math.abs(r.s-davis)<145)r.L=Math.min(r.L,-shopWidth(r.s-davis))
  r.left=side(r,-1);r.right=side(r,1)
  // over open air: a deck instead of a cut
  r.deck=!r.cov&&r.br&&Math.max(r.left.T,r.right.T)<r.h-2.5
 }
 // ---- shared out by chunks of track
 const chunks=new Map()
 const chunk=s=>{
  const k=Math.floor(s/CHUNK)
  if(!chunks.has(k))chunks.set(k,{pairs:[],roads:[],yard:[],cells:[],bld:[],water:[],trees:[]})
  return chunks.get(k)
 }
 const home=(x,z)=>{const l=locate(x,z,8);return l&&chunk(l.row.s)}
 for(const q of stretches)for(let k=1;k<q.rows.length;k++)chunk(q.rows[k-1].s).pairs.push([q.rows[k-1],q.rows[k]])
 if(data.id==='2')lidRoads(roads,edges,G,locate)
 const bloorSpans=data.id==='2'?bloor(roads,edges):[]
 for(const span of bloorSpans){
  const c=home((span.a[0]+span.b[0])/2,(span.a[2]+span.b[2])/2)
  if(c)(c.bloor??=[]).push(span)
 }
 // North of Yorkdale the ramp over both tracks was snapped to the lower
 // Allen lanes, then clipped at rail level. Match the two retained ends.
 // The crown and pier locations in gaps between roads are estimates.
 if(data.id==='1'){
  const match=(p,x,z)=>Math.hypot(p[0]-x,p[2]-z)<.3
  // Restore the clipped lower branches beneath the two western ramps.
  // Plan positions from raw/ttc/out.json (OSM ways 124003600, 124003603,
  // 124003606). Heights interpolate between the surviving approaches.
  const fork=roads.find(r=>match(r.p.at(-1),-5490.4,-9240.1))
  if(fork)for(const r of roads){
   const p=r.p[0]
   if(match(p,-5501.3,-9230.3)||match(p,-5500.6,-9236.8))r.p.unshift([...fork.p.at(-1)])
   if(match(p,-5504.1,-9247.4))r.p.unshift([...fork.p[0]],
    [-5494.4,108,-9347.6],[-5491.1,107.8,-9303],[-5489.7,107.7,-9285.5],
    [-5489.3,107.7,-9276.8],[-5489.7,107.7,-9269.1],[-5490.8,107.9,-9263.8],
    [-5492.6,108.2,-9258.6],[-5498.1,108.6,-9251.8])
  }
  // Carry the lower exits up to the lip of the cut before they cross
  // it. The ground is triangulated, so allow for the pavement thickness.
  for(const road of roads)if(!road.bridge&&road.kind==='lane')for(const p of road.p){
   if(p[2]<-9280||p[2]>-9160)continue
   const l=locate(p[0],p[2])
   if(!l)continue
   const side=l.across<0?l.row.left:l.row.right
   if(Math.abs(l.across-side.x)<5)p[1]=Math.max(p[1],side.T+.25)
  }
  for(const r of roads)if(r.kind==='lane'&&r.p.some(p=>p[2]>-9420&&p[2]<-9150))r.edges=edges(r.p)
  const west=roads.find(r=>r.bridge&&match(r.p.at(-1),-5485,-9509.6))
  const east=roads.find(r=>r.bridge&&match(r.p[0],-5466.6,-9488.3))
  if(west&&east){
   const sites=new Set([-5568.7,-5535.2,-5507.2,-5485,-5425,-5394.5,-5353.8,-5328.5,-5288.2,-5261.9,-5236.1])
   for(const r of [west,east]){
    r.piers=new Set()
    for(const p of r.p){
     const t=Math.max(0,1-Math.max(0,Math.hypot(p[0]+5472,p[2]+9495)-25)/90)
     // The eastern end also crosses the collector lanes at 111.3 m.
     const u=Math.min(1,Math.max(0,(p[0]+5472)/152))
     p[1]=114.9+.8*t*t*(3-2*t)+2.4*u*u*(3-2*u)
     if(sites.has(Math.round(p[0]*10)/10))r.piers.add(p)
    }
   }
   west.edges=east.edges=edges(west.p.concat(east.p))
   west.p.push(east.p[0])
  }
 }
 // The map's lanes lie on the floor of the cut and then on the ground over the tunnel, which would stand them up the wall
 // of the mouth (Allen Road at Eglinton West). There they climb to it on a ramp: its grade is an estimate.
 const ramps=[],crest=[]
 {
  const allen=data.id==='1',GRADE=.08,joins=new Map(),queue=[]
  const id=allen?p=>p[0]+','+p[2]:p=>Math.round(p[0])+','+Math.round(p[2])
  const lanes=roads.filter(r=>r.kind==='lane'&&(allen||!r.bridge))
  for(const r of lanes){
   r.base=r.p.map(p=>p[1])
   r.p.forEach((p,i)=>{const k=id(p);if(!joins.has(k))joins.set(k,[]);joins.get(k).push([r,i])})
  }
  for(const r of lanes)for(let i=1;i<r.p.length;i++){
   const [lo,hi]=r.p[i-1][1]<r.p[i][1]?[i-1,i]:[i,i-1],a=r.p[lo],b=r.p[hi],rise=b[1]-a[1]
   if(rise<3||rise<.2*Math.hypot(b[0]-a[0],b[2]-a[2]))continue
   // under cover a few metres past the top, open at the foot, and beside this line (not some road far off)
   const up=locate(b[0]+(b[0]-a[0])*.6,b[2]+(b[2]-a[2])*.6,6),down=locate(a[0],a[2],6)
   if(!up?.row.cov||!down||down.row.cov||down.d>90)continue
   queue.push([r,hi]);crest.push(b)
  }
  // Limit the steep changes where the ramps join the Allen cut. Heights
  // and grades are estimated. Keep connecting streets at their original
  // level even where the elevated lanes beside the track pass over them.
  if(allen){
   // The three short crossing decks were partly baked at the lower
   // carriageway elevation. Match by west or north end, never array order.
   const decks=new Map([['-5516.8,-9261.5',115.3],['-5501.3,-9276.7',114.5],['-5385.7,-9219.3',114.4]])
   for(const r of lanes)if(r.bridge){
    const deck=decks.get(id(r.p[0]))
    if(deck)for(const p of r.p)p[1]=Math.max(deck,p[1])
   }
   const nodes=new Map(),work=[]
   for(const [key,group] of joins){
    const [r,i]=group[0],p=r.p[i],l=locate(p[0],p[2],8)
    if(!l||l.row.s<9500||l.row.s>13300||Math.abs(l.across)>205)continue
    const h=Math.max(...group.map(([road,j])=>road.p[j][1]))
    nodes.set(key,{p,group,h,limit:Infinity,links:[]})
   }
   for(const r of lanes)for(let i=1;i<r.p.length;i++){
    const a=nodes.get(id(r.p[i-1])),b=nodes.get(id(r.p[i]))
    if(!a||!b)continue
    const rise=GRADE*Math.hypot(b.p[0]-a.p[0],b.p[2]-a.p[2])
    a.links.push([b,rise]);b.links.push([a,rise])
   }
   for(const road of roads)if(road.kind!=='lane')for(const p of road.p){
    const node=nodes.get(id(p))
    if(node){node.limit=p[1];node.h=p[1];work.push(node)}
   }
   // Hold the low roads beneath the north and south collector decks.
   for(const key of ['-5524.7,-9625.6','-5535.6,-9625.9','-5531.7,-9671','-5537.9,-9668.9']){
    const node=nodes.get(key)
    if(node){node.limit=node.h;work.push(node)}
   }
   // Lower upper bounds from fixed junctions before lifting low points.
   while(work.length){
    const a=work.pop()
    for(const [b,rise] of a.links)if(a.limit+rise<b.limit){
     b.limit=a.limit+rise;work.push(b)
    }
   }
   for(const a of nodes.values()){a.h=Math.min(a.h,a.limit);work.push(a)}
   while(work.length){
    const a=work.pop()
    for(const [b,rise] of a.links)if(a.h-rise>b.h+1e-6){
     b.h=a.h-rise;work.push(b)
    }
   }
   for(const a of nodes.values())for(const [r,i] of a.group)r.p[i][1]=a.h
  }
  while(queue.length){
   const [r,i]=queue.pop(),p=r.p[i]
   for(const [q,j] of joins.get(id(p)))for(const k of [j-1,j+1]){
    const v=q.p[k]
    if(!v)continue
    const want=p[1]-GRADE*Math.hypot(v[0]-p[0],v[2]-p[2])
    if(v[1]<want-.02){v[1]=want;queue.push([q,k])}
   }
  }
  for(const r of lanes)if(!r.bridge)for(let i=1;i<r.p.length;i++)if(r.p[i][1]-r.base[i]>.05||r.p[i-1][1]-r.base[i-1]>.05)ramps.push({road:r,n:i})
 }
 const ramped=new Set(ramps.map(q=>q.road.p[q.n]))
 const roadAt=new Map()
 // Break the fence where a ramp runs out over the edge of the cutting.
 function exitGap(r,name){
  if(data.id!=='1'||r.s<11300||r.s>11500)return false
  const p=at(r,r[name].x,0)
  return roadAt.has(cell(p[0],p[2],8))
 }
 joinWalks(data.id,roads,locate,edges)
 for(const road of roads)for(let i=1;i<road.p.length;i++){
  const a=road.p[i-1],b=road.p[i]
  home((a[0]+b[0])/2,(a[2]+b[2])/2)?.roads.push({road,a,b,n:i})
  const m=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/6))
  for(let j=0;j<=m;j++){const x=lerp(a[0],b[0],j/m),z=lerp(a[2],b[2],j/m);roadAt.set(cell(x,z,8),true)}
 }
 const yard=davis!=null?yardApproach(route,davis,locate,mine):null
 for(const v of out.yard_map){
  if(yard?.add(v,O0,O1,home))continue
  if(wilson){
   const path=[]
   for(let j=0;j<v.length;j+=3)path.push([O0+v[j]/10,v[j+2]/10,-O1-v[j+1]/10])
   if(wilsonRoad(path,v,home,wilson,park))continue
  }
  for(let i=3;i<v.length;i+=3){
   const a=[O0+v[i-3]/10,v[i-1]/10,-(O1+v[i-2]/10)],b=[O0+v[i]/10,v[i+2]/10,-(O1+v[i+1]/10)]
   home((a[0]+b[0])/2,(a[2]+b[2])/2)?.yard.push([a,b])
  }
 }
 const buildings=out.buildings_map.map(([base,h,...v])=>{
  const p=[]
  if(v.length===5){
   const [cx,cy,ux,uy,d]=v.map(n=>n/2),l=Math.hypot(ux,uy)||1,vx=-uy/l*d,vy=ux/l*d
   p.push([cx-ux-vx,cy-uy-vy],[cx+ux-vx,cy+uy-vy],[cx+ux+vx,cy+uy+vy],[cx-ux+vx,cy-uy+vy])
  }else for(let i=0;i<v.length;i+=2)p.push([v[i]/2,v[i+1]/2])
  let area=0
  p.forEach((a,i)=>{const b=p[(i+1)%p.length];area+=a[0]*b[1]-b[0]*a[1]})
  if(area<0)p.reverse()
  return {base:base/10,h:h/10,p:p.map(([e,n])=>[O0+e,O1+n])}
 })
 // The walls of a building over a covered piece start at its roof. From the ground, or from 3 m under it as
 // walls are drawn, they would stand across the tunnel (between Runnymede and High Park, and before Keele).
 const holds=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [a,b]=P[i],[u,v]=P[j];if(b>y!==v>y&&x<(u-a)*(y-b)/(v-b)+a)c=!c}return c}
 for(const b of buildings){
  const l=locate(b.p.reduce((n,q)=>n+q[0],0)/b.p.length,-b.p.reduce((n,q)=>n+q[1],0)/b.p.length,2)
  if(!l||l.d>90)continue
  let roof=b.base-3
  for(const r of rows)if(r.cov&&r.h+LID>roof&&Math.abs(r.s-l.row.s)<90)for(let x=r.L;x<=r.R+.01;x+=(r.R-r.L)/8)if(holds(b.p,r.x+r.rx*x,-(r.z+r.rz*x))){roof=r.h+LID;break}
  if(roof>b.base-3)b.foot=roof
 }
 for(const b of buildings)home(b.p[0][0],-b.p[0][1])?.bld.push(b)
 // only a line with valleys has these: rivers, trees, and what carries the track over
 for(const [w,v] of out.water_map??[])for(let i=3;i<v.length;i+=3){
  const a=[O0+v[i-3]/10,v[i-1]/10,-(O1+v[i-2]/10)],b=[O0+v[i]/10,v[i+2]/10,-(O1+v[i+1]/10)]
  home((a[0]+b[0])/2,(a[2]+b[2])/2)?.water.push([a,b,w])
 }
 // trees_map: the valleys' woods; trees_near: beside the line (tools/add_out_trees.py)
 const trees=[...(out.trees_map??[]),...(out.trees_near??[])]
 for(let i=0;i<trees.length;i+=2){
  const e=O0+trees[i],n=O1+trees[i+1]
  home(e,-n)?.trees.push([e,n])
 }
 // First value is the number of pairs also used on Light. All positions
 // still go through the normal Bloor bridge and valley clearance checks.
 const grove=data.id==='2'&&out.valley_woods
 // Index nearby woodland floor samples once. Blend into the existing
 // grass at the canopy edge without changing the banks or their heights.
 const litter=new Map()
 if(grove)for(let i=1;i<grove.length;i+=2){
  const e=O0+grove[i],n=O1+grove[i+1]
  home(e,-n)?.trees.push([e,n,false,null,i>2*grove[0]?2:1])
  const k=Math.floor(e/8)+65536*Math.floor(n/8)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const j=k+a+65536*b
   if(!litter.has(j))litter.set(j,[])
   litter.get(j).push(e,n)
  }
 }
 if(verges)for(let i=0;i<(out.trees_allen?.length??0);i+=2){
  const e=O0+out.trees_allen[i],n=O1+out.trees_allen[i+1]
  home(e,-n)?.trees.push([e,n,true])
 }
 if(verges)for(let i=0;i<(out.allen_understory?.length??0);i+=3){
  const e=O0+out.allen_understory[i],n=O1+out.allen_understory[i+1]
  home(e,-n)?.trees.push([e,n,true,out.allen_understory[i+2]])
 }
 const spans=out.spans_estimated??[]
 for(const r of rows)r.span=spans.find(v=>r.s>v.s0-12&&r.s<v.s1+12)
 // Use the actual portal positions for the chamber. The mapped arch
 // stops about 30 m short of the eastern headwall.
 const gallery=spans.find(v=>v.kind==='gallery')
 let chamberAt
 if(gallery){
  const mid=(gallery.s0+gallery.s1)/2
  for(const {mouths,rows} of stretches){
   const i=mouths.findIndex(s=>s>mid)
   if(i<1)continue
   const a=mouths[i-1],b=mouths[i]
   if(a>gallery.s1||b<gallery.s0)continue
   for(const r of rows)if(!r.cov&&r.s>=a&&r.s<=b)r.chamber=true
   const x=own?onto(mine,route.pos(0,0,a)):a,y=own?onto(mine,route.pos(0,0,b)):b
   chamberAt=s=>s>=Math.min(x,y)&&s<=Math.max(x,y)?lerp(a,b,(s-x)/(y-x)):null
   break
  }
 }
 // With valleys the ground is coloured by the point, not by the piece, so that no squares show from high up:
 // soft patches of grass, darker scrub where it is steep, and one side of a slope in shade
 const soft=spans.length?(x,z)=>{
  const e=x,n=-z,m=10,de=(G(e+m,n)-G(e-m,n))/(2*m),dn=(G(e,n+m)-G(e,n-m))/(2*m)
  const noise=(u,v)=>{const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)}
  const steep=Math.min(1,Math.hypot(de,dn)*4),dry=noise(e/70,n/70)
  const shade=(1+(noise(e/45+31,n/45)-.5)*.16)*(1-Math.max(-.18,Math.min(.22,(de-dn)*.6)))
  const under=litter.get(Math.floor(e/8)+65536*Math.floor(n/8))
  let mix=0
  if(under)for(let i=0;i<under.length;i+=2){
   const r=(under[i]-e)**2+(under[i+1]-n)**2
   mix=Math.max(mix,Math.min(1,(49-r)/36))
  }
  return [0,1,2].map(k=>{
   const grass=lerp(lerp([106,124,74][k],[123,128,86][k],dry),[82,104,56][k],steep)
   return Math.pow(lerp(grass,[84,76,51][k],mix)/255,2.2)*shade
  })
 }:null
 // the wider ground: cells of the grid that the strips beside the line do not cover
 const nodes=new Map(),ends=new Map()
 for(const q of stretches){ends.set(q.rows[0],-1);ends.set(q.rows.at(-1),1)}
 function node(i,j){
  const k=i+','+j
  if(!nodes.has(k)){
   const x=i*C,z=-j*C,l=locate(x,z,6)
   let state=0
   if(l){
    const r=l.row
    // past the last row of a stretch there are no strips: the cells run right up to its end
    const past=ends.get(r)
    if(Math.abs(l.along)>8||past&&l.along*past>.5)state=2
    else if(l.across>r.R+r.right.run+8)state=1
    else if(l.across<r.L-r.left.run-8)state=-1
   }else state=2
   nodes.set(k,state)
  }
  return nodes.get(k)
 }
 for(const [k] of grid){
  const [i,j]=k.split(',').map(Number)
  if(!grid.has((i+1)+','+j)||!grid.has(i+','+(j+1))||!grid.has((i+1)+','+(j+1)))continue
  const s=[node(i,j),node(i+1,j),node(i+1,j+1),node(i,j+1)]
  if(s.includes(0)||(s.includes(1)&&s.includes(-1)))continue
  home((i+.5)*C,-(j+.5)*C)?.cells.push([i,j])
 }

 /** the triangles of one chunk. own: the track the train is on, whose sleepers are drawn elsewhere */
 // The baked station mask follows survey rows about eight metres apart.
 // Join the far rails to the actual 4 m platform slices, including the
 // sleepers. The driven track stays on the original profile.
 const platformEnds=data.stops.filter(st=>st.outside).map(st=>{
  const a=route.pos(0,0,st.s[0]),b=other.pos(0,0,st.s[1])
  const side=(st.doors[own]==='left'?-1:1)*(st.platform==='centre'?1:-1)
  const gap=side*Math.max(3.4,Math.min(18,Math.hypot(a[0]-b[0],a[2]-b[2])))
  return {s:st.s[0],mid:Math.floor(st.s[own]/4)*4+2,gap}
 })
 function farRails(a,b){
  if(a.stn&&b.stn)return null
  const st=platformEnds.find(t=>Math.abs(t.s-(a.s+b.s)/2)<125)
  if(!st||a.cov||b.cov)return a.stn||b.stn?null:[a,b]
  const flip=own?-1:1
  function bend(row){
   // Ease to the station spacing over the same 40 m as passing().
   const t=Math.min(1,Math.max(0,(116-Math.abs(row.s-st.s))/40)),u=t*t*(3-2*t)
   if(!u)return row
   const dx=flip*(st.gap-row.o1)*u
   return own?{...row,o1:row.o1-dx,x:row.x+row.rx*dx,z:row.z+row.rz*dx,h:lerp(row.h,row.h1,u)}
             :{...row,o1:row.o1+dx,h1:lerp(row.h1,row.h,u)}
  }
  if(!a.stn&&!b.stn)return [bend(a),bend(b)]
  const from=a.stn?b:a,d=a.stn?1:-1
  const z=st.mid+d*flip*76, [p,r]=mine.axis(z)
  const dx=p.x+r.x*st.gap-from.x,dz=p.z+r.z*st.gap-from.z
  const edge={x:own?p.x+r.x*st.gap:p.x,z:own?p.z+r.z*st.gap:p.z,rx:r.x*flip,rz:r.z*flip,
   s:from.s+dx*from.rz-dz*from.rx,h:p.y,h1:p.y,o1:st.gap,stn:true}
  return a.stn?[edge,bend(b)]:[bend(a),edge]
 }
 function build(k,detail=0,tod=0,snow=false){
  const c=chunks.get(k),p=[],col=[],idx=[],kinds=[],caps=[]
  if(!c)return {p,col,idx,kinds,caps,bld:[],trees:[]}
  let kind='ground'
  const wear=[]
  const covered=[]
  const cover=start=>covered.push([start,p.length/3])
  const pool=s=>skylight(s,detail)
  function quad(a,b,d,e,colour,light=1){
   const n=p.length/3,r=colour>>16&255,g=colour>>8&255,bl=colour&255
   // vertex colours are linear
   const l=v=>LINEAR[v]*light
   // Adding 2 flags gravel in red, grass in green and wall streaks in blue (light.js).
   const red=l(r)+(colour===PEBBLE||colour===ALLEN.stone||colour===ALLEN.bed?2:0)
   const green=l(g)+(GRASS.has(colour)?2:0)
   const blue=l(bl)+(colour===CUT||colour===SCREEN||colour===ALLEN.wall?2:0)
   p.push(a[0],a[1],a[2],b[0],b[1],b[2],d[0],d[1],d[2],e[0],e[1],e[2])
   col.push(red,green,blue,red,green,blue,red,green,blue,red,green,blue)
   idx.push(n,n+1,n+2,n,n+2,n+3)
   kinds.push(kind,kind)
  }
  /** a piece of open ground */
  function land(a,b,d,e,colour){
   const n=col.length
   quad(a,b,d,e,colour)
   if(soft)[a,b,d,e].forEach((q,i)=>{const c=soft(q[0],q[2]);col.splice(n+i*3,3,c[0],c[1]+2,c[2])})
  }
  /** a grass bank between two rows, each end in its own row's green */
  function dry(i,x,z,shade=0){
   const patch=Math.min(1,Math.max(0,.1+1.15*Math.sin(x*.39+z*.15)*Math.cos(z*.33-x*.15)+.38*Math.sin(z*.71)))
   const t=.018*Math.sin(x*.148+z*.27)
   const r=.352+t-.182*patch,g=.286+t-.071*patch,b=.148+t-.057*patch
   col[i]=lerp(r,.057,shade);col[i+1]=2+lerp(g,.091,shade);col[i+2]=lerp(b,.031,shade)
  }
  function slope(a,b,A,B,sg){
   const n=col.length
   strip(a,b,A[1],A[2],B[1],B[2],BANK[0])
   if(onAllen(a.s)){
    for(let j=n;j<col.length;j+=3){
     const top=j===n+3||j===n+6
     dry(j,p[j],p[j+2],top&&a.s>=13030?.95:0)
    }
    return
   }
   for(const [i,r] of [[0,a],[1,a],[2,b],[3,b]]){
    const c=tint(r.x+sg,r.z,BANK),l=k=>Math.pow((c>>k&255)/255,2.2)
    col.splice(n+i*3,3,l(16),l(8)+2,l(0))
   }
  }
  /** a strip between two rows: from (xa,ha)-(xb,hb) on the first to the same on the second */
  const strip=(a,b,a0,a1,b0,b1,colour,light)=>quad(at(a,a0[0],a0[1]),at(a,a1[0],a1[1]),at(b,b1[0],b1[1]),at(b,b0[0],b0[1]),colour,light)
  function upright(r,x,y0,y1,w,colour){
   quad(at(r,x-w/2,y0),at(r,x+w/2,y0),at(r,x+w/2,y1),at(r,x-w/2,y1),colour,.8)
   const fx=r.rz*w/2,fz=-r.rx*w/2,q=at(r,x,0)
   quad([q[0]-fx,y0,q[2]-fz],[q[0]+fx,y0,q[2]+fz],[q[0]+fx,y1,q[2]+fz],[q[0]-fx,y1,q[2]-fz],colour,.65)
  }
  // Lines 1 and 2 out of doors: gravel from wall to wall round both tracks, and a trough with concrete lids for the cables
  // beside each, on the side with room (photos: infrastructure.js). It sinks to the slab where a station or a bridge begins.
  const low=r=>!!(r.stn||r.deck||r.span)
  // Share the colour of a row with both adjacent spans. Random flat
  // colours per strip made rectangular patches below the fence.
  function vergeGrass(a,b,u,v,fa,fb){
   // Interpolate across small, shared samples rather than a single
   // yellow quad the full width of the roadway.
   const off=col.length,steps=4
   for(let i=0;i<steps;i++){
    const A=k=>[lerp(a[u],a[v],k/steps),fa],B=k=>[lerp(b[u],b[v],k/steps),fb]
    strip(a,b,A(i),A(i+1),B(i),B(i+1),BANK[0])
   }
   for(let i=off;i<col.length;i+=3)dry(i,p[i],p[i+2])
  }
  function gravel(a,b,deck){
   kind='floor'
   const across=r=>{
    const [n,f]=r.o1<0?[r.o1,0]:[0,r.o1],[hn,hf]=r.o1<0?[r.h1,r.h]:[r.h,r.h1],d=low(r)?.74:.26,m=(n+f)/2
    return [[Math.min(r.cL,n-1.9),hn-d-.1],[n-1.8,hn-d],[n+Math.min(1.8,m-n),hn-d],[m,(hn+hf)/2-d-(f-n>5?.06:0)],[f-Math.min(1.8,f-m),hf-d],[f+1.8,hf-d],[Math.max(r.cR,f+1.9),hf-d-.1]]
   }
   const A=across(a),B=across(b)
   for(let i=0;i<6;i++)strip(a,b,A[i],A[i+1],B[i],B[i+1],deck?BRIDGE_FLOOR:onAllen(a.s)?(i===2||i===3?ALLEN.stone:ALLEN.bed):PEBBLE)
   if(low(a)||low(b))return
   const joint=Math.floor(a.s/8)%2,room=r=>Math.abs(r.o1)>6.4
   for(const t of [0,1]){
    const spot=r=>{
     const x=t?r.o1:0,g=Math.sign((t?0:r.o1)-x)||1,wall=g>0?x-r.cL:r.cR-x
     return room(r)?[x,g]:wall>2.75?[x,-g]:null
    }
    const u=spot(a),v=spot(b);if(!u||!v||u[1]!==v[1])continue
    const ya=(t?a.h1:a.h)-.13,yb=(t?b.h1:b.h)-.13,g=u[1],p=d=>[u[0]+g*d,ya],q=d=>[v[0]+g*d,yb],foot=([x,y])=>[x,y-.25]
    strip(a,b,p(2.02),p(2.5),q(2.02),q(2.5),onAllen(a.s)?ALLEN.path:joint?COPE:LIDS,onAllen(a.s)&&joint?.95:1)
    strip(a,b,foot(p(2.02)),p(2.02),foot(q(2.02)),q(2.02),SEAM,.75)
    strip(a,b,foot(p(2.5)),p(2.5),foot(q(2.5)),q(2.5),SEAM,.85)
   }
  }
  for(const [a,b] of c.pairs){
   if(a.cov!==b.cov){kind='portal';mouth(a.cov?b:a,a.cov?a:b,quad,caps,b.cov?-1:1);continue}
   if(b.s-a.s<.05)continue
   const start=p.length/3
   const open=!a.cov,apron=Math.min(a.depth,b.depth)<16
   // The common deck follows the original row pair, even where farRails
   // eases the second track into a station at a different chainage.
   const slab=open&&(a.br||b.br)&&route.section((a.s+b.s)/2)==='bridge'
   if(open||apron){
    kind='floor'
    const fa=a.h-FLOOR,fb=b.h-FLOOR
    // grass between the fence and Allen Road, as the photos in infrastructure.js show; elsewhere yards share the floor
    const verge=open&&!a.stn&&!b.stn&&verges&&a.s>verges[0]&&a.s<verges[1]
    if(verge){
     vergeGrass(a,b,'L','cL',fa,fb)
     strip(a,b,[a.cL,fa],[a.cR,fa],[b.cL,fb],[b.cR,fb],slab?BRIDGE_FLOOR:GRAVEL)
     vergeGrass(a,b,'cR','R',fa,fb)
    }
    else strip(a,b,[a.L,fa],[a.R,fa],[b.L,fb],[b.R,fb],slab?BRIDGE_FLOOR:a.stn?SLAB:GRAVEL)
    if(open&&!(low(a)&&low(b)))gravel(a,b,slab)
   }
   if(!open){
    kind='ground'
    // the lid over the tunnel
    for(let m=0;m<4;m++){
     const x=(r,u)=>lerp(r.L,r.R,u),q=(r,u)=>[x(r,u),Math.max(ground(r,x(r,u)),r.h+LID)]
     strip(a,b,q(a,m/4),q(a,(m+1)/4),q(b,m/4),q(b,(m+1)/4),tint(a.x+m*9,a.z,GREENS))
    }
   }
   const deck=a.deck&&b.deck,boxed=!open&&a.br&&b.br
   if(boxed){
    for(const sg of ['L','R'])strip(a,b,[a[sg],a.h-1.6],[a[sg],a.h+LID],[b[sg],b.h-1.6],[b[sg],b.h+LID],CUT,.85)
   }
   if(deck||boxed){
    kind='deck'
    const ua=a.h-1.6,ub=b.h-1.6
    strip(a,b,[a.L,ua],[a.R,ua],[b.L,ub],[b.R,ub],UNDER)
    kind='ground'
    for(let m=0;m<2;m++){
     const q=(r,u)=>{const x=lerp(r.L,r.R,u);return at(r,x,ground(r,x))}
     land(q(a,m/2),q(a,(m+1)/2),q(b,(m+1)/2),q(b,m/2),tint(a.x,a.z+m,GREENS))
    }
    if(deck&&!a.span&&Math.floor(a.s/24)!==Math.floor(b.s/24))for(const u of [-2,2]){
     const x=(a.cL+a.cR)/2+u,q=at(a,x,0)
     if(!roadAt.has(cell(q[0],q[2],8))&&a.h-1.6-ground(a,x)>1)upright(a,x,ground(a,x),a.h-1.6,.9,SEAM)
    }
   }
   for(const [name,sg] of [['left',-1],['right',1]]){
    const A=a[name],B=b[name]
    if(deck){
     kind='wall'
     for(const [y0,y1,colour] of [[-1.6,-FLOOR,SEAM],[-FLOOR,.9,CUT]])strip(a,b,[A.x,a.h+y0],[A.x,a.h+y1],[B.x,b.h+y0],[B.x,b.h+y1],colour,.85)
    }else if(open){
     kind='wall'
     strip(a,b,A.q[0],A.q[1],B.q[0],B.q[1],CUT,sg<0?.92:.8)
     if(A.run||B.run){
      kind='slope'
      slope(a,b,A.q,B.q,sg)
      strip(a,b,[A.q[1][0]-sg*.12,A.q[1][1]+.12],[A.q[1][0]+sg*.25,A.q[1][1]+.12],[B.q[1][0]-sg*.12,B.q[1][1]+.12],[B.q[1][0]+sg*.25,B.q[1][1]+.12],COPE)
     }
     // the fence at the top, over a parapet where the ground is low
     if(!exitGap(a,name)&&!exitGap(b,name)){
      kind='fence'
      let ta=A.q[2],tb=B.q[2]
      if(!A.run&&!B.run&&Math.min(A.T-a.h,B.T-b.h)<.9){
       const ya=Math.max(A.T,a.h+.9),yb=Math.max(B.T,b.h+.9)
       strip(a,b,[A.x,a.h-FLOOR],[A.x,ya],[B.x,b.h-FLOOR],[B.x,yb],CUT,.88)
       ta=[A.x,ya];tb=[B.x,yb]
      }
      for(const y of [.55,1.15])strip(a,b,[ta[0],ta[1]+y],[ta[0],ta[1]+y+.09],[tb[0],tb[1]+y],[tb[0],tb[1]+y+.09],IRON)
      upright(a,ta[0],ta[1],ta[1]+1.24,.11,IRON)
     }
    }else if(apron&&!boxed){
     kind='wall'
     strip(a,b,[A.x,a.h-FLOOR],[A.x,A.T],[B.x,b.h-FLOOR],[B.x,B.T],SEAM,.8)
    }
    // ground beyond, from the very points where the wall or slope ends
    kind='ground'
    // Sample the valley road verge between the coarse terrain rows.
    const samples=apronAt(a)
    for(let m=1;m<samples.length;m++){
     const q=(r,S,o)=>{const x=S.q[2][0]+sg*o;return [x,o?ground(r,x):S.q[2][1]]}
     const at2=(r,v)=>at(r,v[0],v[1])
     land(at2(a,q(a,A,samples[m-1])),at2(a,q(a,A,samples[m])),at2(b,q(b,B,samples[m])),at2(b,q(b,B,samples[m-1])),tint(a.x+sg*m*17,a.z+m*5,GREENS))
    }
    // a barrier between the tracks and whatever shares the floor; at a platform a screen
    const core=sg<0?'cL':'cR'
    if(open&&Math.abs(A.x-a[core])>2&&!(sg<0&&yard?.open(a.s))&&!(wilson&&sg>0&&a.s>9390&&a.s<10325)){
     kind='barrier'
     const x0=a[core],x1=b[core],tall=a.stn?1.9:.85
     strip(a,b,[x0,a.h-FLOOR],[x0,a.h-FLOOR+tall],[x1,b.h-FLOOR],[x1,b.h-FLOOR+tall],!a.stn&&onAllen(a.s)?ALLEN.wall:SCREEN,.85)
     if(a.stn){strip(a,b,[x0,a.h+2.4],[x0,a.h+2.52],[x1,b.h+2.4],[x1,b.h+2.52],IRON);upright(a,x0,a.h+1.1,a.h+2.52,.12,IRON)}
     else{
      upright(a,x0,a.h+.1,a.h+1.5,.09,IRON)
      for(const y of [.62,1.46])strip(a,b,[x0,a.h+y],[x0,a.h+y+.04],[x1,b.h+y],[x1,b.h+y+.04],IRON)
     }
    }
   }
   // rails of both tracks, and the far track's ballast and sleepers where the near ones are not drawn
   if(open||apron){
    const near=[a,b],far=farRails(a,b)
    for(const t of [0,1]){
     if(t!==own&&!far)continue
     const [a,b]=t===own?near:far
     if(b.s-a.s<.01)continue
     const xa=t?a.o1:0,xb=t?b.o1:0,ya=t?a.h1:a.h,yb=t?b.h1:b.h
     kind='floor'
     const bed=t===own?-.52:-.4,stony=open&&!low(a)&&!low(b)
     // Preserve the station join and existing ballast limits. Allow the
     // same 6 m apron as the occupied track where the two spans are apart.
     const w=slab&&t!==own&&Math.min(Math.abs(a.o1),Math.abs(b.o1))>6.4?3:1.7
     if(!stony)strip(a,b,[xa-w,ya+bed],[xa+w,ya+bed],[xb-w,yb+bed],[xb+w,yb+bed],slab?BRIDGE_FLOOR:BALLAST)
     kind='rail'
     for(const e of [-.7845,.7845])strip(a,b,[xa+e-.033,ya],[xa+e+.033,ya],[xb+e-.033,yb],[xb+e+.033,yb],RAIL)
     if(t===own)continue
     // At a shallow angle the polished head alone disappears into
     // the ballast. Continue the dark steel down to the sleepers.
     for(const e of [-.7845,.7845])for(const side of [-1,1]){
      const x=xa+e,z=xb+e
      strip(a,b,[x+side*.033,ya],[x+side*.012,ya-.16],[z+side*.033,yb],[z+side*.012,yb-.16],slab?0x707b82:0x503b32)
     }
     // End the power rail separately where the platform spacing
     // leaves its mapped alignment. Never sweep it across a train path.
     const clear=(r,q)=>!r.stn&&Math.abs(r.o1)>=Math.abs(q.o1)
     if(clear(a,near[0])&&clear(b,near[1])&&!(wilson&&t===0&&powerGap(a.s,b.s))){
      const g=Math.sign(xa-(own?a.o1:0))||1,u=xa+g*1.24,v=xb+g*1.24
      strip(a,b,[u-.0675,ya+.224],[u+.0675,ya+.224],[v-.0675,yb+.224],[v+.0675,yb+.224],POWER)
      strip(a,b,[u-g*.0675,ya+.1],[u-g*.0675,ya+.224],[v-g*.0675,yb+.1],[v-g*.0675,yb+.224],POWER)}
     const pitch=stony&&!slab?.61:10/7,half=slab?(pitch-.026)/2:stony?.1:.14,long=slab?1.135:stony?1.25:1.13
     for(let n=Math.ceil(a.s/pitch);n*pitch<b.s;n++){
      const lay=s=>{const u=(s-a.s)/(b.s-a.s),x=lerp(xa,xb,u),y=lerp(ya,yb,u)-(slab?.15:.16);return [[x-long,y],[x+long,y],u]}
      const one=lay(n*pitch-half),two=lay(n*pitch+half)
      const P=(q,v)=>{const u=q[2],m=at(a,v[0],v[1]),o=at(b,v[0],v[1]);return [lerp(m[0],o[0],u),v[1],lerp(m[2],o[2],u)]}
      quad(P(one,one[0]),P(one,one[1]),P(two,two[1]),P(two,two[0]),slab?BRIDGE_PAD:stony?TIES[n&3]:TIE)
      if(!slab)continue
      // TTC Asset Management Plan 2024 ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§8.2.4.1, fig. 8-6: the viaduct
      // rails clip directly to concrete beams. Match trackbed's paired
      // fastenings with just their two visible faces on the far track.
      for(const e of [-1,1])for(const r of [-.7845,.7845]){
       const z=(n+e/4)*pitch
       const face=(w,d,h,col)=>{
        const corner=(dx,dz)=>{
         const u=(z+dz-a.s)/(b.s-a.s),y=lerp(ya,yb,u)+h
         const m=at(a,xa+r+dx,y),o=at(b,xb+r+dx,y)
         return [lerp(m[0],o[0],u),y,lerp(m[2],o[2],u)]
        }
        quad(corner(-w,-d),corner(w,-d),corner(w,d),corner(-w,d),col)
       }
       face(.165,.11,-.104,0x232328)
       face(.1275,.09,-.0785,0x555259)
      }
     }
    }
   }
   if(a.chamber&&b.chamber){
    for(let j=start;j<p.length/3;j+=4){
     const type=kinds[j/2]
     if(type!=='rail'&&type!=='floor')continue
     covered.push([j,j+4])
     for(let n=j;n<j+4;n++){
      const w=n*3,f=pool(a.s+(p[w]-a.x)*a.rz-(p[w+2]-a.z)*a.rx)
      // The red channel also carries the gravel texture flag.
      const flag=col[w]>1.5?2:0
      col[w]=flag+(col[w]-flag)*f;col[w+1]*=f;col[w+2]*=f
     }
    }
   }
  }
  for(const [a,b] of c.pairs){
   if(b.s-a.s<.05)continue
   if(a.chamber&&b.chamber)chamber(a,b)
   const v=a.span??b.span
   if(v&&v.kind!=='gallery')carry(v,a,b)
  }
  // Rosedale Valley. The subway crosses on its own enclosed concrete arch,
  // not the Bloor Street bridge. Two rows of capped skylights (UrbanToronto,
  // June 2016). Spacing, curve and light transmission are estimates.
  function chamber(a,b){
   kind='deck'
   const L=b.s-a.s,atU=(t,x,y)=>{
    const point=r=>at(r,r.o1/2+x,r.h+y),A=point(a),B=point(b)
    return [lerp(A[0],B[0],t),lerp(A[1],B[1],t),lerp(A[2],B[2],t)]
   }
   // Split at each light well and spandrel. A cut can straddle a chunk boundary.
   const centre=(gallery.piers[0]+gallery.piers[1])/2,radius=gallery.piers[1]-gallery.piers[0]
   const cuts=[a.s,b.s]
   for(const side of [-1,1])for(const d of [radius-2,radius+3]){
    const s=centre+side*d
    if(s>a.s&&s<b.s)cuts.push(s)
   }
   for(let s=Math.floor(a.s/12)*12;s<b.s;s+=12)
    for(const d of [0,3,4,8,9,11.4])if(s+d>a.s&&s+d<b.s)cuts.push(s+d)
   cuts.sort((a,b)=>a-b)
   for(let i=1;i<cuts.length;i++){
    const s=cuts[i-1],t=cuts[i],m=(s+t)/2,k=m%12
    const A=(x,y)=>atU((s-a.s)/L,x,y),B=(x,y)=>atU((t-a.s)/L,x,y)
    const strip=(x,y,X,Y,colour,f=1,g=f)=>{
     quad(A(x,y),A(X,Y),B(X,Y),B(x,y),colour,f)
     if(f!==g)for(let n=col.length-6;n<col.length;n++)col[n]*=g/f
    }
    const pane=k>4&&k<8
    const start=p.length/3
    strip(-1.27,5.42,1.27,5.42,UNDER)
    for(const side of [-1,1]){
     const edge=(x,y,X,Y,c,f,g)=>strip(side*x,y,side*X,Y,c,f,g)
     const wall=(y,Y,c,l)=>edge(5.21,y,5.21,Y,c,l*pool(s),l*pool(t))
     wall(-.8,.92,0x5a5957,.78)
     wall(.92,4.36,k>11.4?0x88867e:0xa19d93,.94)
     edge(5.21,4.36,4.18,5.42,0x918e84,.76*pool(s),.76*pool(t))
     edge(3.39,5.42,4.18,5.42,UNDER)
     edge(1.27,5.42,3.39,5.42,pane?0xd4dfe2:UNDER,pane?[1.05,.67,.21][tod]:1)
     for(const y of [1.02,1.23])edge(5.12,y,5.12,y+.079,IRON)
    }
    cover(start)
    strip(-3.65,6.04,3.65,6.04,0xa39c8e)
    for(const side of [-1,1]){
     const edge=(x,y,X,Y,c,l)=>strip(side*x,y,side*X,Y,c,l)
     const concrete=k>11.4?0xb3a997:0xbdb4a3
     edge(5.62,-1.61,5.62,4.07,concrete,.88)
     // Quarter round, tangent to both the parapet and the roof slab.
     edge(5.62,4.07,5.47,4.82,concrete,.94)
     edge(5.47,4.82,5.04,5.46,concrete,1)
     edge(5.04,5.46,4.4,5.89,concrete,1.05)
     edge(4.4,5.89,3.65,6.04,0xada594,1.1)
     if(pane){
      edge(1.16,6.04,1.27,6.14,SEAM)
      edge(1.27,6.14,3.39,6.14,0xd4d6d0)
      edge(3.39,6.14,3.5,6.04,SEAM)
      const end=P=>quad(P(side*1.16,6.04),P(side*1.27,6.14),P(side*3.39,6.14),P(side*3.5,6.04),SEAM)
      if(s%12===4)end(A)
      if(t%12===8)end(B)
     }
    }
    // The open spandrels run up to the deck from the curved ribs below.
    // Leave the road under the crown clear across its entire width.
    const rise=z=>-1.64-11.8*((z-centre)/radius)**2
    if(Math.abs(m-centre)>radius-2){
     // Extend the abutments well into the estimated valley banks.
     if(Math.abs(m-centre)<radius+3){
      const foot=gallery.floor-a.h-4
      for(const x of [-5.43,5.43])strip(x,foot,x,-1.58,SLAB,.82)
      for(const [P,z] of [[A,s],[B,t]])if(Math.abs(z-centre)===radius-2||Math.abs(z-centre)===radius+3)
       quad(P(-5.43,foot),P(5.43,foot),P(5.43,-1.58),P(-5.43,-1.58),SEAM)
     }
     continue
    }
    const y=rise(s),Y=rise(t)
    for(const side of [-1,1]){
     const x=side*4.92,X=side*3.54
     for(const w of [x,X]){
      quad(A(w,y),A(w,y-1.12),B(w,Y-1.12),B(w,Y),COPE,.88)
      if(k>11.4)quad(A(w,y),A(w,-1.6),B(w,-1.6),B(w,Y),SLAB)
     }
     quad(A(x,y),A(X,y),B(X,Y),B(x,Y),SLAB)
     quad(A(x,y-1.12),A(X,y-1.12),B(X,Y-1.12),B(x,Y-1.12),UNDER)
     if(k>11.4){
      for(const [P,h] of [[A,y],[B,Y]])quad(P(x,h),P(X,h),P(X,-1.6),P(x,-1.6),SEAM)
     }
    }
   }
  }

  /** what carries the line over a valley, between two rows */
  function carry(v,a,b){
   // a point u of the way from a to b, x metres right of the middle between the tracks
   const P=(u,x,y)=>{const m=at(a,a.o1/2+x,y),n=at(b,b.o1/2+x,y);return [lerp(m[0],n[0],u),y,lerp(m[2],n[2],u)]}
   const h=u=>lerp(a.h,b.h,u),half=r=>(r.R-r.L)/2
   const band=(x0,y0,x1,y1,xb0,yb0,xb1,yb1,u0,u1,colour,light)=>quad(P(u0,x0,y0),P(u0,x1,y1),P(u1,xb1,yb1),P(u1,xb0,yb0),colour,light)
   /** a block standing across the line at u */
   function block(u,x0,x1,y0,y1,along,colour){
    const d=along/(b.s-a.s),p=u-d,q=u+d
    for(const [w,light] of [[p,.82],[q,.92]])quad(P(w,x0,y0),P(w,x1,y0),P(w,x1,y1),P(w,x0,y1),colour,light)
    for(const [x,light] of [[x0,.7],[x1,1]])quad(P(p,x,y0),P(q,x,y0),P(q,x,y1),P(p,x,y1),colour,light)
    quad(P(p,x0,y1),P(p,x1,y1),P(q,x1,y1),P(q,x0,y1),colour,1.1)
   }
   const u0=Math.max(0,(v.s0-a.s)/(b.s-a.s)),u1=Math.min(1,(v.s1-a.s)/(b.s-a.s))
   if(u1-u0<.01)return
   // the girders under the track's own deck
   kind='deck'
   const deep=v.kind==='arch'?3:v.kind==='girder'?4:3.6,wa=half(a)-.25,wb=half(b)-.25
   for(const sg of [-1,1])band(sg*wa,h(u0)-deep,sg*wa,h(u0)-1.6,sg*wb,h(u1)-deep,sg*wb,h(u1)-1.6,u0,u1,v.kind==='arch'?STEEL:SEAM,.8)
   const piers=v.piers.map(s=>(s-a.s)/(b.s-a.s)).map((u,i)=>[u,i]).filter(([u])=>u>=0&&u<1)
   if(v.kind==='girder')for(const [u] of piers){
    const w=half(a)-1,low=v.floor-2
    block(u,-w,w,low,h(u)-4.6,1.3,SLAB);block(u,-w-.5,w+.5,h(u)-4.6,h(u)-3.9,1.7,COPE)
   }
   if(v.kind!=='arch')return
   const road=v.deck,W=13,RIB=10.5,spring=v.floor+8,crown=road-2.9,P0=v.piers
   // under the road: its floor, the deep edge girders, a cross beam at every row
   kind='deck'
   band(-W,road-1.1,W,road-1.1,-W,road-1.1,W,road-1.1,u0,u1,UNDER,1)
   band(-W,road-.12,W,road-.12,-W,road-.12,W,road-.12,u0,u1,SLAB,1)
   for(const sg of [-1,1])band(sg*W,road-2.6,sg*W,road,sg*W,road-2.6,sg*W,road,u0,u1,STEEL,.95)
   block(u0,-W,W,road-2,road-1.1,.35,STEEL)
   // the barrier along both edges of the road
   kind='parapet'
   for(const sg of [-1,1]){
    band(sg*W,road+3.3,sg*W,road+3.45,sg*W,road+3.3,sg*W,road+3.45,u0,u1,IRON,1)
    for(let n=0;n<3;n++){const u=u0+(u1-u0)*n/3;block(u,sg*W-.05,sg*W+.05,road,road+3.4,.05,IRON)}
   }
   kind='deck'
   // the steel arches, pier to pier, either side of the train, and the posts that stand on them
   const arch=s=>{
    let i=0
    while(i<P0.length-2&&s>P0[i+1])i++
    const t=(s-P0[i])/(P0[i+1]-P0[i]),rise=(crown-spring)*(P0[i+1]-P0[i]<60?.8:1)
    return spring+rise*(1-(2*t-1)**2)
   }
   const cuts=[u0,u1,...piers.map(([u])=>u).filter(u=>u>u0&&u<u1)].sort((x,y)=>x-y)
   for(let n=1;n<cuts.length;n++){
    const p=cuts[n-1],q=cuts[n],s0=lerp(a.s,b.s,p),s1=lerp(a.s,b.s,q),mid=(s0+s1)/2
    if(mid<P0[0]||mid>P0.at(-1))continue
    const y0=arch(s0),y1=arch(s1)
    for(const x of [-RIB,RIB]){
     band(x,y0-1.7,x,y0,x,y1-1.7,x,y1,p,q,STEEL,.9)
     band(x-.6,y0-1.7,x+.6,y0-1.7,x-.6,y1-1.7,x+.6,y1-1.7,p,q,STEEL,.65)
     band(x-.6,y0,x+.6,y0,x-.6,y1,x+.6,y1,p,q,STEEL,1.15)
    }
   }
   if(a.s>P0[0]&&a.s<P0.at(-1)){
    const y=arch(a.s)
    for(const x of [-RIB,RIB])if(road-2.6-y>.5)block(0,x-.3,x+.3,y,road-2,.3,STEEL)
    // bracing between the two ribs, under the track
    if(y<h(0)-4)block(0,-RIB,RIB,y-1.2,y-.7,.25,STEEL)
   }else block(0,-RIB-.4,-RIB+.4,v.floor-2,road-2,.4,STEEL),block(0,RIB-.4,RIB+.4,v.floor-2,road-2,.4,STEEL)
   for(const [u,i] of piers){
    block(u,-14.5,14.5,v.floor-2,v.floor+3,5.5,STONE)
    block(u,-13.5,13.5,v.floor+3,h(u)-3,4,STONE)
    block(u,-14,14,h(u)-3,h(u)-2.2,4.5,COPE)
    // above the track's deck only the two outer shafts, clear of the trains
    for(const sg of [-1,1])block(u,Math.min(sg*9.4,sg*13.2),Math.max(sg*9.4,sg*13.2),h(u)-2.2,road-1.1,3,STONE)
   }
  }
  kind='deck'
  if(c.bloor)for(const span of c.bloor)drawBloor(span,quad)
  // the streets and lanes
  for(const {road,a,b,n} of c.roads){
   if(road.bloor||road.island||road.attached)continue
   if(road.yorkdale){
    if(n===1){kind='deck';drawYorkdale(road,quad,detail)}
    continue
   }
   if(wilson&&road.kind==='foot'&&road.bridge&&Math.abs(road.p[0][0]+5831.5)<.2&&Math.abs(road.p[0][2]+10475.4)<.2){
    if(n===1){kind='deck';yardWalk(road,localMesh,quad,detail)}
    continue
   }
   const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)
   if(l<.05)continue
   const nx=-dz/l,nz=dx/l,w=road.w/2
   const P=(q,o,y=0)=>{
    if(road.mouth?.node===q){
     const end=o===0?road.mouth.at:o<0?road.mouth.left:road.mouth.right
     return [end[0],end[1]+y,end[2]]
    }
    const edge=road.edges?.get(q)
    return [q[0]+(edge?edge[0]:nx)*o,q[1]+y,q[2]+(edge?edge[1]:nz)*o]
   }
   const band=(o0,o1,y,colour,light=1,from=a,to=b)=>quad(P(from,o0,y),P(from,o1,y),P(to,o1,y),P(to,o0,y),colour,light)
   const wall=(o,y0,y1,colour,light)=>quad(P(a,o,y0),P(a,o,y1),P(b,o,y1),P(b,o,y0),colour,light)
   const near=verges&&road.kind==='lane'&&locate((a[0]+b[0])/2,(a[2]+b[2])/2,1)
   const allen=near&&near.d<48&&onAllen(near.row.s)
   kind=road.bridge?'deck':'road'
   if(road.mouth&&(a===road.mouth.node||b===road.mouth.node)){
    band(-w,0,0,0x53565a);band(0,w,0,0x53565a)
   }else band(-w,w,0,road.kind==='foot'?0x96948c:allen?ALLEN.road:road.kind==='lane'?0x46494e:0x53565a)
   // Ordinary unsplit two-lane roadway quads only. Store offsets so the
   // renderer can add tyre wear without changing collision or source colours.
   if(!allen&&(road.kind==='lane'||road.kind==='major')&&w>=2.9&&w<=5.5&&!road.mouth)wear.push(col.length-12)
   const low=G((a[0]+b[0])/2,-(a[2]+b[2])/2),raised=road.bridge||(a[1]+b[1])/2-low>1.2
   if(allen&&!road.bridge&&!raised){
    const side=near.across*(nx*near.row.rx+nz*near.row.rz)>0?-1:1
    band(side*w,side*(w+.65),-.015,ALLEN.sand)
   }
   if(road.kind==='lane'||road.kind==='major'){
    kind='paint'
    if(!road.openEdge?.has(a)&&!road.openEdge?.has(b))band(-w+.5,-w+.66,.02,0xd8b64a)
    band(w-.66,w-.5,.02,0xd9d9d2)
    if(n%2)band(-.08,.08,.02,0xd9d9d2)
   }
   // The lower valley road has gravel verges. Raised ramps use retaining walls.
   if(road===valley?.road&&n>valley.start&&n<=valley.end){
    kind='paint'
    band(-.07,.07,.025,0xe9bb5d)
    for(const side of [-1,1]){
     const x=w*side
     band(x-side*.45,x-side*.32,.02,0xe4e1d7)
     band(x,x+side*.7,0,GRAVEL)
     wall(x+side*.7,-1,0,GRAVEL)
    }
   }else if(road.soffit){
    kind='deck'
    const lo=road.soffit[n-1]-a[1],hi=road.soffit[n]-b[1]
    for(const o of [-w,w])quad(P(a,o,lo),P(a,o),P(b,o),P(b,o,hi),WALL,.82)
    quad(P(a,-w,lo),P(a,w,lo),P(b,w,hi),P(b,-w,hi),UNDER,.7)
   }else if(road.fill){
    for(const o of [-w,w])quad(P(a,o,Math.min(-.3,road.fill[n-1]-a[1]-1)),P(a,o),P(b,o),P(b,o,Math.min(-.3,road.fill[n]-b[1]-1)),WALL,.82)
   }else if(ramped.has(b)){
    kind='ramp'
    for(const o of [-w,w]){
     quad(P(a,o,road.base[n-1]-a[1]),P(a,o),P(b,o),P(b,o,road.base[n]-b[1]),CUT,.85)
     wall(o,0,.8,COPE,.9)
    }
   }else if(raised){
    const d=road.kind==='foot'?.4:.9
    kind='deck'
    band(-w,w,-d,UNDER)
    if(road.piers?.has(a)){
     const bottom=G(a[0],-a[2])-a[1]-.6
     const post=(half,depth,y0,y1)=>{
      const corner=(x,z,y)=>[a[0]+nx*x+dx/l*z,a[1]+y,a[2]+nz*x+dz/l*z]
      for(const sign of [-1,1]){
       const x=half*sign,z=depth*sign
       quad(corner(-x,z,y0),corner(x,z,y0),corner(x,z,y1),corner(-x,z,y1),SLAB,.78)
       quad(corner(x,z,y0),corner(x,-z,y0),corner(x,-z,y1),corner(x,z,y1),WALL,.75)
      }
      quad(corner(-half,-depth,y0),corner(-half,depth,y0),corner(half,depth,y0),corner(half,-depth,y0),UNDER)
     }
     post(1.05,.85,bottom,-d-.6)
     post(2.75,1,-d-.7,-d+.05)
    }
    for(const o of [-w,w]){
     if(road.sidewalks?.has(Math.sign(o))){
      sidewalk(road,n,Math.sign(o),P,quad,(a,b,c,d)=>{
       kind='parapet';quad(a,b,c,d,IRON,.9);kind='deck'
      })
      continue
     }
     wall(o,-d,0,SEAM,.85)
     kind='parapet';wall(o,0,road.kind==='foot'?1.2:1,road.kind==='foot'?IRON:COPE,.9);kind='deck'
    }
   }
  }
  kind='yard'
  if(wilson&&k===Math.floor(9900/CHUNK)){
   const mesh=localMesh(wilson.origin,wilson.right,quad)
   wilsonShop(mesh,detail,tod===2,snow,(a,b)=>drawSiding(a,b,quad,detail))
  }
  for(const plan of switches){
   const lo=k*CHUNK,hi=lo+CHUNK
   if(plan.last+2>lo&&plan.first-2<hi)drawWilsonLink(plan,route,quad,lo,hi,value=>{kind=value})
  }
  if(c.parked)drawStorage(c,quad,detail,tod===2,snow)
  if(davis!=null&&k===Math.floor(davis/CHUNK)){
   const mesh=localMesh(route.pos(0,0,davis),route.axis(davis)[1],quad)
   crossing(mesh.box,mesh.quad,detail,tod===2,snow)
   yardLights(mesh.box,mesh.quad,detail,tod===2)
   drawOffice(mesh.box,mesh.quad,detail,tod===2,snow)
   stationFences(mesh.box,mesh.quad,detail)
   drawCarhouse(mesh.box,mesh.quad,detail,tod===2,snow)
   shopLeads(mesh.P,(a,b)=>drawSiding(a,b,quad,detail))
  }
  for(const [a,b,siding,across=0] of c.yard){
   if(siding){
    const level=across>64||(!detail&&across>32)?-1:across>32?Math.min(detail,1):detail
    drawSiding(a,b,quad,level)
    continue
   }
   const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)
   if(l<.05)continue
   const nx=-dz/l,nz=dx/l,P=(q,o,y)=>[q[0]+nx*o,q[1]+y,q[2]+nz*o]
   quad(P(a,-1.5,-.3),P(a,1.5,-.3),P(b,1.5,-.3),P(b,-1.5,-.3),BALLAST)
   for(const e of [-.75,.75])quad(P(a,e-.05,-.12),P(a,e+.05,-.12),P(b,e+.05,-.12),P(b,e-.05,-.12),RAIL,.85)
  }
  kind='ground'
  for(const [i,j] of c.cells){
   const P=(a,b)=>[a*C,G(a*C,b*C)-.25,-b*C]
   // in halves where it is steep, so that the roads down there do not sink into it
   const y=[G(i*C,j*C),G((i+1)*C,j*C),G((i+1)*C,(j+1)*C),G(i*C,(j+1)*C)],m=soft&&Math.max(...y)-Math.min(...y)>2.5?2:1
   for(let u=0;u<m;u++)for(let v=0;v<m;v++)land(P(i+u/m,j+v/m),P(i+(u+1)/m,j+v/m),P(i+(u+1)/m,j+(v+1)/m),P(i+u/m,j+(v+1)/m),tint(i*C,-j*C,GREENS))
  }
  kind='water'
  for(const [a,b,w] of c.water){
   const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)
   if(l<.05)continue
   const nx=-dz/l*w/2,nz=dx/l*w/2,P=(q,o,m)=>[q[0]+nx*o+dx/l*m,q[1],q[2]+nz*o+dz/l*m]
   quad(P(a,-1,-1),P(a,1,-1),P(b,1,1),P(b,-1,1),WATER)
  }
  // where a tree stands, its height and the radius of its crown; surroundings.js draws it
  const planted=[]
  for(const [e,n,belt,layer,wood] of c.trees){
   if(wood===2&&!detail)continue
   const ground=G(e,n)-.2,u=hash(e,n)
   if(valley&&valley.near(e,-n))continue
   if(bloorSpans.some(({a,dx,dz,length})=>{
    const x=e-a[0],z=-n-a[2],s=x*dx+z*dz
    return s>-4&&s<length+4&&Math.abs(x*dz-z*dx)<16
   }))continue
   let h=wood?6+u*5:belt?7+u*6:5+u*5
   // under a bridge they stop short of it
   const l=locate(e,-n,1)
   if(l&&l.row.br&&Math.abs(l.across-l.row.o1/2)<19)h=Math.min(h,l.row.h-4.5-ground)
   if(h<3)continue
   if(layer!=null&&l){
    // Anchor to the inclined face, not the terrain above the cutting.
    const wall=l.across<0?l.row.left:l.row.right
    const inset=Math.abs(l.across-wall.x)
    const base=wall.run>inset?lerp(wall.q[1][1],wall.q[2][1],inset/wall.run):ground
    h=[3.6,5.9,8.1][layer]+u*(layer+2)
    planted.push([e,base-h*.29,-n,h,h*.42])
   }else if(wood)planted.push([e,ground,-n,h,h*.42,1])
   else planted.push([e,ground-(belt?h*.13:0),-n,h,h*.42])
  }
  let sky
  if(covered.length){
   sky=new Float32Array(p.length/3).fill(1)
   for(const [a,b] of covered)sky.fill(0,a,b)
  }
  return {p,col,idx,kinds,caps,bld:c.bld,trees:planted,sky,wear}
 }
 /** the wall over a tunnel mouth: from what lies below on the open side up to the ground over the tunnel */
 function mouth(open,cov,quad,caps,air){
  const r=open,{left,right}=r,floor=r.h-FLOOR,gate=r.gate??cov.gate,roof=gate===1?5.58:ROOF
  // the other track's opening is shut off in the dark a few metres in
  const o=own?0:r.o1,mineAt=own?r.o1:0,deep=(x,y)=>{const q=at(r,x,y),m=14*air;return [q[0]-r.rz*m,q[1],q[2]+r.rx*m]}
  const sg=Math.sign(o-mineAt)||-1,outer=o+sg*TUBE,inner=mineAt+sg*Math.max(TUBE,Math.abs(o-mineAt)-TUBE),brow=r.h+roof
  // a box with room for both (lineScene.js) draws the other track itself: nothing may stand across it
  if(gate===1||Math.abs(o-mineAt)>=SHARED){
   quad(deep(inner,floor),deep(outer,floor),deep(outer,brow),deep(inner,brow),0x101214)
   quad(at(r,outer,floor),deep(outer,floor),deep(outer,brow),at(r,outer,brow),0x26292c)
   quad(at(r,inner,brow),at(r,outer,brow),deep(outer,brow),deep(inner,brow),0x1c1f22)
  }
  // and the driven track's, while its lining is too far off to be drawn
  caps.push({at:at(r,mineAt,r.h+2),facing:[r.rz*air,-r.rx*air],p:[deep(mineAt-TUBE,floor),deep(mineAt+TUBE,floor),deep(mineAt+TUBE,brow),deep(mineAt-TUBE,brow)]})
  const lid=x=>Math.max(ground(cov,x),cov.h+LID)
  // the ground line on either side, as the strips draw it
  const samples=apronAt(r)
  const line=(S,sg,base)=>x=>{
   const o=(x-base)*sg
   for(let m=1;m<samples.length;m++)if(o<=samples[m]){
    const q=i=>i?ground(S.r,base+sg*samples[i]):S.y
    return lerp(q(m-1),q(m),(o-samples[m-1])/(samples[m]-samples[m-1]))
   }
   return ground(S.r,x)
  }
  const openL=line({r,y:left.q[2][1]},-1,left.q[2][0]),openR=line({r,y:right.q[2][1]},1,right.q[2][0])
  const covL=line({r:cov,y:cov.left.T},-1,cov.L),covR=line({r:cov,y:cov.right.T},1,cov.R)
  const slope=(S,x)=>lerp(S.q[1][1],S.q[2][1],(x-S.q[1][0])/(S.q[2][0]-S.q[1][0]))
  const bottom=x=>x<r.L?(x>left.q[2][0]?slope(left,x):openL(x)):x>r.R?(x<right.q[2][0]?slope(right,x):openR(x)):floor
  const top=x=>x<cov.L?covL(x):x>cov.R?covR(x):lid(x)
  const holes=[0,r.o1].map(o=>[o-TUBE,o+TUBE])
  // Islington east has a third rectangular opening, with chamfered
  // corners. Carry the two webs to daylight only at wide shared boxes.
  // Narrow the inner reveals slightly on the smaller viaduct portals.
  const gap=Math.abs(r.o1)
  if(gate===2&&gap>6&&gap<SHARED){
   const l=Math.min(0,r.o1),h=Math.max(0,r.o1)
   const axis=Math.min(2.95,gap/2-.74),reveal=.29
   holes[0]=[l-TUBE,l+axis-reveal]
   holes[1]=[h-axis+reveal,h+TUBE]
   holes.push([l+axis+reveal,h-axis-reveal])
   const P=(x,y,z=0)=>{const p=at(r,x,y);return [p[0]-r.rz*z*air,p[1],p[2]+r.rx*z*air]}
   for(const [a,b] of holes){
    const cut=Math.min(.53,(b-a)*.32)
    for(const d of [-1,1]){
     const x=d<0?a:b,u=x-d*cut
     quad(P(x,brow-cut),P(x,brow),P(u,brow),P(x,brow-cut),WALL,.78)
     quad(P(x,brow-cut),P(u,brow),P(u,brow,.64),P(x,brow-cut,.64),WALL,.55)
     quad(P(x,floor),P(x,brow-cut),P(x,brow-cut,.64),P(x,floor,.64),WALL,.64)
    }
    quad(P(a+cut,brow),P(b-cut,brow),P(b-cut,brow,.64),P(a+cut,brow,.64),WALL,.48)
   }
  }
  const cuts=new Set([r.L,r.R,cov.L,cov.R,left.q[2][0],right.q[2][0],...holes.flat()])
  for(const o of samples){cuts.add(left.q[2][0]-o);cuts.add(right.q[2][0]+o);cuts.add(cov.L-o);cuts.add(cov.R+o)}
  const lo=Math.min(r.L,cov.L),hi=Math.max(r.R,cov.R)
  for(let x=lo;x<hi;x+=3)cuts.add(x)
  const xs=[...cuts].sort((a,b)=>a-b)
  for(let i=1;i<xs.length;i++){
   const a=xs[i-1],b=xs[i]
   if(b-a<.001)continue
   const mid=(a+b)/2,holed=holes.some(([u,v])=>mid>u&&mid<v)
   const y0=holed?r.h+roof:bottom(a+1e-4),y1=holed?r.h+roof:bottom(b-1e-4)
   const t0=Math.max(y0,top(a+1e-4)),t1=Math.max(y1,top(b-1e-4))
   if(t0-y0<.01&&t1-y1<.01)continue
   // the wing walls beside it are concrete too; a low step is only the grass
   const inside=mid>r.L&&mid<r.R||Math.max(t0-y0,t1-y1)>.6
   quad(at(r,a,y0),at(r,b,y1),at(r,b,t1),at(r,a,t0),inside?WALL:BANK[0],inside?.78:.9)
   if(inside)quad(at(r,a,t0-.22),at(r,b,t1-.22),at(r,b,t1+.06),at(r,a,t0+.06),COPE)
  }
  // a fence along its top, open where a ramp comes up to cross it
  const over=crest.filter(p=>(p[0]-r.x)**2+(p[2]-r.z)**2<3600).map(p=>(p[0]-r.x)*r.rx+(p[2]-r.z)*r.rz)
  for(let x=r.L;x<r.R;x+=4){
   const e=Math.min(r.R,x+4)
   if(over.some(u=>u>x-5.5&&u<e+5.5))continue
   quad(at(cov,x,lid(x)+1.05),at(cov,e,lid(e)+1.05),at(cov,e,lid(e)+1.14),at(cov,x,lid(x)+1.14),IRON)
   quad(at(cov,x-.05,lid(x)),at(cov,x+.05,lid(x)),at(cov,x+.05,lid(x)+1.14),at(cov,x-.05,lid(x)+1.14),IRON)
  }
 }
 return {build,chamberAt,locate,G,rows,stretches,chunks,buildings,roads,own,ramps,crest}
}
// Two Bloor crossings beside Line 2. OSM 8082883 and 5134869/301633824,
// with the paired footways on their outer edges. The sampled ground below
// is the valley floor. Deck levels and approach grades are visual estimates.
// Span references: historicbridges.org/bridges/browser/?bridgebrowser=ontario/
// bloorstreethumberriver/ and bloorstreetrosedalevalley/
function bloor(roads,edges){
 const find=(x,z,end)=>roads.find(r=>(end==null||Math.abs(r.p.at(-1)[0]-end)<.2)&&Math.hypot(r.p[0][0]-x,r.p[0][2]-z)<.2)
 const grade=(r,start,end)=>{
  const d=[0]
  for(let i=1;i<r.p.length;i++){
   const a=r.p[i-1],b=r.p[i]
   d.push(d[i-1]+Math.hypot(b[0]-a[0],b[2]-a[2]))
  }
  r.fill=r.p.map(p=>p[1])
  r.p.forEach((p,i)=>p[1]=lerp(start,end,d[i]/d.at(-1)))
 }
 const bridges=[]
 function fit(humber,deck,walks,approaches,y0,y1){
  if(!deck.concat(walks).every(r=>r?.bridge)||!approaches.every(([r])=>r))return
  const a=deck[0].p[0],b=deck.at(-1).p.at(-1)
  const length=Math.hypot(b[0]-a[0],b[2]-a[2]),dx=(b[0]-a[0])/length,dz=(b[2]-a[2])/length
  const along=p=>(p[0]-a[0])*dx+(p[2]-a[2])*dz
  const level=s=>lerp(y0,y1,s/length)
  const span={humber,deck,walks,a,b,dx,dz,length,level,along}
  for(const r of [...deck,...walks]){
   r.bloor=true
   for(const p of r.p)p[1]=level(along(p))+(r.kind==='foot'?.16:0)
  }
  for(const args of approaches)grade(...args)
  if(humber){
   // Two side streets meet the raised west approach. End their pavement
   // at the actual edge of Bloor so its retaining wall cannot cut them off.
   const [west,up,centre,down,east,last]=approaches.map(a=>a[0])
   east.w=centre.w
   const through=[west,centre,east,last]
   const normals=edges(through.flatMap((r,i)=>i?r.p.slice(1):r.p))
   for(const [i,r] of through.entries()){
    r.edges=normals
    if(i)normals.set(r.p[0],normals.get(through[i-1].p.at(-1)))
   }
   function mouth(side,prev,next,arrive){
    const node=arrive?side.p.at(-1):side.p[0]
    const edge=p=>{
     const [x,z]=normals.get(p)
     return [p[0]-x*centre.w/2,p[1],p[2]-z*centre.w/2]
    }
    ;(prev.openEdge??=new Set()).add(prev.p.at(-1))
    ;(next.openEdge??=new Set()).add(next.p[0])
    const at=edge(next.p[0])
    const corner=p=>{
     const b=edge(p),t=side.w/2/Math.hypot(b[0]-at[0],b[2]-at[2])
     return at.map((v,i)=>lerp(v,b[i],t))
    }
    const a=corner(prev.p.at(-2)),b=corner(next.p[1])
    side.mouth={node,at,left:arrive?b:a,right:arrive?a:b}
    const points=arrive?side.p.slice().reverse():side.p.slice()
    const length=[0]
    for(let i=1;i<points.length;i++){
     const p=i===1?at:points[i-1],q=points[i]
     length.push(length[i-1]+Math.hypot(q[0]-p[0],q[2]-p[2]))
    }
    points.forEach((p,i)=>p[1]=lerp(node[1],points.at(-1)[1],length[i]/length.at(-1)))
   }
   mouth(up,west,centre,true)
   mouth(down,centre,east,false)
  }
  bridges.push(span)
 }
 // TRCA Humber floodplain update, table 4-2, crossing 1: 90.90 m
 // https://trcaca.s3.ca-central-1.amazonaws.com/app/uploads/2022/03/11174712/Humber-Toronto-Floodplain.pdf#page=51
 // Model the road level as constant across the span. The approach grades
 // are estimates joining the existing road ends above the terrain.
 const top=90.9-76
 fit(true,[find(-9113.6,-516.5)],[find(-9110.2,-524.2),find(-8909.8,-413.5)],[
  [find(-9295.9,-591.7,-9231.3),20,16.25],[find(-9219.8,-607,-9231.3),14.5,16.25],
  [find(-9231.3,-568.4,-9220.4),16.25,15.8],[find(-9220.4,-563.8,-9214.7),15.8,14.5],
  [find(-9220.4,-563.8,-9179.1),15.8,15.55],[find(-9179.1,-546.6),15.55,top],
  [find(-8906.5,-421.7),top,15.16],[find(-8890.4,-414.6,-8743.6),15.16,17.5]
 ],top,top)
 fit(false,[find(840.5,-3069.7),find(912.8,-3135.9)],[find(849.2,-3061.4),find(832.8,-3078.5)],[
  [find(763.4,-3044.3,819.2),38.7,37.8],[find(819.2,-3051.3,840.5),37.8,37.6],
  [find(819.2,-3051.3,813.7),37.8,37],
  [find(933.6,-3155.3),37.3,37.2]
 ],37.6,37.3)
 return bridges
}

// Draw the roadway, raised sidewalks and arch ribs in one local frame so
// their joints stay together even when the mapped footways run backwards.
function drawBloor(span,quad){
 const {a,dx,dz,length:L,level,humber}=span
 const w=humber?7.2:10.4,edge=w+3,steel=humber?0x34383d:0x53645d
 const point=(s,x,h)=>[a[0]+s*dx-x*dz,level(s)+h,a[2]+s*dz+x*dx]
 const strip=(s,t,x,y,u,v,colour,shade=1)=>quad(point(s,x,y),point(s,u,v),point(t,u,v),point(t,x,y),colour,shade)
 function beam(s,t,x,w,y,z,d,colour){
  for(const side of [-1,1]){
   const e=x+side*w
   quad(point(s,e,y),point(t,e,z),point(t,e,z-d),point(s,e,y-d),colour,.87)
  }
  for(const h of [0,-d])quad(point(s,x-w,y+h),point(s,x+w,y+h),point(t,x+w,z+h),point(t,x-w,z+h),colour,h?.57:1)
 }
 const post=(s,x,width,depth,low,top,colour)=>{
  if(low>=top)return
  beam(s-depth,s+depth,x,width,top,top,top-low,colour)
  for(const q of [s-depth,s+depth])quad(point(q,x-width,low),point(q,x+width,low),point(q,x+width,top),point(q,x-width,top),colour,.78)
 }
 strip(0,L,-w,0,w,0,0x484b50)
 strip(0,L,-edge,-1.25,edge,-1.25,UNDER,.7)
 strip(0,L,-.09,.025,.09,.025,0xe9bb5d)
 for(const side of [-1,1]){
  const x=w*side,e=edge*side
  strip(0,L,x,0,x,.16,SEAM)
  strip(0,L,x,.16,e,.16,SLAB)
  strip(0,L,e,.16,e,-1.25,SEAM,.86)
  strip(0,L,e,-1.25,e,-1.48,steel)
  strip(0,L,x-side*.4,.02,x-side*.55,.02,0xe4e1d7)
  for(const h of [.24,.76,1.28])strip(0,L,e,h,e,h+.095,IRON)
  for(let s=0;s<L;s+=3.5)strip(s,Math.min(s+.13,L),e,.16,e,1.37,IRON)
  for(let s=0;s<L-3;s+=8)for(let lane=1;lane<(humber?2:3);lane++){
   const k=side*w*lane/(humber?2:3)
   strip(s,s+3,k,.02,k+.12,.02,0xe4e1d7)
  }
 }
 // Approximate pier stations. Keep Rosedale Valley Road under the crown.
 const joints=humber?[0,23,67.5,112,156.5,201,L]:[0,45,103,L]
 for(const s of joints){
  const end=s===0||s===L
  post(s,0,edge-.65,end?1.7:1.15,(humber?-3:12)-level(s),-1.6,STONE)
  post(s,0,edge,1.9,-2.25,-1.22,COPE)
 }
 for(let i=1;i<joints.length;i++){
  const s=joints[i-1],t=joints[i]
  const solid=!humber&&i!==2,rise=humber?Math.min(7,(t-s)*.16):solid?6:11
  const top=u=>-1.7-rise*(2*u-1)**2
  for(const side of [-1,1]){
   const x=side*(edge-1.5)
   for(let k=0;k<12;k++){
    const f=k/12,g=(k+1)/12,p=lerp(s,t,f),q=lerp(s,t,g),y=top(f),z=top(g)
    beam(p,q,x,.46,y,z,solid?.85:humber?.8:1.45,solid?STONE:steel)
    if(solid)quad(point(p,x,y),point(p,x,-1.25),point(q,x,-1.25),point(q,x,z),STONE)
    else if(k%2===0)post(p,x,.2,.21,y,-1.24,steel)
   }
  }
 }
}

// Follow Rosedale Valley Road under both bridges. The coarse height grid
// includes the high banks. Estimate a continuous grade between the surviving
// ends and blend the valley floor into the banks beyond the shoulders.
function rosedale(roads,edges){
 const road=roads.find(r=>!r.bridge&&r.kind==='street'&&r.p.some(([x,,z])=>Math.hypot(x-854,z+3131)<1))
 if(!road)return null
 const p=road.p,start=p.findIndex(q=>Math.hypot(q[0]-739.8,q[2]+3143.5)<.2),end=p.findIndex(q=>Math.hypot(q[0]-954.6,q[2]+3092)<.2)
 if(start<1||end<=start||!p.slice(start,end).every((q,i)=>q[0]<p[start+i+1][0]))return null
 const a=p[start],b=p[end],rise=b[1]-a[1]
 const level=x=>a[1]+rise*Math.max(0,Math.min(1,(x-790)/(b[0]-790)))
 for(let i=start+1;i<end;i++)p[i][1]=level(p[i][0])
 road.edges=edges(p.slice(start-1,end+2))
 function offset(x,z){
  if(x<a[0]-22||x>b[0]+22||z< -3180||z> -3040)return Infinity
  let i=start+1
  while(i<end&&p[i][0]<x)i++
  const u=p[i-1],v=p[i]
  const d=z-lerp(u[2],v[2],(x-u[0])/(v[0]-u[0]))
  return Math.hypot(d,Math.max(0,a[0]-x,x-b[0]))
 }
 function ground(x,z,h){
  const d=offset(x,z)
  if(d>=21)return h
  return lerp(level(x)-.55,h,Math.max(0,(d-13)/8))
 }
 return {road,start,end,ground,near:(x,z)=>offset(x,z)<11,samples:[0,6,14,20,26,32,38,45,52,58]}
}

// The 20 m ground grid misses the approaches to two Line 2 tunnel roofs.
// Match the retained road ends and spread the climb back from the roof.
// Estimated elevations in game metres, anchored to the mapped ways.
function lidRoads(roads,edges,G,locate){
 const near=(p,x,z)=>Math.hypot(p[0]-x,p[2]-z)<.2
 const find=(x,z,n)=>roads.find(r=>!r.bridge&&r.p.length===n&&near(r.p[0],x,z))
 function grade(r,from,to){
  let distance=0
  const p=r.p,s=[0]
  for(let i=from+1;i<=to;i++){
   distance+=Math.hypot(p[i][0]-p[i-1][0],p[i][2]-p[i-1][2])
   s.push(distance)
  }
  for(let i=from+1;i<to;i++)p[i][1]=lerp(p[from][1],p[to][1],s[i-from]/distance)
 }
 // Warden Avenue (OSM 366898725 and 35981466).
 const south=find(8288.3,-6761.9,13),cross=find(8199.1,-7057.2,4),north=find(8176.1,-7132.8,7)
 if(south&&cross&&north){
  grade(south,8,11)
  north.p[3][1]=72.05
  grade(north,1,3)
  const normals=edges([...south.p,...cross.p,...north.p])
  for(const r of [south,cross,north])r.edges=normals
 }
 // Montgomery Road (705616087, 685112200) meets Birchview Boulevard
 // (32866948). One level at the fork, with no parapets across the turn.
 // The street that ends beside the mouth east of Islington comes down from the roof over its whole last block.
 const down=roads.find(r=>!r.bridge&&near(r.p.at(-1),-11149.7,-171.3)&&near(r.p[0],-11513.2,-116.8))
 if(down){
  const top=down.p.findIndex(q=>near(q,-11244.2,-188))
  if(top>0){down.p[top][1]-=.15;grade(down,top,down.p.length-1);down.edges=edges(down.p);down.fill=down.p.map(([x,,z])=>G(x,-z))}
 }
 const west=find(-11118.8,-502.1,18),east=find(-10830.7,-299.7,3),branch=find(-10830.7,-299.7,13)
 if(west&&east&&branch){
  west.p[14][1]=44.1
  west.p[15][1]=44.05
  grade(west,12,14)
  west.p.at(-1)[1]=east.p[0][1]=branch.p[0][1]=43.2
  // Hold Montgomery level across the width of Birchview before descending.
  const [u,v]=west.p.slice(-2)
  u[1]=43.4
  west.p.splice(-1,0,[lerp(u[0],v[0],.4),v[1],lerp(u[2],v[2],.4)])
  const [a,b]=east.p
  east.p.splice(1,0,[lerp(a[0],b[0],.59),a[1],lerp(a[2],b[2],.59)])
  grade(east,1,3)
  for(const r of [west,east,branch]){
   r.edges=edges(r.p)
   // Keep the retaining wall foot above the train envelope even where
   // the estimated ground lies below the roof of the covered cutting.
   r.soffit=r.p.map(([x,y,z])=>{
    const q=locate(x,z,8),h=G(x,-z)
    const roof=q&&Math.abs(q.across)<22?q.row.h+LID-1:-Infinity
    return Math.min(y-.3,Math.max(h-.6,roof))
   })
  }
 }
}

// Once the Don layer is ready, retire the old surface *before* anything
// (lots, lamps, parked cars, foliage) can be placed on its triangles.
export function inDon(x,z){
 return Math.abs((-z-3418)*.966-(x-1400)*.259)>59&&Math.abs(x-1400)<425&&Math.abs(z+3418)<907
}
export function nearViaduct(q){
 const {idx,p}=q
 for(let i=0;i<idx.length;i+=3){
  if(q.kinds[i/3]==='portal')continue
  const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2]
  if(inDon((p[a]+p[b]+p[c])/3,(p[a+2]+p[b+2]+p[c+2])/3)){
   idx[i+1]=idx[i+2]=idx[i]
   q.kinds[i/3]='retired'
  }
 }
 q.trees=q.trees.filter(v=>!inDon(v[0],v[2]))
 q.bld=q.bld.filter(({p})=>!inDon(p.reduce((x,a)=>x+a[0],0)/p.length,-p.reduce((z,a)=>z+a[1],0)/p.length))
}

export function trimDonParking(v){
 // A clipped parking triangle can straddle the edge of a retired face.
 let end=0
 for(let i=0;i<v.p.length;i+=9){
  if(inDon((v.p[i]+v.p[i+3]+v.p[i+6])/3,(v.p[i+2]+v.p[i+5]+v.p[i+8])/3))continue
  if(end<i){v.p.copyWithin(end,i,i+9);v.col.copyWithin(end,i,i+9)}
  end+=9
 }
 v.p.length=v.col.length=end
 v.cars=v.cars.filter(c=>!inDon(c.p[0],c.p[2]))
 v.lamps=v.lamps.filter(c=>!inDon(c.p[0],c.p[2]))
}
