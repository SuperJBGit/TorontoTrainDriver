// Leaside to Laird, Metrolinx Jan 2021. Estimated dimensions. Positive local
// offsets here are toward the broad walkway, assumed on the cross-passage side.
// Replaces only the two slab lanes. The running rails stay in street.js.
export const walkEdge=1.607
export function bed5(U,at,a,b,quality,t,walkSign){
 const A=(x,h)=>at(a.s,(t?a.o:0)+walkSign*x,(t?a.y1:a.y)+h)
 const B=(x,h)=>at(b.s,(t?b.o:0)+walkSign*x,(t?b.y1:b.y)+h)
 const q=(p,r,u,v,c)=>U.quad(p,r,u,v,c,'slab',1,0)
 // Interpolate along the actual four-metre chord, including its grade.
 const point=(s,x,h)=>{
  const p=A(x,h),r=B(x,h),f=(s-a.s)/(b.s-a.s)
  return [p[0]+f*(r[0]-p[0]),p[1]+f*(r[1]-p[1]),p[2]+f*(r[2]-p[2])]
 }
 const panel=(s,e,x,y,u,v,c)=>q(point(s,x,y),point(s,u,v),point(e,u,v),point(e,x,y),c)
 const strip=(x,y,u,v,c)=>q(A(x,y),A(u,v),B(u,v),B(x,y),c)
 // Flat direct-fix slab and a narrow dark drainage slot along the low kerb.
 // Fade the iron stain across the concrete using the existing colour stream.
 const bed=.001,stain=s=>.42+.07*Math.sin(s*.43)+.04*Math.sin(s*.16)
 const tone=(i,c)=>{if(U.c)for(let k=0;k<3;k++)U.c[U.c.length-12+3*i+k]=Math.pow(((c>>(16-8*k))&255)/255,2.2)}
 const concrete=0xa19c92,rust=0x887362
 const left=-stain(a.s),right=stain(a.s+7),L=-stain(b.s),R=stain(b.s+7)
 q(A(-1.53,bed),A(left,bed),B(L,bed),B(-1.53,bed),concrete)
 q(A(left,bed),A(0,bed),B(0,bed),B(L,bed),concrete)
 tone(1,rust);tone(2,rust)
 q(A(0,bed),A(right,bed),B(R,bed),B(0,bed),concrete)
 tone(0,rust);tone(3,rust)
 q(A(right,bed),A(1.63,bed),B(1.63,bed),B(R,bed),concrete)
 strip(-1.74,-.004,-1.53,bed,0x272523)
 // The outer ends enter the precast lining. Break both walkway faces at
 // each joint rather than layering a nearly coplanar stripe over them.
 strip(-1.74,-.004,-1.74,.22,0x645f59)
 strip(-2.26,.22,-1.74,.22,0x8c857a)
 // The Flexity side window starts 1.79 - 1.20/2 = 1.19 m above rail.
 const face=[0x948e84,0x8d877e,0x9f978a,0x989288][Math.floor(a.s*.25)%4]
 const walk=(s,e,c,top)=>{
  panel(s,e,1.63,-.004,1.63,1.19,c);tone(0,0x68625b);tone(3,0x68625b)
  panel(s,e,1.63,1.19,2.80,1.19,top)
 }
 const first=!a.tubeIn,last=!b.tubeOut
 if(first||last||!quality){
  walk(a.s,b.s,face,0xa29d93)
  if(!first&&!last)return
  const P=first?A:B
  q(P(1.63,-.004),P(1.63,1.19),P(2.80,1.19),P(2.02,-.004),0x625e56)
  q(P(-1.74,-.004),P(-1.74,.22),P(-2.26,.22),P(-2.02,-.004),0x58534c)
 }else{
  walk(a.s,a.s+.048,0x48443e,0x605d56)
  walk(a.s+.048,b.s,face,0xa29d93)
 }
 if(!quality)return
 strip(walkEdge,1.125,walkEdge,1.19,0x928b81)
 strip(walkEdge,1.19,1.63,1.19,0x9f998f)
 strip(-1.55,.014,-1.485,.014,0x938a7a)
}
