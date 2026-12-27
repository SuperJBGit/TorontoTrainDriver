// The street stops of Lines 5 and 6, after photos (listed in dispatch/briefs/tramstops.md). Sizes are read off them against
// a tram 2.65 m wide, so estimates. No drawing library here, for the tests.
// d is metres from the back of the platform towards the track; on an island, from its middle to both sides.
export const PER=2                       // default number of shelters on a platform
const STEEL=0x5b6066,SOFFIT=0x4a4f54,FROST=0xa9bdb2,DOTS=0x8ea89a,CLEAR=0xb3c6cc,WOOD=0x7b5535,LIME=0x8cc63f,YELLOW=0xd9b23c,BLACK=0x17191b,LAMP=0xfff3d8,AMBER=0xffa92e
const PALE=0xb7c1c8,WHITE=0xe6e8e8,EDGE5=0xd9532c,SEAT=0x9a7a55,BIN=0x8b9094,RED=0xc8202c
/** the level part of a platform, clear of its ramp */
export const level=p=>[p.ramp<0?p.a+p.len:p.a,p.ramp>0?p.b-p.len:p.b]
// TTC station banners and Metrolinx's April 2025 CLC deck, p.19.
// The positions and dimensions are estimates from the visible repeats.
const fourStops=new Set(['Westmore','Stevenson','Emery'])
const marked=new Set(['Westmore','Rowntree Mills','Pearldale','Milvan Rumike','Emery','Norfinch Oakdale'])
export function stopMarker(p){
 if(p.island||p.under||!marked.has(p.name))return
 const [a,b]=level(p)
 return p.ramp>0?b-1.8:a+1.8
}
/** where its shelters stand, [from, to] along the line */
export function shelters(p,L5){
 const [a,b]=level(p),w=Math.min(L5?9:7,(b-a)*.22)
 if(!L5&&fourStops.has(p.name)){
  const width=Math.min(6.5,(b-a)*.128)
  return [.19,.385,.615,.81].map(f=>a+(b-a)*f).map(c=>[c-width/2,c+width/2])
 }
 return [.3,.7].map(k=>a+(b-a)*k).map(c=>[c-w/2,c+w/2])
}
/** metres from the line of the back wall to the back of a side platform */
export const INSET=.3
/** draws all that stands on platform p; E: at, rail (height of the rail), high (platform over rail), M and U (lit and always bright) */
export function furnish(p,E,L5){
 const {at,rail,high,M,U}=E,sides=p.island?[1,-1]:[-p.sg]
 const back=s=>{const [u,v]=p.span(s);return p.island?(u+v)/2:v-p.sg*INSET}
 const V=(s,d,h,k)=>at(s,back(s)+k*d,rail(s)+high+h)
 const face=(a,b,c,d,colour,light=1,up=0,T=M)=>T.quad(a,b,c,d,colour,'platform',light,up)
 /** a box between two places along the line, from d0 to d1 and h0 to h1; it follows the grade */
 const box=(s0,s1,d0,d1,h0,h1,colour,k,T=M,reverse=colour)=>{
  const v=(s,d,h)=>V(s,d,h,k)
  face(v(s0,d0,h1),v(s0,d1,h1),v(s1,d1,h1),v(s1,d0,h1),colour,1,1,T)
  if(h0>.6)face(v(s0,d0,h0),v(s0,d1,h0),v(s1,d1,h0),v(s1,d0,h0),colour,.6,-1,T)
  for(const d of [d0,d1])face(v(s0,d,h0),v(s1,d,h0),v(s1,d,h1),v(s0,d,h1),d===d0?reverse:colour,.9,0,T)
  for(const s of [s0,s1])face(v(s,d0,h0),v(s,d1,h0),v(s,d1,h1),v(s,d0,h1),colour,.78,0,T)
 }
 /** a pane along the line, or across it */
 const pane=(s0,s1,d,h0,h1,colour,k,light=.9)=>face(V(s0,d,h0,k),V(s1,d,h0,k),V(s1,d,h1,k),V(s0,d,h1,k),colour,light)
 const fin=(s,d0,d1,h0,h1,colour,k,light=.8,T=M)=>face(V(s,d0,h0,k),V(s,d1,h0,k),V(s,d1,h1,k),V(s,d0,h1,k),colour,light,0,T)
 const sheet=(s0,s1,d0,h0,d1,h1,colour,k,up,T=M,light=1)=>face(V(s0,d0,h0,k),V(s0,d1,h1,k),V(s1,d1,h1,k),V(s1,d0,h0,k),colour,light,up,T)
 const reach=p.island?1.55:1.75
 p.shelters.forEach(([s0,s1],n)=>{
  const L=s1-s0,bays=L5?4:3
  // the back: posts, and the beam that carries the name
  for(let i=0;i<=bays;i++){const s=s0+L*i/bays;box(s-.05,s+.05,-.05,.05,0,2.6,L5?PALE:STEEL,1)}
  if(p.paleBack)box(s0,s1,-.13,.13,2.4,2.95,BLACK,sides[0],M,WHITE)
  else box(s0,s1,-.13,.13,L5?2.4:2.5,L5?2.95:3.1,L5?BLACK:STEEL,1)
  for(let i=0;i<bays;i++){
   const a=s0+L*i/bays+.07,b=s0+L*(i+1)/bays-.07
   if(L5)pane(a,b,0,.12,2.4,i<2?WHITE:CLEAR,1,i<2?1:.8)
   else{
    pane(a,b,0,1.5,2.48,FROST,1);pane(a,b,0,.15,1.5,DOTS,1)
    // rows of dots, as the pale lines they make from a tram
    for(const h of [.45,.75,1.05,1.35])for(const e of [-.012,.012])pane(a+.05,b-.05,e,h,h+.06,FROST,1)
   }
  }
  for(const k of sides){
   if(L5){
    // one plane that rises to the front, white below, with a thin orange edge
    sheet(s0-.15,s1+.15,-.1,2.95,reach,3.4,WHITE,k,-1);sheet(s0-.15,s1+.15,-.1,3.05,reach,3.5,PALE,k,1)
    face(V(s0-.15,reach,3.4,k),V(s1+.15,reach,3.4,k),V(s1+.15,reach,3.5,k),V(s0-.15,reach,3.5,k),EDGE5)
    for(const s of [s0-.15,s1+.15])face(V(s,-.1,2.95,k),V(s,reach,3.4,k),V(s,reach,3.5,k),V(s,-.1,3.05,k),PALE,.8)
    box(s0-.06,s0+.06,.05,.95,0,3,WHITE,k);fin(s1,.05,.95,.12,2.4,CLEAR,k)
    box(s0+L*.52,s1-.3,.1,.42,.42,.48,SEAT,k);for(const s of [s0+L*.55,s1-.45])box(s-.03,s+.03,.14,.36,0,.42,PALE,k)
    if(!n)box(s0+.4,s0+.58,.02,.14,1,1.45,YELLOW,k)
   }else{
    // level metal panels, then a kink up to a thin edge
    sheet(s0-.1,s1+.1,-.1,3,1.1,3,SOFFIT,k,-1);sheet(s0-.1,s1+.1,1.1,3,reach,3.24,SOFFIT,k,-1)
    sheet(s0-.1,s1+.1,-.1,3.3,reach,3.3,STEEL,k,1)
    face(V(s0-.1,reach,3.24,k),V(s1+.1,reach,3.24,k),V(s1+.1,reach,3.3,k),V(s0-.1,reach,3.3,k),STEEL)
    for(const s of [s0-.1,s1+.1]){face(V(s,-.1,3,k),V(s,1.1,3,k),V(s,1.1,3.3,k),V(s,-.1,3.3,k),STEEL,.8);face(V(s,1.1,3,k),V(s,reach,3.24,k),V(s,reach,3.3,k),V(s,1.1,3.3,k),STEEL,.8)}
    box(s0-.08,s0+.08,.05,1,0,3,STEEL,k);fin(s1,.05,1,.12,2.3,CLEAR,k)
    box(s0+L*.36,s0+L*.64,.12,.55,.42,.49,WOOD,k);box(s0+L*.36,s0+L*.64,.08,.13,.55,.92,WOOD,k)
    for(const s of [s0+L*.39,s0+L*.61])box(s-.04,s+.04,.16,.5,0,.42,STEEL,k)
    if(!n){box(s1-1.15,s1-.35,.08,.6,0,1.75,BLACK,k);pane(s1-1,s1-.6,.61,1.15,1.5,0x5f7f9a,k)}
   }
   // lamps in the ceiling, bright by night and by day
   for(let i=0;i<bays;i++){const s=s0+L*(i+.5)/bays,h=L5?3.13:2.985;sheet(s-.13,s+.13,.55,h,.81,h+(L5?.06:0),LAMP,k,-1,U)}
   // the board with the next tram hangs across under the roof: a heading and a line of light, no time that nobody knows
   if(!n){
    const s=s0+L*.86,h=2.35
    box(s-.05,s+.05,.35,1.55,h,h+.4,BLACK,k)
    for(const d of [.5,1.4])box(s-.015,s+.015,d-.015,d+.015,h+.4,3,STEEL,k)
    for(const e of [-.056,.056])for(const [d0,d1,u,c] of [[.45,.62,.23,0xe8e8e2],[.68,1.4,.25,0xe8e8e2],[.45,.98,.07,AMBER],[1.18,1.42,.07,AMBER]])fin(s+e,d0,d1,h+u,h+u+.08,c,k,1,U)
   }
  }
 })
 const [f0,f1]=level(p),mid=(f0+f1)/2,k=sides[0]
 // a fare post, a bin
 if(!L5){box(mid-.12,mid+.12,-.08,.16,.08,1.35,LIME,k);box(mid-.14,mid+.14,-.1,.18,0,.08,YELLOW,k);pane(mid-.09,mid+.09,.17,.95,1.25,BLACK,k)}
 box(mid+1.4,mid+2.3,-.12,.28,0,1.05,BIN,k);for(const e of [1.45,1.75,2.05])pane(mid+e,mid+e+.2,.29,.8,.95,BLACK,k)
 // lamp posts with a flat arm over the platform
 for(const s of [f0+(f1-f0)*.1,mid-1.5,f0+(f1-f0)*.9]){
  box(s-.06,s+.06,-.18,-.06,0,5,L5?PALE:0x767c80,k)
  for(const q of sides){box(s-.09,s+.09,-.12,1.2,4.94,5.04,L5?PALE:0x767c80,q);sheet(s-.06,s+.06,.35,4.93,1.1,4.93,LAMP,q,-1,U)}
 }
 // Line 6: Westmore and Pearldale TTC photos show a name and circled T
 // at the road edge. Omit the red crest panel: in the cab it reads as a stop signal.
 // Keep it at the rear of the level platform, outside the ramp and shelter.
 if(p.marker!=null){
  const s=p.marker
  box(s-.05,s+.05,.04,.16,0,2.04,STEEL,k)
  box(s-.07,s+.07,-.18,.38,2.04,2.98,BLACK,k)
  for(const sign of [-1,1]){
   const z=s+sign*.074
   // Circle and transit T beneath the name.
   for(let i=0;i<12;i++){
    const R=(a,r)=>V(z,.10+r*Math.cos(a*Math.PI/6),2.34+r*Math.sin(a*Math.PI/6),k)
    face(R(i,.16),R(i+1,.16),R(i+1,.14),R(i,.14),WHITE,1)
   }
   fin(z,.025,.175,2.4,2.43,WHITE,k,1)
   fin(z,.08,.12,2.25,2.4,WHITE,k,1)
  }
 }
 // Line 5: a black pylon with a white T on red, at the end of the ramp's level part
 if(L5&&!p.island){
  const s=p.ramp>0?f1-.7:f0+.7
  box(s-.09,s+.09,-.16,.34,0,2.9,BLACK,k)
  for(const e of [-.1,.1]){fin(s+e,-.13,.31,2.4,2.86,RED,k,1);const o=e*1.08;fin(s+o,-.03,.21,2.7,2.77,WHITE,k,1);fin(s+o,.055,.125,2.48,2.7,WHITE,k,1)}
 }
}
