import {stops,westX} from './service.js'
// Sections are measured along the eastbound GTFS shape in metres.
// Type and order follow the construction records. Portal positions are estimates.
export const structures=[
 // Kapasky, Tunnel Visions 0200. Negative distances are scenic only.
 // Switch length, spacing and the continuation beyond are estimates.
 [-Infinity,-216,'box','West approach'],
 [-216,-72,'junction','Yonge west'],
 [76,216,'junction','Yonge'],
 [216,292,'box','Doris approach'],
 [2128,2268,'junction','Bayview'],
 [3680,3790,'box','West Leslie approach'],
 [3940,4020,'box','East Leslie approach'],
 [4020,4080,'river','East Don'],
 [4080,4172,'box','East launch'],
 [5128,5272,'junction','Don Mills'],
 [5424,5800,'box','Tail']
]
export function section(s){
 const station=stops.findIndex(st=>Math.abs(st.s-s)<76)
 if(station!==-1)return {station,type:'station'}
 const [from,to,type='bore',name]=structures.find(([a,b])=>s>=a&&s<b)??[]
 return {station,type,name,from,to}
}
export const radius=2.6
export const axisHeight=1.96
// Contact surface and insulated supports informed by the TTC close-up at
// https://commons.wikimedia.org/wiki/File:Third_Rail_for_Toronto_Transit_Commission.jpg
// Geometry, support pitch and short breaks at chamber ends are visual estimates.
// Keep the two feeds outside the running tracks, clear of the crossing routes.
function powerRail(s,x,box,start=false,end=false,dx=0){
 const a=s-2+(start?.6:0),b=s+2-(end?.6:0),z=(a+b)/2
 box(x,.135,z,.086,.104,b-a,0x766b62,0x4e4844,dx)
 box(x,.205,z,.135,.038,b-a,0xb7b5ae,0x706a65,dx)
 // Cast bases follow every second tie, including across chunk boundaries.
 const pitch=20/7
 for(let n=Math.ceil((s-2)/pitch);n*pitch<s+2-1e-6;n++){
  const p=n*pitch
  if(start&&p<a+.13||end&&p>b-.13)continue
  const post=x+dx*(p-s)/4
  box(post,-.256,p,.27,.28,.35,0x696461,0x494443,dx*.35/4)
  box(post,-.029,p,.147,.18,.145,0xb6aba0,0x837768,dx*.145/4)
  box(post,.071,p,.225,.039,.236,0x494641,0x393332,dx*.236/4)
 }
}

export function powerRails(s,info,reverse,parallel,box){
 const junction=info.type==='junction'
 // Move the feed to the outside of each switch route.
 if(info.station===0)return powerRail(s,-1.24,box)
 const both=parallel||junction||info.station>0||info.name==='West approach'
 const start=junction&&s===info.from,end=junction&&s+4===info.to
 if(both||!reverse)powerRail(s,1.24,box,start,end)
 if(both||reverse)powerRail(s,-11.48,box,start,end)
}

