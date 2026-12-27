import {storageRoad} from './subyards.js'
// Davisville, in the northbound frame. Identify the mapped siding by the
// west platform and its turnout by their shared vertex, independent of order.
export function yardApproach(route,s,locate,mine){
 const south=mine!==route,station=mine.stops.find(st=>st.look==='davisville')
 // The game extrudes each slab along the driven route. Match that frame
 // in either direction, including the slight bend near the south end.
 const onEdge=t=>south?mine.pos(8.86,0,station.s-(t-s)):route.pos(-13.06,0,t)
 const ref=route.pos(-13.06,0,s)
 const point=(v,i,e,n)=>[e+v[i]/10,v[i+2]/10,-n-v[i+1]/10]
 return {
  open:t=>t>s-156&&t<s+278,
  add(v,e,n,home){
   const path=[]
   let through=false,branch=false
   for(let i=0;i<v.length;i+=3){
    const p=point(v,i,e,n)
    path.push(p)
    if(Math.hypot(p[0]-ref[0],p[2]-ref[2])<9){
     const l=locate(p[0],p[2])
     if(l&&Math.abs(l.across+13.2)<.55)through=true
    }
    if(!i){
     const q=route.pos(-13.06,0,s-46.83)
     branch=Math.hypot(p[0]-q[0],p[2]-q[2])<1
    }
   }
   // Outside the carhouse, raise all the mapped yard rails from the old
   // distant proxy level to railhead height. Wilson is handled separately.
   if(!path.some(q=>Math.hypot(q[0]-ref[0],q[2]-ref[2])<460))return false
   for(const p of path)p[1]+=.4
   if(!through&&!branch){
    storageRoad(v,path,home)
    for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i]
     home((a[0]+b[0])/2,(a[2]+b[2])/2)?.yard.push([a,b,true])
    }
    return true
   }
   let previous
   for(const p of path){
    const l=locate(p[0],p[2]),t=l.row.s+l.along
    // Blend from the slab's fixed clearance to the surveyed curve.
    const d=through?Math.abs(t-s)-77:Math.hypot(p[0]-path[0][0],p[2]-path[0][2])
    const f=Math.max(0,Math.min(1,d/(through?60:13))),u=f*f*(3-2*f)
    const a=onEdge(t).map((x,j)=>x+(p[j]-x)*u)
    if(previous)home((a[0]+previous[0])/2,(a[2]+previous[2])/2)?.yard.push([previous,a,true])
    previous=a
   }
   return true
  }
 }
}
export function drawSiding(a,b,quad,detail){
 const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)
 if(l<.05)return
 const P=(t,x,y)=>[a[0]+dx*t-dz*x/l,a[1]+(b[1]-a[1])*t+y,a[2]+dz*t+dx*x/l]
 const strip=(x,w,y,c,t=0,u=1)=>quad(P(t,x-w/2,y),P(t,x+w/2,y),P(u,x+w/2,y),P(u,x-w/2,y),c)
 strip(0,2.86,-.23,0x766f65)
 if(detail<0){
  for(const x of [-.7845,.7845])strip(x,.083,0,0xb1ada4)
  return
 }
 for(const d of [-1,1])quad(P(0,d*1.43,-.23),P(1,d*1.43,-.23),P(1,d*1.70,-.82),P(0,d*1.70,-.82),0x605e56)
 const count=Math.max(1,Math.round(l/.66))
 for(let i=0;i<count;i++){
  const t=(i+.31)/count,u=(i+.69)/count
  strip(0,2.62,-.15,i%3?0x544840:0x61534a,t,u)
  if(detail>1)for(const q of [t,u])quad(P(q,-1.31,-.15),P(q,1.31,-.15),P(q,1.31,-.23),P(q,-1.31,-.23),0x3c3029)
 }
 for(const x of [-.7845,.7845]){
  strip(x,.083,0,0xb1ada4)
  for(const d of [-.039,.039])quad(P(0,x+d,0),P(1,x+d,0),P(1,x+d,-.16),P(0,x+d,-.16),0x584539)
 }
}
