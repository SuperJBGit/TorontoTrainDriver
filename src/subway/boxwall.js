import {links} from './line1cross.js'

// TTC cut-and-cover boxes. The 2010 photo King TTC 5182616355 predates
// the replacement scissors (2012). Keep the mapped switches clear.
// Islington TTC east tunnel entrance shows an extra bay on wide splits.
// A 460 mm web follows the reported Eglinton West section. Opening and
// column dimensions and the use of these patterns elsewhere are estimates.
export function division(route,s,span,box,quad,railSpan){
 if(route.id!=='1'&&route.id!=='2')return false
 if(links(route,railSpan).some(p=>s+2>p.first&&s-2<p.last))return true
 // Near an island the rendered rail eases to platform spacing before
 // the mapped axis does. Reserve room for both, including at each seam.
 const limit=d=>{
  const rail=span.mid+d*span.dx/2,other=route.beside(s+2*d)?.x??rail
  return Math.sign(rail)*Math.min(Math.abs(rail),Math.abs(other))/2
 }
 const a=limit(-1),b=limit(1),x=(a+b)/2,dx=b-a
 const gap=Math.abs(x)-Math.abs(dx)/2
 const half=Math.min(.23,gap-1.75)
 if(half<.1)return true
 const reverse=route.stops[0].index!==0
 // The covered cuts near Summerhill and Wilson have open support bays.
 const columns=route.id==='1'&&(reverse?
   (s>10755&&s<12122)||(s>28688&&s<30252):
   (s>27010&&s<28378)||(s>8860&&s<10424))
 // Fit to the 1.495 m rail gauge in the reference photos. Keep the
 // 3 m repeat independent of the 4 m mesh grid. Split a pier where its
 // centre falls on a joint so the two halves meet even on a bend.
 const wilson=columns&&(reverse?s>28000:s<11000)
 const pitch=wilson?8:3
 const first=Math.ceil((s-2)/pitch)*pitch-s
 if(columns){
  if(!wilson)box(x,4.66,s,2*half,.52,4,0x68695e,0x53544b,dx)
  for(let z=first;z<=2;z+=pitch){
   const size=wilson?.8:.5
   const len=Math.abs(z)===2?size/2:size
   const mid=z-Math.sign(z)*(size-len)/2
   box(x+dx*mid/4,2.27,s+mid,half*2,5.28,len,0x797971,0x65675f,dx*len/4)
   if(wilson)continue
   // Cross-beam soffit on the existing roof plane. The supporting
   // capital is contained entirely between the two loading gauges.
   const cap=Math.min(.52,gap-1.73)
   box(x+dx*mid/4,4.44,s+mid,cap*2,.42,len,0x797971,0x595b53,dx*len/4)
   const u=mid-len/2,v=mid+len/2
   const ends=t=>[Math.min(0,span.mid+span.dx*t/4)-2.64,Math.max(0,span.mid+span.dx*t/4)+2.64]
   const [l,r]=ends(u),[a,b]=ends(v)
   quad([l,4.91,s+u],[r,4.91,s+u],[b,4.91,s+v],[a,4.91,s+v],0x353931)
  }
  return true
 }
 // At a joint the displacement of each web depends only on the rail
 // spacing there. Ease a pair into a single divider as the mains converge.
 const delta=v=>Math.max(0,Math.abs(v)-2.95)
 const left=delta(x-dx/2),right=delta(x+dx/2)
 const count=left||right?2:1
 for(let i=0;i<count;i++){
  const sign=i?1:-1,c=x+sign*(left+right)/2,m=dx+sign*(right-left)
  const w=2*half
  box(c,4.29,s,w,1.27,4,0x61615e,0x575b59,m)
  box(c,.015,s,w,.75,4,0x575850,0x444743,m)
  const P=(d,z,h,o=0)=>[c+m*z/4+d*(half+o),h,s+z]
  const lip=Math.min(.32,gap-half-1.72)
  for(const d of [-1,1]){
   quad(P(d,-2,4.49),P(d,2,4.49),P(d,2,4.92,lip),P(d,-2,4.92,lip),0x686a63)
   quad(P(d,-2,3.95,.009),P(d,2,3.95,.009),P(d,2,4.06,.009),P(d,-2,4.06,.009),0x262828)
  }
  for(let z=first;z<=2;z+=pitch){
   const lo=Math.max(-2,z-.92),hi=Math.min(2,z+.92),mid=(lo+hi)/2
   box(c+m*mid/4,1.64,s+mid,w,4.04,hi-lo,0x706c62,0x595b58,m*(hi-lo)/4)
   for(const d of [-1,1]){
    const a=z+d*.92,b=z+d
    if(Math.abs(b)>2)continue
    for(const n of [-1,1])quad(P(n,a,3.51),P(n,a,3.655),P(n,b,3.655),P(n,a,3.51),0x575b59)
    quad(P(-1,a,3.51),P(1,a,3.51),P(1,b,3.655),P(-1,b,3.655),0x3b3c39)
   }
  }
 }
 return true
}