// Lines 1 and 2: away from the platform, including the opposite track
// inside a station or common box. Open-air distant tracks use their own mesh.
export function metroPower(id,s,st,span,box,gap=false){
 if(+id!==1&&+id!==2)return
 const sign=st?.side==='right'?-1:1
 if(!gap)powerRail(s,sign*1.24,box)
 if(st){
  if(st.gap<18)powerRail(s,(st.platform==='centre'?-sign:sign)*st.gap-sign*1.24,box)
 }else if(span&&Math.abs(span.mid)>3.35)powerRail(s,span.mid-1.24,box,false,false,span.dx)
}
/** slab: the floor's own colour, where a station has one */
export function trackbed(s,lit,box,offset=0,distant=false,slab=null){
 const x=offset
 // At 60 m per 42 units a typical paired tie spans about 1.43 m.
 const pitch=10/7
 for(let n=Math.ceil((s-2)/pitch);n*pitch<s+2-1e-6;n++){
  const z=n*pitch
  box(x,-.23,z,2.27,.16,pitch-.026,slab??(lit?0x95908a:0x626462),0x464345)
  if(distant)continue
  for(const r of [-.7845,.7845])for(const e of [-1,1]){
   const a=z+e*pitch/4
   box(x+r,-.345,a,.3,.075,.3,0x191820)
   box(x+r,-.129,a,.33,.05,.22,0x232328)
   box(x+r,-.095,a,.255,.033,.18,0x555259)
  }
 }
 for(const r of [-.7845,.7845]){
  if(distant){
   box(x+r,-.06,s,.074,.18,4,0xbdc7ce,0x4a3b36)
   continue
  }
  box(x+r,-.068,s,.1,.145,4,0x807f7b,0x4a3b36)
  box(x+r,.006,s,.074,.048,4,lit?0xfcffff:0xbdc7ce,0x707b82)
 }
}
// Out of doors on Lines 1 and 2, as photos of the track beside Allen Road show it (Wikimedia Commons, "Subway Tracks along
// Allen Road, August 7 2025"; "On track to Eglinton West TTC"): wooden ties in gravel that reaches nearly to their tops,
// rust on the sides of the rails. No photo of Line 2's open parts was found: the same there.
// Exposed bridge apron and paired concrete supports, shared by both
// tracks. As on station floors the shades are estimates.
export const BRIDGE_FLOOR=0x888680,BRIDGE_PAD=0x97958e
export const PEBBLE=0xa39a8d,TIES=[0x8a7a68,0x7d6c5a,0x94836f,0x75675a],RUST=0x6e4a36
const TIE=.61
/** o: metres to the side of the driven track; to: gravel as far as there, for a second track beside it */
export function openbed(s,box,quad,o=0,to=null){
 // gravel: level under the track, and down on both sides to below the floor beside it
 for(const [a,b,c,d] of [[-1.7,-.2,1.7,-.2],[-2.35,-.36,-1.7,-.2],[1.7,-.2,2.35,-.36]])quad([o+a,b,s-2],[o+c,d,s-2],[o+c,d,s+2],[o+a,b,s+2],PEBBLE)
 if(to!==null)quad([o,-.21,s-2],[to,-.21,s-2],[to,-.21,s+2],[o,-.21,s+2],PEBBLE)
 for(let n=Math.ceil((s-2)/TIE);n*TIE<s+2-1e-6;n++){
  const z=n*TIE,h=Math.abs(Math.sin(n*91.7)*4375.5)%1,x=(h-.5)*.07
  box(o+x,-.2,z,2.5+(h*7%1-.5)*.06,.1,.2,TIES[n*7%4+4&3],0x4d4238)
  for(const r of [-.7845,.7845])box(o+r,-.145,z,.3,.02,.17,RUST)
 }
 for(const r of [-.7845,.7845]){
  box(o+r,-.068,s,.1,.145,4,RUST,RUST)
  box(o+r,.006,s,.074,.048,4,0xbdc7ce,0x7a5c4a)
 }
}
function circle(n,s,r){return [r*Math.sin(n*Math.PI/18),axisHeight+r*Math.cos(n*Math.PI/18),s]}
export function portal(s,quad){
 for(let j=0;j<36;j++){
  const outer=n=>{
   const [x,y]=circle(n,s,7)
   return [Math.max(-2.78,Math.min(2.78,x)),Math.max(-.39,Math.min(5.58,y)),s]
  }
  quad(circle(j,s,2.595),circle(j+1,s,2.595),outer(j+1),outer(j),0x555f66)
  quad(circle(j,s-.006,2.58),circle(j+1,s-.006,2.58),circle(j+1,s-.006,2.7),circle(j,s-.006,2.7),0x81868a)
 }
}
export const ringPitch=1.4
// Segment angles and key clocking approximated. Six panels plus a short key.
export const arcUnits=[2,5,6,6,6,6,5]
/** Is the lamp at s one of the amber ones? every: metres from lamp to lamp. The photos in dispatch/briefs/tunlight.md show both kinds mixed; which are which is made up. light.js counts the same way */
export const amber=(s,every)=>(Math.round(s/every)*7%5+5)%5<2
const lamp=(s,every,warm)=>warm&&amber(s,every)?0xffcf8c:0xe3faff
/** lamps: {side, warm}: on one side only, as in the older tunnels, and some of them amber */
export function bore(s,box,quad,lamps={side:0,warm:false}){
 // All tiles share one longitudinal origin. Split a ring at a mesh boundary
 // without introducing a visible joint or duplicating a lining segment.
 for(let n=Math.floor((s-2)/ringPitch);n*ringPitch<s+2;n++){
  const z=n*ringPitch,end=(n+1)*ringPitch
  if(end<=s-2)continue
  const face=(a,b,e,f,r,c)=>{
   e=Math.max(e,s-2);f=Math.min(f,s+2)
   if(f>e)quad(circle(a,e,r),circle(b,e,r),circle(b,f,r),circle(a,f,r),c)
  }
  let m=(n%2?1:-3)
  for(const width of arcUnits){
   for(let j=m;j<m+width;j++){
    const angle=j*Math.PI/18
    const v=Math.round(49+15*Math.cos(angle)+19*Math.cos(z*Math.PI/8)+3*Math.sin(z*91+m))
    face(j,j+1,z,end,radius,(v<<16)+((v+4)<<8)+v+6)
    face(j,j+1,z,z+.022,2.594,0x181d20)
   }
   face(m,m+.055,z,end,2.592,0x1b2024)
   for(const j of (width===2?[1]:[1.15,width-1.15])){
    face(m+j-.135,m+j+.135,z+.035,z+.19,2.59,0x272c31)
    face(m+j-.065,m+j+.065,z+.077,z+.145,2.584,0x73767a)
   }
   m+=width
  }
 }
 for(const a of [-1,1]){
  box(a*1.806,.56,s,.58,.15,4,0x686d6d,0x333a3d)
  for(let j=0;j<5;j++)box(a*2.37,1.21+j*.16,s,.077,.078,4,j===4?0x724630:0x14171c)
  box(a*2.403,1.54,s,.19,1.02,.082,0x606164)
  box(a*1.465,4.058,s,.14,.105,4,0x282e33)
  if(!(s%16)&&a!==-lamps.side){
   const c=lamp(s,16,lamps.warm)
   box(a*2.14,3.1,s,.19,.23,1.84,0x545a61,0x8b999d)
   box(a*2.02,3.09,s,.065,.128,1.76,c,c)
  }
  if(!(s%16)){
   box(a*1.98,.77,s,.12,.2,.24,0xedbb5e)
  }
 }
}
// at: the tunnel type along this line. Lines made from data draw their own
// portals from the bored side, so they pass one that never asks for any.
export function concrete(s,info,box,quad,at=section,warm=false){
 const junction=info.type==='junction',river=info.type==='river',west=info.name==='Yonge west'
 // Continue both rails beyond the switch, through the fog. Distant
 // spacing and intermediate piers are illustrative.
 const approach=info.name==='West approach'
 const left=junction||approach?-13.02:-2.78
 box((left+2.78)/2,5.13,s,2.78-left,.43,4,0x414347,0x565a5e)
 box((left+2.78)/2,-.56,s,2.78-left,.34,4,0x414143)
 for(const x of [left,2.78]){
  const a=x<0?-1:1
  box(x,2.28,s,.26,5.39,4,0x45494b,river?0x80776a:0x656965)
  for(const y of [1.04,2.65,4.26]){
   box(x-a*.136,y,s,.012,.028,4,0x343637)
   for(const dz of [-1.6,1.6])box(x-a*.144,y-.19,s+dz,.016,.067,.067,0x373636)
  }
  box(x-a*.17,2.3,s-1.97,.1,5.24,.045,0x252b31)
  box(x-a*.46,.64,s,.75,.17,4,0x8c9293,0x45494a)
  for(let j=0;j<3;j++)box(x-a*.234,1.32+j*.21,s,.065,.08,4,0x1e2427)
  if(west||approach){
   const p=(d,t,z)=>[x-a*d,t,z]
   quad(p(.12,4.16,s-2),p(.91,4.93,s-2),p(.91,4.93,s+2),p(.12,4.16,s+2),0x777368)
  }
  if(!(s%12))box(x-a*.29,3.58,s,.14,.095,2.16,...(warm&&amber(s,12)?[0xffcf8c,0xffcf8c]:[0xf4f6ed,0xf5f9f6]))
 }
 if(approach){
  trackbed(s,false,box,-10.24,true)
  if(!(s%8)){
   box(-5.12,2.26,s,.62,5.27,.72,0x88857c,0x615e59)
   box(-5.12,4.59,s,1.31,.53,.94,0x827f79,0x614f43)
  }
 }
 if(junction){
  // Both mains continue through this chamber. Westbound uses the Yonge crossover.
  trackbed(s,false,box,-10.24)
  // Extended bearers underneath the two routes between the running rails.
  if(s>info.from+18&&s<info.to-18){
   for(const e of [-1.5,-.5,.5,1.5])box(-5.12,-.205,s+e,8.02,.21,.39,0x746c61,0x403c39)
  }
  box(-5.12,4.94,s,15.8,.36,.41,0x34383b)
  if(west){
   // Keep the middle of the turnout clear. Both running tracks meet
   // the station and continue through the western approach.
   if((s<=info.from+16||s>=info.to-16)&&s%8===0){
    box(-5.12,2.26,s,.62,5.27,.72,0x88857c,0x615e59)
    box(-5.12,4.59,s,1.31,.53,.94,0x827f79,0x614f43)
   }
  }
  for(const a of west?[1]:[0,1]){
   function x(z){const dx=westX(96+100*(z-info.from-20)/(info.to-info.from-40));return a?-10.24-dx:dx}
   if(s>info.from+18&&s<info.to-18)for(const r of [-.7845,.7845]){
    const p=(z,l)=>[x(z)+r+l,.041,z]
    quad(p(s-2,-.047),p(s-2,.047),p(s+2,.047),p(s+2,-.047),0xf5f5ef)
    for(const edge of [-.047,.047]){
     const low=z=>[x(z)+r+edge,-.105,z]
     quad(low(s-2),p(s-2,edge),p(s+2,edge),low(s+2),0x686769)
    }
   }
  }
 }else if(river)box(0,4.78,s,5.34,.25,.45,0x363e41)
 for(const dir of [-1,1]){
  const other=at(s+4*dir).type,z=s+dir*1.999
  if(other==='bore')portal(z,quad)
  if(junction&&other!=='junction'&&!(west&&dir<0)){
   box(-5.12,2.26,z,4.70,5.4,.04,0x393b3c)
   if(other==='bore')portal(z,(a,b,c,d,col)=>quad(...[a,b,c,d].map(([x,y,s])=>[x-10.24,y,s]),col))
   // Both running rails now continue into Sheppard-Yonge.
  }
 }
}
// Single-head automatic signals on clear track. There is no following
// service in this bore. Positions, casing and identification plates are
// illustrative. Stay off the crossovers, station ends and the light bays.
export function boreSignal(s,west,box,quad){
 const dir=west?-1:1
 if(s<320||s>5090||s%16!==8)return
 const mark=Math.floor(s/16)
 if((mark+(west?6:0))%13!==0)return
 for(const d of [-48,0,48])if(section(s+d).type!=='bore')return
 const x=2.065*dir
 const part=(dx,y,d,w,h,l,c,side=c)=>box(x+dir*dx,y,s-dir*d,w,h,l,c,side)
 part(.27,2.23,-.1,.55,.085,.12,0x7d8383,0x4e5859)
 part(.225,2.68,-.1,.45,.072,.12,0x808480,0x505556)
 part(0,2.45,0,.352,1.09,.22,0x35393b,0x181f22)
 part(0,2.45,.115,.406,1.12,.035,0x747574,0x494d4e)
 part(0,2.45,.142,.374,1.08,.023,0x111719)
 part(0,1.84,.13,.29,.16,.026,0xd5d4bc)
 part(0,1.84,.15,.19,.028,.018,0x33393b)
 function disc(y,d,r,col){
  const point=i=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),s-dir*d]
  for(let i=1;i<11;i+=2)quad(point(0),point(i),point(i+1),point(i+2),col)
 }
 for(let i=0;i<3;i++){
  const y=2.78-i*.33
  part(0,y+.135,.24,.286,.021,.205,0x333738,0x121618)
  disc(y,.16,.135,0x373d42)
  disc(y,.17,.116,i===0?0x05ae67:0x090f13)
  if(!i)disc(y,.18,.092,0x69ffac)
 }
}

