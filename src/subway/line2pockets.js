import {curve,strip,soften} from './turnout.js'
import {metroPower} from './infrastructure.js'

// OpenStreetMap siding ways 993316064 and 35928492, with branches
// 993316063 and 993316056 and 35928493 and 35928494. First and last pairs are the switches
// on the two mains. Interior pairs are shared nodes of the siding.
// Metres projected onto each game track. The lateral fraction follows
// the mapped split of the gap so both views fit the smoothed mains.
const sites=[
 [[9908.3,16895.1,0],[9947.6,16855.8,.490],[10147.6,16655.7,.508],[10177.2,16626.1,0]],
 [[15763.8,11037.8,0],[15799.9,11001,.532],[15826.3,10974.5,.492],
  [15873.6,10927,.477],[15885.3,10915.3,.475],[15952.5,10848,.486],[15978.8,10822.2,0]]
]
const plans=[0,1].map(d=>sites.map(nodes=>{
 const row=(d?nodes.slice().reverse():nodes).map(p=>[p[d],d?1-p[2]:p[2]])
 return {row,west:d,first:row[0][0],last:row.at(-1)[0],start:row[1][0],end:row.at(-2)[0]}
}))

export function pocketAt(route,s){
 if(+route.id!==2)return
 const plansHere=plans[route.stops[0].index?1:0]
 for(const plan of plansHere)if(s+2>plan.first&&s-2<plan.last)return plan
}

// Fit endpoints to the rendered mains. Each switch has two equal
// curvature ramps joined by a straight. Its start and end slopes match
// the receiving rails. Exact turnout radii and check rails are estimates.
const curves=new WeakMap()
function fit(plan,route,railSpan){
 const {row}=plan
 const points=row.map(([z,f],i)=>{
  const t=4*Math.round(z/4),span=railSpan(route,t),m=span.dx/4
  return {z,x:(span.mid+m*(z-t))*(i&&i<row.length-1?f:1),m}
 })
 for(let i=1;i<points.length-1;i++){
  const a=points[Math.max(1,i-1)],b=points[Math.min(points.length-2,i+1)]
  points[i].m=(b.x-a.x)/(b.z-a.z)
 }
 return points
}
export function pocket(plan,s,span,box,quad,route,railSpan){
 let cache=curves.get(route)
 if(!cache)curves.set(route,cache=new Map())
 let points=cache.get(plan)
 if(!points){
  points=fit(plan,route,railSpan)
  points[0].tip=points.at(-1).tip=true
  cache.set(plan,points)
 }
 const {west,start,end}=plan
 const far=z=>span.mid+span.dx*(z-s)/4
 let first,last
 for(let i=1;i<points.length;i++){
  const p=points[i-1],q=points[i],a=Math.max(p.z,s-2),b=Math.min(q.z,s+2)
  if(b<=a)continue
  const turn=p.tip||q.tip,near=curve(p,q,turn,false),other=turn&&curve(p,q,turn,true)
  if(!turn){first??=near(a).x;last=near(b).x}
  for(let from=0;from<=(turn?1:0);from++){
   const at=from?other:near,sibling=from?near:other
   function section(z){
    const t=at(z),offset=soften(route,plan,t)
    const mid=turn?(t.x+sibling(z).x)/2+offset:0
    t.x+=offset
    // Clip the paired slab to the main beds and the other switch leg.
    t.left=Math.max(t.x-1.12,far(z)+1.145)
    t.right=Math.min(t.x+1.12,-1.145)
    if(turn){
     if(from)t.right=Math.min(t.right,mid-.01)
     else t.left=Math.max(t.left,mid+.01)
    }
    if(t.right<t.left)t.right=t.left
    return t
   }
   const n=Math.ceil((b-a)/(turn?.25:.75))
   let l=section(a)
   for(let j=1;j<=n;j++){
    const r=section(j===n?b:a+(b-a)*j/n)
    for(const sign of [-1,1]){
     const x=l.x+sign*l.g,y=r.x+sign*r.g
     strip(quad,l.z,r.z,x-.036,x+.036,y-.036,y+.036,.024,-.142,0xb0bbb9,0x483d38)
    }
    strip(quad,l.z,r.z,l.left,l.right,r.left,r.right,-.142,-.345,0x595853,0x464345)
    l=r
   }
   const pitch=10/7
   for(let n=Math.ceil(a/pitch);n*pitch<b;n++){
    const z=n*pitch,t=section(z)
    for(const sign of [-1,1]){
     const x=t.x+sign*t.g
     if(x>t.left&&x<t.right)box(x,-.117,z,.28,.048,.24,0x2e2b29)
    }
   }
   if(!turn)continue
   // Check rails at the running rail and the inner crossing.
   function frog(d0,d1,sign,main){
    if(Math.max(d0,d1)<1.17||Math.min(d0,d1)>1.97||Math.abs(d1-d0)<1e-6)return
    const cross=d=>a+(b-a)*(d-d0)/(d1-d0)
    const lo=Math.max(a,Math.min(cross(1.17),cross(1.97)))
    const hi=Math.min(b,Math.max(cross(1.17),cross(1.97)))
    if(hi<=lo)return
    const z=(lo+hi)/2,x=at(lo).x,y=at(hi).x
    box((x+y)/2+sign*.644,-.04,z,.064,.123,hi-lo,0x9f9d97,0x443b36,y-x)
    if(main)box(from*far(z)+sign*.644,-.04,z,.064,.123,hi-lo,0x9f9d97,0x443b36,from*(far(hi)-far(lo)))
   }
   const sign=from?-1:1,x=at(a).x,y=at(b).x
   frog(Math.abs(x-from*far(a)),Math.abs(y-from*far(b)),sign,true)
   frog(Math.abs(x-sibling(a).x),Math.abs(y-sibling(b).x),-sign,false)
  }
 }
 if(s-2>=start+4&&s+2<=end-4){
  metroPower(2,s,null,null,(x,y,z,w,h,len,col,side)=>{
   box((first+last)/2+(last-first)*(z-s)/4+(west?-x:x),y,z,w,h,len,col,side,(last-first)*len/4)
  })
 }
}
