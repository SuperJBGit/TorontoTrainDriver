import {division} from './boxwall.js'
import {styles as finishes} from './lines/styles.js'
import {partition,lining,tubeEnd} from './university.js'
import {museumPosts,MUSEUM_PANEL} from './museum.js'
import {powerGap} from './wilsonSwitch.js'
import {sliceLinks} from './line1cross.js'
import {pocketAt,pocket} from './line2pockets.js'
import {BRIDGE_FLOOR,BRIDGE_PAD,metroPower,trackbed,openbed,bore,concrete,portal} from './infrastructure.js'
import {plan,furnish,board,ceiling,shelter,roofEnd,airy,shape,column,star,glasswall,roofAt,stair,blocked,behind} from './stationKit.js'
import {otherDistance} from './traffic.js'
import {boarding,carPitch} from './service.js'

// Is the slice of track at s under the sky? A platform outside runs a little past the 76 m that is drawn as a station.
export function air(route,s){
 const st=route.stops.find(stop=>Math.abs(stop.s-s)<76)
 if(st)return !!st.outside
 const type=route.section(s)
 if(type==='station')return !!route.stops.find(stop=>Math.abs(stop.s-s)<100)?.outside
 return type==='open'||type==='bridge'
}
/** Is the driven track itself under a roof out of doors (Yorkdale's concrete shelters, the covered halls)? */
export const sheltered=(route,styles,s,m=77)=>route.chamberAt?.(s)!=null||route.stops.some(st=>st.outside&&(styles?.[st.look]?.over||styles?.[st.look]?.hall)&&Math.abs(st.s-s)<m)
// the inside of a covered station: from x to x, up to y, and how much its lamps do (the glass and open sides let in less: an estimate)
function hallAt(st,style){
 if(!st?.outside||!(style?.hall||style?.over||style?.back))return null
 const x=shape(st,style).walls.map(w=>w.x).sort((a,b)=>a-b)
 // under canopies the light keeps to the platforms, off the tracks between them
 if(style.back){const e=[(st.side==='right'?1:-1)*1.6,(st.side==='right'?-1:1)*(st.gap+1.6)].sort((a,b)=>a-b);return [x[0],x.at(-1),(Number(style.ceiling)||5.6)+.05,.85,...e]}
 return [x[0],x.at(-1),style.hall?(Number(style.ceiling)||5.6)+.05:4.9,style.hall?1:.5]
}
// Diffuse pools below the paired roof panels. The daylight shader
// applies the same time of day to the walls, rails and translucent covers.
export function skylight(s,detail){
 return detail ? .48+.46*Math.cos((s-6)*Math.PI/12)**4:.62
}
/** 1 for each vertex (x,y,s in turn) that snow can lie on, 0 in tunnels and on platforms with a roof over them,
 *  and -1 to 0 inside a hall that is lit by its own lamps, whatever the hour outside. */
export function snowed(route,styles,local,rgb,detail){
 const out=[],seen=new Map()
 for(let i=0;i<local.length;i+=3){
  const y=local[i+1],s=Math.round(local[i+2])
  const at=route.chamberAt?.(local[i+2])
  if(at!=null){
   out.push(0)
   if(rgb){
    const f=skylight(at,detail)
    for(let j=i;j<i+3;j++){
     const flag=j===i&&rgb[j]>1.5?2:0
     rgb[j]=flag+(rgb[j]-flag)*f
    }
   }
   continue
  }
  if(!seen.has(s)){
   const st=route.stops.find(stop=>Math.abs(stop.s-s)<76)
   seen.set(s,[air(route,s),sheltered(route,styles,s)?2:!!st&&!(styles?.[st.look]?.open==='cut'&&Math.abs(s-st.s)>=40),hallAt(st,styles?.[st?.look])])
  }
  const [open,roof,hall]=seen.get(s),x=local[i]
  if(hall&&x>hall[0]&&x<hall[1]&&y<hall[2]&&!(x>hall[4]&&x<hall[5])){out.push(-hall[3]);continue}
  out.push(open&&!(roof&&y>(roof===2?-9:.6)&&y<(roof===2?3.9:3))?1:0)
 }
 return out
}
// The tunnel mouths beside a slice under cover: [which way the open air lies, where the wall stands]
export function mouths(route,s){
 return air(route,s)?[]:[-1,1].filter(d=>air(route,s+4*d)).map(d=>[d,s+2*d])
}
/** where the other track runs beside this one: (s) -> {x: metres to the right, y: metres higher} */
export function beside(route,other){
 const cells=new Map(),key=(x,z)=>Math.floor(x/32)+','+Math.floor(z/32)
 for(let s=0;s<other.dist.at(-1);s+=1){
  const p=other.pos(0,0,s),k=key(p[0],p[2])
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push(p)
 }
 return s=>{
  const p=route.pos(0,0,s),r=route.pos(1,0,s),i=Math.floor(p[0]/32),j=Math.floor(p[2]/32)
  let found=null,best=30
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const q of cells.get((i+a)+','+(j+b))??[]){
   const d=Math.hypot(q[0]-p[0],q[2]-p[2])
   if(d<best){best=d;found=q}
  }
  return found&&{x:(found[0]-p[0])*(r[0]-p[0])+(found[2]-p[2])*(r[2]-p[2]),y:found[1]-p[1]}
 }
}
const TUBE=2.78,TOP=6.6
// Where the oncoming train runs beside a slice, metres to the right: the map's other track, except near a platform,
// where it eases onto the second track the station draws (the same blend as traffic.js otherTrack).
export function passing(route,s){
 const o=route.beside?.(s)?.x??null
 const st=route.stops.find(stop=>Math.abs(stop.s-s)<116)
 if(o===null||!st||!(st.gap<18))return o
 const second=(st.side==='right'?1:-1)*(st.platform==='centre'?1:-1)*st.gap
 const u=Math.max(0,Math.min(1,(116-Math.abs(st.s-s))/40))
 return o+(second-o)*u*u*(3-2*u)
}
// A box tunnel whose other track is this close (the map has them 4 to 5 m apart all through the cut and cover) holds
// both, as one wide box. It widens with them on the way into a station with a centre platform, so that it reaches the
// station's end wall. 18 m, the widest a station is drawn, is an estimate of the most one box would span.
export const SHARED=18
/** the other track's place in a shared box at s, or null */
export function shared(route,s){
 if(air(route,s)||route.stops.some(stop=>Math.abs(stop.s-s)<76))return null
 const type=route.section(s)
 if(type==='bore'||type==='open'||type==='bridge')return null
 const o=route.beside?.(s)?.x??null,run=passing(route,s)
 return o!==null&&Math.abs(o)<SHARED&&o*run>0?{o,run,far:Math.sign(o)*(Math.max(Math.abs(o),Math.abs(run))+.3)}:null
}
// ---- the oncoming train. traffic.js replays one run of the timetable; here it also comes in from the tail tracks before
// that run starts and leaves into them after it ends, and it is taken away only where it cannot be seen. The pull, the
// top speed and the three minutes and 24 s of traffic.js are estimates.
const HEADWAY=180,SHIFT=24,PULL=.6,FAST=15,ENDS=120
const rolled=t=>t<FAST/PULL?PULL*t*t/2:FAST*(t-FAST/PULL/2)
// is the other track out of sight from anywhere in this slice: a tunnel of its own, or the wall of a box
const seals=new WeakMap()
export function sealed(route,s){
 let cache=seals.get(route)
 if(!cache)seals.set(route,cache=new Map())
 const k=Math.round(s/4)
 let v=cache.get(k)
 if(v===undefined)cache.set(k,v=!air(route,4*k)&&!route.stops.some(st=>Math.abs(st.s-4*k)<80)&&!shared(route,4*k))
 return v
}
// nothing of the other track can be seen from s: our own tunnel is closed as far as the eye reaches, both ways
function deep(route,s,view){
 for(let u=s-view;u<=s+view;u+=4)if(!sealed(route,u))return false
 return true
}
/** The train to draw, or null. table: traffic.js trafficProfile of the other direction, there: its stops; route: the
 * driven one; lane: pos() of the other train; camS: where the eye is; view: how far one sees; last: what this gave before */