// The other train is visible for up to 138 m before and 211 m beyond
// station centre. Keep the far track under it, including the cut-and-cover
// approaches at Leslie. Beyond 160 m from a shared chamber, fog hides it.
// This is a draw distance, not a claim about the surveyed tunnel length.
function shared(s){
 const {station,type}=section(s)
 return station>0||type==='junction'
}
export function oppositeApproach(s,info,box,quad){
 if(s<=0||info.type==='station'||info.type==='junction')return
 // Each shared chamber is longer than the 80 m probe interval.
 if(!shared(s-80)&&!shared(s+80)&&!shared(s-160)&&!shared(s+160))return
 box(0,-.49,s,6,.2,4,0x292d31)
 const near=shared(s-20)||shared(s+20)
 trackbed(s,false,box,0,!near)
 if(info.type!=='bore'){
  concrete(s,info,box,quad)
  return true
 }
 // At a platform end the rings, fasteners and paired ties are close
 // enough to resolve on both sides of the island.
 if(near){
  bore(s,box,quad)
  return true
 }
 // Deeper in the tunnel only the liner silhouette, cable run,
 // walkways and lights resolve. Skip individual bolts and segment joints.
 for(let j=0;j<36;j+=2){
  const p=(n,d)=>circle(n,s+d,radius)
  quad(p(j,-2),p(j+2,-2),p(j+2,2),p(j,2),j<9||j>=27?0x383c40:0x24272a)
 }
 for(const a of [-1,1]){
  box(a*1.806,.56,s,.58,.15,4,0x686d6d,0x333a3d)
  box(a*2.37,1.53,s,.077,.65,4,0x181b1e)
  if(!(s%16))box(a*2.02,3.09,s,.065,.128,1.76,0xe3faff)
 }
 return true
}
