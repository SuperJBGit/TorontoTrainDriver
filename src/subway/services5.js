// Based on the Leaside–Laird running bore. All dimensions are visual estimates except
// the contact height inherited from wireHeight. Side mirrors in the other bore.
// Attachment coordinates use the same flat facets as tube5.js, not an arc.
const arc=Math.acos((-2.05-.025)/2.875)
function edge(h,n){
 const step=2*arc/n,j=Math.floor(Math.acos((h-2.05)/2.875)/step)
 const a=j*step,b=a+step
 const f=((h-2.05)/2.875-Math.cos(a))/(Math.cos(b)-Math.cos(a))
 return 2.875*(Math.sin(a)+(Math.sin(b)-Math.sin(a))*f)
}
const skin=[12,20,28].map(n=>({
 lo:edge(.94,n),hi:edge(1.48,n),lamp:edge(3.80,n),
 crown:4.925-.4*Math.tan(arc/n)
}))
export function services5(U,at,a,b,quality,t,walkSign){
 const S=-walkSign,wall=skin[quality]
 const A=(x,y)=>at(a.s,(t?a.o:0)+x,(t?a.y1:a.y)+y)
 const B=(x,y)=>at(b.s,(t?b.o:0)+x,(t?b.y1:b.y)+y)
 // At mesh cuts interpolate along the actual chord of each track.
 function P(s,x,y){
  if(s===a.s)return A(x,y)
  if(s===b.s)return B(x,y)
  const f=(s-a.s)/(b.s-a.s),p=A(x,y),r=B(x,y)
  return p.map((v,i)=>v+(r[i]-v)*f)
 }
 const q=(l,r,u,v,c,tag='conduit')=>U.quad(l,r,u,v,c,tag,1,0)
 function pipe(x,y,r,colours){
  let h=0,v=r
  for(let i=0;i<colours.length;i++){
   const angle=(i+1)*2*Math.PI/colours.length
   const m=-r*Math.sin(angle),n=r*Math.cos(angle)
   // A cab can never see the rear facets facing the lining.
   if(i===colours.length-2||i===5&&colours.length===8){h=m;v=n;continue}
   q(A(S*(x+h),y+v),A(S*(x+m),y+n),B(S*(x+m),y+n),B(S*(x+h),y+v),colours[i])
   h=m;v=n
  }
 }
 pipe(2.49,1.30,.115,quality?
  [0xe1dfcd,0xc9c9bc,0x9e9f98,0x747773,0x686961,0x82837c,0xa7aaa1,0xd5d4c7]:
  [0xd8d8cb,0xb2b4ab,0x767670,0x90928b,0xc7c8bb])
 const x0=a.contactX,x1=b.contactX
 function bar(u,v,w,h,c){
  q(A(x0+u,v),A(x0+w,h),B(x1+w,h),B(x1+u,v),c,'wire')
 }
 // Contact sole, rigid aluminium sides and the dark groove over the sole.
 bar(-.052,4.45,.052,4.45,0x929597)
 for(const k of [-1,1])bar(k*.052,4.45,k*.052,4.565,0x545454)
 if(quality){
  for(const k of [-1,1])bar(k*.053,4.491,k*.053,4.511,0x282727)
 }
 // One bright 2.2 m face per four assumed 1.5 m lining rings.
 // End lamps clip at both the bore and mesh boundaries.
 for(let m=Math.ceil((a.s-1.1)/6)*6;m<b.s+1.1;m+=6){
  const u=Math.max(a.s,m-1.1),v=Math.min(b.s,m+1.1)
  if(v-u<1e-6)continue
  const F=(s,h)=>P(s,S*(2.12-h*.6),3.80+h)
  q(F(u,-.09),F(u,.09),F(v,.09),F(v,-.09),0xf3f1e6,'light')
  if(quality){
   for(const y of [-.09,.09])q(F(u,y),F(u,1.22*y),F(v,1.22*y),F(v,y),0x676964)
   for(const e of [u,v])if(Math.abs(e-m)>1.099)
    q(F(e,-.11),F(e,.11),P(e,S*wall.lamp,3.80),P(e,S*(wall.lamp+.06),3.69),0x72736f)
  }
 }
 if(!quality)return
 pipe(2.43,1.04,.043,[0xb3b1a1,0x747574,0x4f504c,0x868882])
 // A sagging feed follows the supports. The cable's piecewise linear
 // centreline is independent of the lattice used to split the tunnel.
 for(let m=Math.floor((a.s-3)/1.5)*1.5+3;m<b.s;m+=1.5){
  const u=Math.max(a.s,m),v=Math.min(b.s,m+1.5)
  const loop=s=>1.465-[0,.30,.43,.30][((s-3)/1.5)%4]
  const cable=(s,h)=>P(s,S*2.31,loop(m)+(loop(m+1.5)-loop(m))*(s-m)/1.5+h)
  q(cable(u,0),cable(u,.027),cable(v,.027),cable(v,0),0x262525)
 }
 for(let s=Math.ceil((a.s-3)/6)*6+3;s<b.s;s+=6){
  const p=(x,y)=>P(s,S*x,y)
  q(p(2.29,.94),p(wall.lo,.94),p(wall.hi,1.48),p(2.29,1.48),0x575853)
  q(p(2.29,.94),p(2.29,1.48),P(s+.05,S*2.29,1.48),P(s+.05,S*2.29,.94),0x89897f)
  for(const y of [.94,1.16,1.48]){
   const x=y===.94?wall.lo:y===1.48?wall.hi:2.68
   q(p(2.29,y),p(x,y),P(s+.05,S*x,y),P(s+.05,S*2.29,y),0x929389)
  }
 }
 // Two ribbed insulators hold a short saddle under the crown, every 12 m.
 for(let s=Math.ceil((a.s-6)/12)*12+6;s<b.s;s+=12){
  const p=(x,y)=>P(s,x,y)
  const plate=(x,y,w,h,c)=>q(p(x-w,y),p(x+w,y),p(x+w,h),p(x-w,h),c,'wire')
  for(const k of [-1,1]){
   const x=k*.22
   plate(x,4.615,.045,4.795,0x4b3930)
   for(const y of [4.635,4.689,4.743])plate(x,y,.073,y+.017,0x342d29)
   plate(k*.38,4.82,.02,wall.crown,0x62635f)
  }
  plate(0,4.565,.34,4.615,0x555650)
  plate(0,4.795,.42,4.82,0x464947)
  for(const [x,y] of [[.34,4.565],[.42,4.795]]){
   q(p(-x,y),p(x,y),P(s+.09,x,y),P(s+.09,-x,y),0x757571,'wire')
  }
 }
}