export function oncoming(data,route,west,table,there,time,camS,view,lane,last){
 const {position,times,done}=table,end=(position.length-1)/10,now=time+SHIFT
 const eye=route.pos(0,2.3,camS),long=data.cars*carPitch(data)
 let closed=null,found=null,best=Infinity
 for(let k=Math.ceil((now-end-ENDS)/HEADWAY);k<=Math.floor((now+ENDS)/HEADWAY);k++){
  const r=now-HEADWAY*k
  // the tails only once the whole run is known
  const call=times.at(-1),leave=call+boarding.automatic+1.7
  let s,v
  if(r<0){s=position[0]-rolled(-r);v=Math.min(FAST,-PULL*r)}
  else if(done&&r>=end){const t=Math.max(0,r-leave);s=position.at(-1)+rolled(t);v=Math.min(FAST,PULL*t)}
  else if(r<end){
   const u=r*10,j=Math.floor(u)
   s=position[j]+(position[j+1]-position[j])*(u-j);v=(position[j+1]-position[j])*10
  }else continue
  // most of the day's trains are nowhere near: no need to place them
  if(Math.abs(otherDistance(data,west,s-long/2)-camS)>view+long+200)continue
  let near=Infinity,open=false
  for(let n=0;n<=12;n++){
   const at=s-long*n/12,p=lane(0,2,at),d=Math.hypot(p[0]-eye[0],p[1]-eye[1],p[2]-eye[2])
   if(d<near)near=d
   if(d<view&&!open&&!sealed(route,otherDistance(data,west,at)))open=true
  }
  if(near>=view||!open&&(closed??=deep(route,camS,view)))continue
  // the one already there stays
  if(k===last?.k)near=-1
  if(near>=best)continue
  best=near
  let i=there.findIndex(st=>s<st.s+211)
  if(i<0)i=there.length-1
  const dwell=r<0||times[i]===undefined?-HEADWAY:r-times[i]
  found={k,i,t:{s,v},dwell,opening:Math.max(0,Math.min(1,dwell,1-(dwell-boarding.automatic)/1.48))}
 }
 return found
}
// Both ends use the same centre at a joint. Match the station's straight
// rails exactly at a platform end, even when the map is still curving.
export function railSpan(route,s,run=shared(route,s)?.run){
 if(run==null)return null
 function edge(z){
  const st=route.stops.find(t=>Math.abs(t.s-z)<78)
  if(st&&st.gap<18)return (st.side==='right'?1:-1)*(st.platform==='centre'?1:-1)*st.gap
  return passing(route,z)??run
 }
 const a=edge(s-2),b=edge(s+2)
 return {mid:(a+b)/2,dx:b-a}
}
// The tunnels of 2017, north of Sheppard West, have white lamps on both sides (an estimate). The older ones have them on the side
// of the other track, white and amber mixed: photos in dispatch/briefs/tunlight.md.
function aged(route,s){
 if(route.id!=='1')return true
 const a=route.stops.find(st=>st.name==='Sheppard West'),b=route.stops.find(st=>st.name==='Wilson')
 return !a||!b||(b.s>a.s?s>a.s:s<a.s)
}
const inner=(route,s)=>aged(route,s)?Math.sign(route.beside?.(s)?.x??-1)||-1:0
/** The lamps that light the tunnel at s: [their places left and right, metres apart, amber among them], or null where there is no tunnel */
export function lampsAt(route,s){
 if(air(route,s)||route.stops.some(st=>Math.abs(st.s-s)<76))return null
 const type=route.section(s),warm=aged(route,s)
 if(type==='bore'){const a=inner(route,s);return {at:a?[a*2.02,a*2.02]:[-2.02,2.02],every:16,warm}}
 const far=shared(route,s)?.far??0
 return {at:[-2.49+Math.min(0,far),2.49+Math.max(0,far)],every:12,warm}
}
/** 1 at a station's end or a tunnel mouth, 0 from 24 m into the tunnel: light that comes in there (an estimate) */
export function spill(route,z){
 let u=0
 for(const st of route.stops)u=Math.max(u,1-(Math.abs(st.s-z)-76)/24)
 for(let n=2;n<24&&u<1-n/24;n+=4)if(air(route,z+n)||air(route,z-n))u=1-n/24
 return Math.min(1,u)
}
// The box of concrete(), its wall on that side moved out past the other track, with that track's rails and, where
// there is room for both trains, a row of columns between.
function wide(route,s,{o,run,far},box,quad,span){
 const sg=Math.sign(far)
 const old=aged(route,s)
 concrete(s,{type:'box'},(x,y,z,w,...rest)=>{
  if(w>5)box(x+far/2,y,z,w+Math.abs(far),...rest)
  else box(x*sg>1.9?x+far:x,y,z,w,...rest)
 },quad,()=>({}),old)
 box(far/2,-.39,s,Math.abs(far)+5.8,.04,4,0x292d31)
 // where the tracks draw apart the wall goes out in steps: close the side of each
 const next=shared(route,s+4)
 if(next&&Math.abs(next.far-far)>.1){
  const a=far+sg*2.65,b=next.far+sg*2.65,z=s+2
  quad([a,-.56,z],[b,-.56,z],[b,5.13,z],[a,5.13,z],0x45494b)
 }
 const {mid:centre,dx}=span
 // Paired concrete ties under the far running rails. Clip each base at
 // the same joint as the rails so it follows the curve through the box.
 const pitch=10/7
 for(let n=Math.floor((s-2)/pitch);n*pitch<s+2+pitch/2;n++){
  const a=Math.max(s-2,(n-.5)*pitch+.013),b=Math.min(s+2,(n+.5)*pitch-.013)
  if(b<=a)continue
  const z=(a+b)/2
  box(centre+dx*(z-s)/4,-.26,z,2.27,.22,b-a,0x626462,0x464345,dx*(b-a)/4)
  for(const q of [-.25,.25]){
   const p=(n+q)*pitch
   if(p<s-2||p>=s+2)continue
   for(const r of [-.7845,.7845])box(centre+dx*(p-s)/4+r,-.14,p,.3,.04,.21,0x292728,0x191820,dx*.21/4)
  }
 }
 for(const r of [-.7845,.7845])box(centre+r,-.05,s,.09,.17,4,0x807f7b,0x4a3b36,dx)
 const plan=pocketAt(route,s)
 if(plan)return pocket(plan,s,span,box,quad,route,railSpan)
 if(sliceLinks(route,railSpan,s,span,box,quad))return
 if(division(route,s,span,box,quad,railSpan))return
 const mid=Math.min(Math.abs(o),Math.abs(run))/2
 if(mid>=1.85&&Math.abs(run-o)<.5)box(sg*mid,2.3,s,.24,5.2,.5,0x656965,0x55595a)
}
// how much of a mouth ring one track keeps where two stand too close to have a whole one each: metres from its centre
const cut=run=>Math.min(BORE,Math.abs(run)/2)
const dim=(c,k)=>((c>>16&255)*k<<16)|((c>>8&255)*k<<8)|(c&255)*k
/** quad() moved dx to the right (a number, or metres at each s), darkened, grown about the bore's axis, and keeping only what lies on one side of x=at */
const clipped=(quad,at,side,dx=0,shade=1,grow=1)=>(a,b,c,d,col)=>{
 const p=half([a,b,c,d].map(q=>[q[0]*grow+(dx.call?dx(q[2]):dx),1.96+(q[1]-1.96)*grow,q[2]]),at,side),k=dim(col,shade)
 for(let i=2;i<p.length;i++)quad(p[0],p[i-1],p[i],p[i],k)
}
// Where a shared box ends short of a station, because the tunnels part into two bores: a wall across the other half
// with that track's round mouth in it, and behind it 12 m of its bore, darkening into the background. Nothing stands
// across it, for an oncoming train goes that way. Length and shades are estimates.
const STUB=[1,.55,.25]
// the other track runs into its mouth at a slant, so that mouth is a little wider than a bore: an estimate
const WIDE=1.08
function blank(route,s,d,{run:last,far},box,quad){
 const z=s+2*d,sg=Math.sign(far),run=last,at=sg*cut(run)
 const panel=(a,b)=>{if(b-a>.01)quad([sg*a,-.6,z],[sg*b,-.6,z],[sg*b,5.6,z],[sg*a,5.6,z],0x656965)}
 // the mouth stands where the track is at the wall, and each length of the bore where it is there
 // (null where the map's other track is past looking for: it goes on as it was)
 const there=v=>passing(route,v)??run,end=there(z),off=Math.abs(end)
 panel(BORE,off-BORE*WIDE)
 panel(off+BORE*WIDE,Math.abs(far)+BORE+.15)
 portal(z,clipped(quad,at,sg,end,1,WIDE))
 STUB.forEach((shade,n)=>{
  // the lining slants with the track, so that its lengths meet
  const u=s+4*d*(n+1),run=there(u),from=there(u-2),to=there(u+2),along=v=>from+(to-from)*(v-u+2)/4
  const part=(x,y,v,w,h,l,col,side=col)=>{if(sg*(x-at)-w/2>=-.01)box(x,y,v,w,h,l,dim(col,shade),dim(side,shade))}
  // without the walkway: at a slant it would stand in the train's way
  // and without its bolt pockets and segment joints, which would not be seen: rings, cables and lamps are enough
  const ring=clipped(quad,at,sg,along,shade,WIDE)
  bore(u,(x,y,v,w,h,l,col,side)=>{if(w!==.58)part(x+run,y,v,w,h,l,col,side)},
   (a,b,c,d,col)=>{if(Math.hypot(a[0],a[1]-1.96)>2.593)ring(a,b,c,d,col)})
  part(run,-.49,u,4,.2,4,0x292d31)
  for(const r of [-.7845,.7845])part(run+r,-.05,u,.09,.17,4,0x807f7b,0x4a3b36)
 })
}
// The mouth of a tunnel. The second track's opening is shut off in the dark a few metres in. A line with surroundings
// (route.out) gets its headwall from outside.js, which knows the ground; any other line gets a plain one here.
function headwall(route,s,d,z,box,quad,styles){
 const bore=route.section(s)==='bore',roof=bore?5.58:5.35
 if(bore)portal(z,quad)
 // straight into a hall with a lower ceiling (Keele, Old Mill): a wall over the opening, where the sky would show
 const st=route.stops.find(q=>q.outside&&Math.abs(q.s-z)<80),hall=st&&styles?.[st.look]
 if(hall?.hall){
  const low=Number(hall.ceiling)||5.6,q=route.beside?.(s)?.x??0,w=Math.abs(q)>1?q:0
  if(low<roof)quad([Math.min(0,w)-TUBE,low,z],[Math.max(0,w)+TUBE,low,z],[Math.max(0,w)+TUBE,roof+.1,z],[Math.min(0,w)-TUBE,roof+.1,z],hall.wall)
 }
 if(route.out)return
 const o=route.beside?.(s)?.x??0
 if(Math.abs(o)>1){
  const sg=Math.sign(o),outer=o+sg*TUBE,inner=sg*Math.max(TUBE,Math.abs(o)-TUBE),back=z-d*14
  quad([inner,-.83,back],[outer,-.83,back],[outer,roof,back],[inner,roof,back],0x101214)
  quad([outer,-.83,z],[outer,-.83,back],[outer,roof,back],[outer,roof,z],0x26292c)
  quad([inner,roof,z],[outer,roof,z],[outer,roof,back],[inner,roof,back],0x1c1f22)
 }
 const left=Math.min(0,o)-12,right=Math.max(0,o)+12
 const holes=[0,o].map(x=>[x-TUBE,x+TUBE])
 const xs=[...new Set([left,right,...holes.flat()])].sort((a,b)=>a-b)
 for(let i=1;i<xs.length;i++){
  const a=xs[i-1],b=xs[i],mid=(a+b)/2,y=holes.some(([u,v])=>mid>u&&mid<v)?roof:-.83
  quad([a,y,z],[b,y,z],[b,TOP,z],[a,TOP,z],0x93928b)
 }
 box((left+right)/2,TOP+.09,z,right-left,.18,.5,0xb8b8ae)
}
/** is the slice at s part of a station under ground? */
const below=(route,s)=>route.stops.some(stop=>!stop.outside&&Math.abs(stop.s-s)<76)
// clusters of small squares on the tile at wall x, facing n, within a few metres of a stair
function particles(p,x,n,s,ds,quad){
 const u=x+n*.14
 for(const q of p.stairs){
  if(q.back!==x)continue
  for(let k=0;k<72;k++){
   // three clusters each side of the flight
   const end=k%2?1:-1,c=Math.floor(k/2)%3,z=q.ds+end*(q.len/2+.9+c*1.1)+rnd(k,1)-.5,y=1.55+c%2*.55+rnd(k,2)*.8
   if(z<ds-2||z>=ds+2)continue
   const a=s-ds+z-.055,b=a+.11,col=[0x2f7fb5,0x3fa6a0,0x7ab648,0xe6b12e,0x1f4e79][k%5]
   quad([u,y,a],[u,y,b],[u,y+.11,b],[u,y+.11,a],col)
  }
 }
}
const rnd=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)}
const BORE=2.78,SQUARE=2.65,LINTEL=4.9
// the part of a flat piece on one side of x=at
function half(points,at,side){
 const out=[]
 points.forEach((a,i)=>{
  const b=points[(i+1)%points.length],u=side*(a[0]-at),v=side*(b[0]-at)
  if(u>=0)out.push(a)
  if(u*v<0)out.push(a.map((c,k)=>c+(b[k]-c)*u/(u-v)))
 })
 return out
}
// The wall across an end of a station under ground: from side to side and floor to ceiling, open for the driven
// track and as a dark mouth for the other one, which an oncoming train can leave by.
// lo, hi: the station's side walls; o: the other track, metres to the right, or null; d: which way the tunnel lies
function tunnelBeyond(route,s,d){
 let next='station'
 for(let n=1;n<6&&next==='station';n++)next=route.section(s+4*n*d)
 return next
}
function endwall(route,s,d,{lo,hi,height,colour,trim,o,tubes},box,quad){
 const z=s+d*1.99
 if(tubes&&o!==null){
  tubeEnd(z,d,o,quad)
  return
 }
 // the map calls the first metres beyond a platform station too
 const next=tunnelBeyond(route,s,d)
 const bore=next==='bore',open=air(route,s+4*d),w=bore?BORE:SQUARE,top=bore?5.58:LINTEL
 // the station draws the other track dead straight: where the map has it elsewhere by the end, the mouth takes both
 const real=o===null?null:route.beside?.(z)?.x,stray=real!=null&&Math.abs(real-o)>.6
 const far=o===null?[]:stray?[o,real]:[o]
 if(bore){
  tubeEnd(z,d,o,quad,lo,hi,height,stray?real:o)
 }else{
 const holes=[[-w,w]]
 if(far.length)holes.push([Math.min(...far)-w,Math.max(...far)+w])
 const panel=(a,b,y0,y1,dz,c)=>{if(b-a>.01&&y1-y0>.01)quad([a,y0,z-d*dz],[b,y0,z-d*dz],[b,y1,z-d*dz],[a,y1,z-d*dz],c)}
 const xs=[...new Set([lo,hi,...holes.flat().filter(x=>x>lo&&x<hi)])].sort((a,b)=>a-b)
 for(let i=1;i<xs.length;i++){
  const a=xs[i-1],b=xs[i],mid=(a+b)/2,holed=holes.some(([u,v])=>mid>u&&mid<v)
  // A pair of close tracks shares one lintel. Draw each span once,
  // including where the two square openings overlap.
  if(holed){
   const lip=open?Math.min(height,top):Math.min(top,Math.max(height,4.41))
   panel(a,b,lip,open?Math.max(height,5.6):Math.max(height,top),0,colour)
  }else{
   panel(a,b,-.49,Math.max(height,top),0,colour)
   panel(a,b,3.2,3.75,.035,trim)
  }
 }
 }
 // behind the second opening, the start of the other tunnel; a shared box draws its own
 if(o!==null&&!open&&!shared(route,s+4*d)){
  const sg=Math.sign(o),away=far.map(Math.abs),outer=sg*(Math.max(...away)+w),inner=sg*Math.max(SQUARE,Math.min(...away)-w),back=z+d*12,roof=Math.min(top,height)
  quad([outer,-.49,z],[outer,-.49,back],[outer,roof,back],[outer,roof,z],0x191c1f)
  quad([inner,roof,z],[outer,roof,z],[outer,roof,back],[inner,roof,back],0x121417)
  for(let n=1;n<4;n++)trackbed(s+4*n*d,false,box,o)
 }
}
// Build one four-metre slice in the local frame of the occupied track.
export function slice(route,s,styles,box,quad,sign,names,exit,edge,kit){
 const st=route.stops.find(stop=>Math.abs(stop.s-s)<76)
 const open=air(route,s)
 // a platform end that the map calls station, past what is drawn as one, is plain open track out of doors
 const type=!st&&open&&route.section(s)==='station'?'open':route.section(s)
 const gates=mouths(route,s)
 // no ring or lining end may stand proud of a mouth
 const ends=st?[]:[-1,1].filter(d=>below(route,s+4*d)).map(d=>s+2*d)
 const flush=[...gates.map(g=>g[1]),...ends]
 const sheer=flush.length?(a,b,c,d,col)=>{if(!flush.some(z=>[a,b,c,d].every(p=>Math.abs(p[2]-z)<.05)))quad(a,b,c,d,col)}:quad
 for(const [d,z] of gates)headwall(route,s,d,z,box,quad,styles)
 // over a tunnel without surroundings, ground behind the headwall so that nothing shows past it
 if(!open&&!route.out){
  if([...Array(15).keys()].some(n=>air(route,s+4*(n+1))||air(route,s-4*(n+1)))){
   const o=route.beside?.(s)?.x??0
   box(o/2,TOP,s,Math.abs(o)+24,.1,4,0x6f7a58)
  }
 }
 const lit=!!st,gravel=!st&&open&&!!route.out&&type==='open'
 // an outdoor station's own floor (styles.js): gravel, or a colour
 const bed=st?.outside?styles[st.look]?.bed??null:null,slab=typeof bed==='number'?bed:null
 if(gravel||bed==='gravel')openbed(s,box,quad)
 else{
  const deck=!st&&type==='bridge'
  box(0,-.49,s,6,.2,4,deck?BRIDGE_FLOOR:slab??(lit?0x635f5a:0x292d31))
  trackbed(s,lit,box,0,false,deck?BRIDGE_PAD:slab)
 }
 const two=st||open||type==='bore'?null:shared(route,s)
 const span=two&&railSpan(route,s,two.run)
 const gap=+route.id===1&&open&&!route.stops[0].index&&powerGap(s-2,s+2)
 metroPower(route.id,s,st,span,box,gap)
 // Simple retaining walls until the outdoor city tiles are connected.
 if(!route.out&&(st?.outside||(!st&&(type==='open'||type==='bridge')))){
  const other=st?(st.side==='left'?-1:1)*(st.platform==='centre'?1:-1)*st.gap:0
  const extra=st?.platform==='side'?9:3.6
  const left=Math.min(0,other)-extra,right=Math.max(0,other)+extra
  box((left+right)/2,-.71,s,right-left,.24,4,0x6a665f)
  for(const u of [left,right]){
   const height=type==='bridge'?1.4:3.4
   box(u,height/2-.76,s,.36,height,4,0x93928b,0x787b78)
   box(u,height-.74,s,.48,.13,4,0xb8b8ae)
   if(s%8===0)box(u,height-.34,s,.06,.78,.06,0x474a4c)
   for(const y of [.1,.44])box(u,height-.5+y,s,.05,.05,4,0x4a4c50)
  }
 }
 if(!st){
  if(open&&route.id==='1')roofEnd(route,styles,s,box,quad,kit)
  if(type==='bore'){
   const side=inner(route,s),lamps={side,warm:aged(route,s)}
   // The mapped axes near Sherbourne come within 3.94 m. Taper the
   // neighbouring shoulder of the lining only, retaining the lamp face,
   // walkway and rail positions. Meet the next slice at the same offset.
   const tight=side&&route.stops.some(st=>st.name==='Sherbourne'&&Math.abs(st.s-s)<800)&&Math.abs(passing(route,s)??Infinity)<4.65
   if(tight){
    const inset=z=>Math.max(0,4.37-Math.abs(passing(route,z)??Infinity))
    const l=inset(s-2),r=inset(s+2)
    const lining=([x,y,z])=>{
     const u=Math.min(1,Math.max(0,(side*x-2.06)/.54))
     return [x-side*u*(l+(r-l)*(z-s+2)/4),y,z]
    }
    const fit=(x,y,z,w,h,len,...rest)=>{
     // Keep each straight cable and bracket inside the narrower end.
     const limit=2.58-Math.max(l,r)-w/2
     box(side*x>limit?side*limit:x,y,z,w,h,len,...rest)
    }
    bore(s,fit,(a,b,c,d,col)=>sheer(lining(a),lining(b),lining(c),lining(d),col),lamps)
   }else bore(s,box,sheer,lamps)
   for(const d of [-1,1])if(route.section(s+4*d)!=='bore'&&!air(route,s+4*d)&&!below(route,s+4*d)){
    // beside a shared box, the ring gives way to the other track's
    const two=shared(route,s+4*d),sg=two&&Math.sign(two.far)
    portal(s+2*d,two?clipped(quad,sg*cut(two.run),-sg):quad)
   }
  }
  else if(type==='bridge'||type==='open'){
   if(!route.out)for(const x of [-2.8,2.8])box(x,.2,s,.22,1.4,4,0x777d81)
   if(!route.out)box(0,-.81,s,6,.5,4,0x626366)
  }else{
   if(two){
    wide(route,s,two,box,sheer,span)
    for(const d of [-1,1])if(!shared(route,s+4*d)&&!air(route,s+4*d)&&!below(route,s+4*d))blank(route,s,d,two,box,quad)
   }else concrete(s,{type},box,sheer,()=>({}),aged(route,s))
  }
  return
 }
 const side=st.side==='right'?1:-1
 const style=styles[st.look]??{}
 const height=Number(style.ceiling)||5.6
 // Museum wall estimate from May and July 2026 photographs, allowing for the tunnel light.
 const museum=st.name==='Museum'
 const floor=museum?'#d3c6b4':style.floor??'#989a96',wall=museum?MUSEUM_PANEL:style.wall??'#d8d5c3'
 const trim=style.trim??'#e1be38',post=style.post??'#737474'
 const centre=st.platform==='centre'
 const p=plan(route,st,style,kit),{width,otherWidth,far,a,b,yard}=p.q
 const dirOut=Math.sign(s-st.s)
 const end=!st.outside&&!below(route,s+4*dirOut)&&(style.tubes||tunnelBeyond(route,s,dirOut)==='bore')?dirOut:0
 box(side*(1.68+width/2),.41,s-end*.02,width,1.28,end?3.96:4,floor,0x514f4c)
 if(end)box(side*(1.68+width/2),.41,s+end*1.95,width,1.27,.06,0x33393f)
 sign(edge,side*1.93,1.079,s,.48,0,4.01,true)
 if(centre&&!st.divided)sign(edge,side*(far-.25),1.079,s,.48,0,4.01,true)
 const second=centre?side*st.gap:-side*st.gap
 if(st.gap>3.35&&st.gap<18){
  if(bed==='gravel')openbed(s,box,quad,second,0)
  else{
   box(second,-.49,s,5.3,.2,4,slab??0x635f5a)
   trackbed(s,true,box,second,false,slab)
  }
   // Union: the old island between the tracks, behind its glass wall
   if(!centre&&st.divided)box(second/2,.41,s,st.gap-3.36,1.28,4,floor,0x514f4c)
   else if(!centre){
    box(second-side*(1.68+otherWidth/2),.41,s-end*.02,otherWidth,1.28,end?3.96:4,floor,0x514f4c)
    if(end)box(second-side*(1.68+otherWidth/2),.41,s+end*1.95,otherWidth,1.27,.06,0x33393f)
   }
  // tracks far apart between two side platforms: a floor between their beds too
  if(!centre&&!st.divided&&st.gap>5)box(second/2,-.49,s,st.gap-5,.2,4,slab??0x292d31)
 }
 // Trim the station structure behind the concrete face. Leave the
 // running rails, ties and portal itself in their original coordinates.
 const structuralBox=box,structuralQuad=quad
 if(end&&!style.tubes){
  const plane=s+end*1.88
  const limit=z=>end*(z-plane)>0?plane:z
  box=(x,y,z,w,h,l,...rest)=>{
   const a=limit(z-l/2),b=limit(z+l/2)
   if(b>a)structuralBox(x,y,(a+b)/2,w,h,b-a,...rest)
  }
  const clip=([x,y,z])=>[x,y,limit(z)]
  quad=(a,b,c,d,...rest)=>structuralQuad(clip(a),clip(b),clip(c),clip(d),...rest)
 }
 if(yard!=null){
  sign(edge,side*(yard-Math.sign(yard)*.25),1.079,s,.48,0,4.01,true)
  sign(edge,second-side*1.93,1.079,s,.48,0,4.01,true)
 }
 // Close the space above a low roof on the station side of the
 // reveal. Its back meets the slab, without another front panel.
 if(end&&!style.tubes&&height<4.55)
  structuralBox(side*(a+b)/2,(height+4.65)/2,s+end*1.925,b-a,4.65-height,.09,0x343a40)
 if(st.divided)glasswall(side*(centre?far-.08:-1.76),s,s-st.s,height,box,quad)
 const deck=style.deck??'#a29f95',ds=s-st.s
 // an open cut has its roof over the middle of the platform only
 const roofed=!(st.outside&&style.open==='cut'&&Math.abs(ds)>=40),up=x=>roofAt(st,style,x)
 if(roofed)ceiling(route,st,p,style,s,box,quad)
 if(style.over&&st.outside&&centre)shelter(st,p,style,s,box,quad)
 if(airy(st,style)){
  // never where a column would stand through it, or the exit sign's hanger in front of it
  // nor by a stair: this board is wide enough to reach the ones along a wall too
  if(roofed&&s%32===16&&s%12&&!p.stairs.some(u=>Math.abs(ds-u.ds)<u.len/2+3.5)){
   // larger than the signs under ground, to be read from the cab while braking
   const u=side*(1.68+width/2),long=style.roof==='long',drop=long?.72:.56,w=long?3.6:4.8   // under the beams, and over the riders
   board(names[st.index],u,height-drop,s,w,box,sign)
   for(const d of [-.44*w,.44*w])box(u+d,(up(u+d)+height-drop+w/16)/2,s,.07,up(u+d)-height+drop-w/16,.07,0x333333)
  }
 }else{
 // The ceramic walls use a continuous four-metre tile grid. Preserve
 // the full course even when its finish is changed. Cap its exposed
 // edge with a narrow concrete return outside the train envelope.
 if(end&&finishes[st.look]?.grout){
  box=structuralBox;quad=structuralQuad
  for(const [x,dir] of [[a,1],[b,-1]])
   box(side*(x+dir*.015),(height-.49)/2,s+end*2.025,.34,height+.49,.05,0x343a40)
 }
 if(style.tubes)lining(st,p,style,s,kit?.quality??2,quad)
 for(const [x,dir] of [[a,1],[b,-1]]){
  if(x===yard)continue
  if(style.tubes){
   if(s%16===0)sign(names[st.index],side*(x+dir*(style.tubeBand?.24:.145)),style.tubeBand?3.93:3.395,s,style.tubeBand?1.92:2.4,side*dir*Math.PI/2)
   continue
  }
  const u=side*(x+dir*.12)
  // from under the track beds, so that nothing shows past its foot
  // a covered hall out of doors has stretches of windows, where no name, poster or stair is
  const g=style.glazed,e=ds*(route.stops[0].index?-1:1)
  const glazed=g&&e>=g.from&&e<=g.to&&!behind(p,side*x,ds)&&![...p.names,...p.frames].some(q=>q.wall.x===side*x&&Math.abs(q.ds-ds)<q.w/2+2)
  if(glazed){
   const top=height-.35,sill=g.slots?1.95:1.3,panel=g.panel??wall
   box(side*x,(sill-.49)/2,s,.22,sill+.49,4,g.slots?panel:wall);box(side*x,(top+height)/2,s,.22,height-top,4,panel)
   if(g.slots)for(const [z,l] of [[-1.68,.64],[0,1.3],[1.68,.64]])box(side*x,(sill+top)/2,s+z,.1,top-sill,l,panel)
   else for(const z of [-1.96,-.65,.65])box(side*x,(sill+top)/2,s+z,.16,top-sill,.09,panel)
   if(!g.slots)box(side*x,2.62,s,.12,.42,4,trim)
   continue
  }
  box(side*x,(height-.49)/2,s,.22,height+.49,4,wall)
  // Christie's band was mended in red-brown by the stairs after the 1976 fire (Wikipedia, Christie station);
  // which stretch is an estimate
  const mended=style.mend&&p.stairs.some(q=>q.back===side*x&&q.ds*(route.stops[0].index?-1:1)<0&&Math.abs(ds-q.ds)<q.len/2+7)
  // On the ceramic walls the name strip is about one tile deep.
  const narrow=style.grout||style.thin,band=narrow?.20:.55
  if(!museum)box(u,3.48,s,.05,band,4,mended?style.mend:trim)
  // Secondary strip at Kipling. Height estimated.
  if(style.under)box(u,3.85,s,.04,.14,4,style.under)
  // Ossington Particles: clusters of coloured squares near the stairs on the eastbound platform (Wikipedia, Toronto
  // subway public art). Colours, sizes and places are estimates. Direction 0 of this line runs east.
  if(style.art&&side*x===((route.stops[0].index===0)?p.q.walls[1].x:p.q.walls[0].x))particles(p,side*x,side*dir,s,ds,quad)
  if(s%16===0&&!behind(p,side*x,ds))sign(names[st.index],u+side*dir*.04,museum?3.61:3.48,s,museum?2.95:narrow?1.44:3.9,side*dir*Math.PI/2)
  if(style.grid){
   for(const z of [-1,1])box(u,1.63,s+z,.03,2.98,.13,style.grid)
   for(const y of [2.05,3.12])box(u,y,s,.03,.1,4,style.grid)
  }else if(style.grout){
   // Dundas West TTC platform tiles.JPG and Coxwell Station Platform
   // 2023.jpg (Commons) show aligned horizontal rectangles. Estimate
   // 400 by 200 mm, using the same 24 faces for each four-metre span.
   const top=3.48-band/2
   // Keep the joint faces ahead of the wall chord on curves and behind lettering.
   const v=u+side*dir*.003
   // Broadview and Islington curve away from the straight panel. Intersect
   // the local lateral axis with the line between the two joint ends.
   const curve=st.look==='broadview'||st.look==='islington',a0=curve&&route.pos(v,0,s-2),b0=curve&&route.pos(v,0,s+2)
   function face(z){
    if(!curve||z===s-2||z===s+2)return v
    const [px,,pz]=route.pos(v,0,z),[qx,,qz]=route.pos(v+1,0,z)
    const dx=b0[0]-a0[0],dz=b0[2]-a0[2]
    return v+((a0[0]-px)*dz-(a0[2]-pz)*dx)/((qx-px)*dz-(qz-pz)*dx)
   }
   function joint(y,z,h,l,tint=style.grout,offset=0){
    const left=face(z)+offset,right=face(z+l)+offset
    quad([left,y,z],[left,y+h,z],[right,y+h,z+l],[right,y,z+l],tint)
   }
   for(let j=0;j<10;j++)joint(0,s-2+.4*j+.097,top,.006)
   for(let j=1;j<=14;j++)joint(top-j*.2-.003,s-2,.006,4)
   // Islington. A blue and a cream tile flank a pale blue centre.
   // Stagger every four courses. Clear the name and span the joint
   // between adjacent courses, 3 mm in front of it.
   if(style.tilePair)for(let j=0;j<4;j++)for(let i=0;i<10;i+=5){
    const z=s-1.7+(i+(j%2)*2)*.4,y=top-j*.8
    if(j<2&&p.names.some(q=>q.wall.x===side*x&&Math.abs(st.s+q.ds-z)<q.w/2+.3))continue
    for(const d of [-1,1])joint(y-.396,z+d*.132-.062,.392,.124,style.tilePair[d<0?0:1],side*dir*.003)
   }
  }else if(museum){
   const v=u+side*dir*.003
   quad([v,1.36,s-2],[v,1.375,s-2],[v,1.375,s+2],[v,1.36,s+2],0x503c36)
   for(const z of [s-1,s+1]){
    if(p.names.some(n=>n.wall.x===side*x&&Math.abs(st.s+n.ds-z)<n.w/2))continue
    quad([v,.14,z],[v,height,z],[v,height,z+.014],[v,.14,z+.014],0x5d4a45)
   }
  }else for(let j=0;j<4;j++)box(u,1.63,s-1.98+j,.018,2.98,.018,0x827e71)
  // King and College: glazed tiles, each in a shade of its own (photos of 2014 to 2026, Wikimedia Commons; bigger here than they are)
  if(style.mottle)for(let i=0;i<6;i++)for(let j=0;j<5;j++){
   const v=side*(x+dir*.1135),z0=s-2+i*2/3,z1=z0+.655,y0=.16+j*.606,y1=y0+.594,n=Math.abs(Math.sin((Math.round(s*1.5)+i)*12.9898+j*78.233+x)*43758.5)%1
   quad([v,y0,z0],[v,y1,z0],[v,y1,z1],[v,y0,z1],style.mottle[Math.floor(n*style.mottle.length)])
  }
  const named=(z,r)=>p.names.some(q=>q.wall.x===side*x&&Math.abs(st.s+q.ds-z)<q.w/2+r),on=(z0,z1,y0,y1,c)=>{const v=side*(x+dir*.1135);quad([v,y0,z0],[v,y1,z0],[v,y1,z1],[v,y0,z1],c)}
  const chance=(a,b)=>Math.abs(Math.sin(a*12.9898+b*78.233+x)*43758.5)%1
  // Dufferin: clouds of coloured squares on white, thinning out at their edges. Their places and order are estimates
  if(style.clouds)for(let i=0;i<8;i++){
   const z=s-1.75+i*.5,k=Math.floor(z/13),thick=1.25-Math.abs(z-(k+.5)*13)/4
   if(thick>0&&!named(z,.45))for(let j=0;j<6;j++)if(chance(Math.round(z*2),j)<thick){const c=style.clouds[((k%3)+3)%3];on(z-.245,z+.245,.15+j*.51,.64+j*.51,c[Math.floor(chance(j,Math.round(z*2))*c.length)])}
  }
  // Pape: a band of glass pictures at eye level along part of the wall. The stretches and the pictures' order are estimates
  if(style.pictures&&((Math.round(s/4)%9)+9)%9<5)for(let i=0;i<6;i++){const z=s-2+i*2/3;if(!named(z+1/3,.7))on(z,z+2/3,1.42,2.2,style.pictures[Math.floor(chance(Math.round(z*3),4)*style.pictures.length)])}
  // Sheppard-Yonge: wide blue panels among the pale ones, always one behind a name. Which others are blue is an estimate
  if(style.panels)for(const z of [s-1,s+1])if(named(z,1)||((Math.round(z/2)%9)+9)%9<3)on(z-.99,z+.99,.14,3.14,style.panels)
  // Warden: pairs of upright tiles, a dark and a white one, staggered over the wall
  if(style.upright)for(let i=0;i<3;i++)for(let j=0;j<3;j++){const z=s-1.7+(i+(j%2)*.5)*4/3,y=.55+j*.95;if(!named(z,.3)){on(z-.15,z-.03,y,y+.34,style.upright[0]);on(z+.03,z+.15,y,y+.34,style.upright[1])}}
  // St. Clair West: groups of dark upright stripes in the cream tile (photos of 2025, Wikimedia Commons; their order is an estimate)
  if(style.stripes)for(let j=0;j<7;j++){const k=(Math.round(s/4)*7+j*5)%11;if(k<7)box(u,1.95,s-1.75+j*.55,.022,3.6,.05+.035*(k%5),style.stripes)}
 }
 }
 if(!st.outside){
  const two=st.gap>3.35&&st.gap<18
  for(const d of [-1,1])if(!below(route,s+4*d))
   endwall(route,s,d,{lo:Math.min(side*a,side*b),hi:Math.max(side*a,side*b),height:style.roof==='vault'?style.crown+.1:height,colour:wall,trim,tubes:style.tubes,o:two?second:null},structuralBox,structuralQuad)
 }
 furnish(route,st,p,style,s,kit,box,quad,sign,names)
 for(const u of p.stairs)if(st.s+u.ds>=s-2&&st.s+u.ds<s+2)stair(u,st.s+u.ds,Math.min(up(u.x0),up(u.x1)),wall,trim,deck,box,quad,airy(st,style)&&u.back!==null&&u.back*side<0)
 const x=side*(1.68+width/2)
 if(style.tubes){
  partition(st,p,style,s,box,quad,kit?.quality??2)
 }else if(st.name==='Museum'&&centre){
  museumPosts(ds,!!route.stops[0].index,x,s,up(x),kit?.quality??2,box,quad)
 }else if(style.column==='between'){
  // midway to the other track as the map has it, and only where both trains have room
  const o=st.gap>3.35&&st.gap<18?route.beside?.(s)?.x??second:0,u=o/2
  if(s%8===0&&Math.abs(o)>=3.9&&Math.abs(second-u)>=1.9){
   // The narrow faces catch less light than the sides facing the platforms.
   const steel=post==='#1f1d1b'||post==='#3a3632'
   box(u,(height-.39)/2,s,.3,height+.39,.3,steel?0x373537:post,steel?0x524e49:post)
   box(u,-.2,s,.38,.38,.38,0x434747)
  }
 }else if(roofed&&s%12===0&&!blocked(p,ds)){
  for(const o of style.pair?[-style.pair,style.pair]:[0])column(style,x+o,s,up(x+o),post,box,quad,kit?.quality??2)
  if(style.back)column(style,-side*(st.gap+1.68+otherWidth/2),s,up(x),post,box,quad,kit?.quality??2)
 }
 // Pioneer Village: star frames over the platform on both sides of its columns. Their size and spacing are estimates;
 // they hang above the exit boards
 if(style.stars&&roofed&&s%4===0&&!blocked(p,ds,2))for(const d of [-1,1])star(x+d*width*.24,s,up(x+d*width*.24),style.stars+((s/4)%2?.12:0),1.05,box,quad)
 const exitBay=st.name==='Museum'?[-48,0,48].some(a=>Math.abs(ds-a)<2):s%32===0&&s%12
 if(roofed&&exitBay&&!blocked(p,ds,3.5)){
  // 2.2 m clear above the platform under a low ceiling. The hanger ends above the board, so that it stands in front
  // of no letter
  const y=Math.max(height-1.18,3.41)
  for(const u of style.tubes?[x-width/4,x+width/4]:[x]){
   box(u,(up(u)+y+.15)/2,s,.11,up(u)-y-.15,.1,0x333333)
   board(exit,u,y,s,2.4,box,sign)
  }
 }
 if(Math.abs(s-st.s-route.half)<2){
  const marker=st.s+route.half
  box(side*1.93,1.12,marker,.37,.08,.1,0x4af3c9)
 }
}
