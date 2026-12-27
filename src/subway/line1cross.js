// Direct shared-box links. Each row gives the OpenStreetMap way ID,
// then the switch on the driven main and the projected far switch for
// each direction. Final lateral positions follow the two displayed rails.
const sites={
 1:[
  [35981327,23421.7,23388.8,15736.3,15703.3], // Union
  [1017277565,23882.5,23915.7,15216.3,15249.45], // King
  [1017277566,23915.6,23882.45,15249.5,15216.4], // King
  [550845635,25015.3,25048.85,14083.1,14116.65], // College
  [550845634,25048.3,25016.15,14115.8,14083.65], // College
  [550845651,26443.8,26475.35,12656,12687.45], // Bloor-Yonge
  [550845648,26475.4,26443.85,12687.4,12655.95], // Bloor-Yonge
  [550736228,28128.5,28159.45,10972.3,11003.4], // St. Clair
  [550736227,28159.6,28127.95,11003.9,10972.15], // St. Clair
  [207821592,30276.9,30304,8826.3,8853.55], // Eglinton
  [207821589,30304.1,30278,8852.4,8826.55], // Eglinton
  [550670707,38710.4,38745.95,387.4,423.05], // Finch
  [550670706,38746.1,38710.25,423.2,387.4], // Finch
 ],
}
import {curve,soften,strip} from './turnout.js'
const cache=new WeakMap()
export function links(route,railSpan){
 let list=cache.get(route)
 if(list)return list
 list=[]
 const i=route.stops[0].index?3:1
 for(const row of sites[route.id]??[]){
  const id=row[0]
  const z=row[i+1],s=4*Math.round(z/4),span=railSpan(route,s)
  const m=span.dx/4,near={z:row[i],x:0,m:0},far={z,x:span.mid+(z-s)*m,m}
  const [a,b]=near.z<far.z?[near,far]:[far,near]
  const plan={id,first:a.z,last:b.z},at=curve(a,b,true,true)
  plan.sample=z=>{
   const t=at(z)
   t.x+=soften(route,plan,t)
   return t
  }
  list.push(plan)
 }
 cache.set(route,list)
 return list
}
// The feeds run outside the pair of mains. No conductor passes through
// the turnout or the central diamond, so both outer rails stay continuous.
export function sliceLinks(route,railSpan,s,span,box,quad){
 if(+route.id!==1)return false
 const far=z=>span.mid+(z-s)*span.dx/4
 return drawLinks(links(route,railSpan),s,far,box,quad)
}
// Reuse the shared box switch parts in open air. Coordinates are
// reflected by the caller for turnouts on the right.
export function drawLinks(all,s,far,box,quad,setKind){
 let remove=false
 for(const plan of all){
  const lo=Math.max(plan.first,s-2),hi=Math.min(plan.last,s+2)
  if(lo>=hi)continue
  const mate=all.find(p=>p!==plan&&p.first<plan.last&&p.last>plan.first)
  function section(z){
   const t=plan.sample(z),x=t.x
   t.left=Math.max(x-1.12,far(z)+1.145)
   t.right=Math.min(x+1.12,-1.145)
   if(mate&&z>=mate.first&&z<=mate.last){
    const other=mate.sample(z).x,mid=(other+x)/2
    if(x<other)t.right=Math.min(t.right,mid)
    else t.left=Math.max(t.left,mid)
    t.other=other
   }
   t.right=Math.max(t.left,t.right)
   return t
  }
  const n=Math.ceil((hi-lo)*4)
  let l=section(lo)
  for(let j=1;j<=n;j++){
   const r=section(j===n?hi:lo+(hi-lo)*j/n)
   setKind?.("rail")
   for(const sign of [-1,1]){
    const x=l.x+sign*l.g,y=r.x+sign*r.g
    strip(quad,l.z,r.z,x-.036,x+.036,y-.036,y+.036,.024,-.142,0xb0bbb9,0x483d38)
   }
   setKind?.("ballast")
   strip(quad,l.z,r.z,l.left,l.right,r.left,r.right,-.142,-.345,plan.bed??0x595853,plan.bed??0x464345)
   setKind?.("rail")
   // Short inside check rails protect the frogs where the rails intersect.
   for(const base of [0,far(l.z),l.other]){
    if(base==null||Math.abs(Math.abs(l.x-base)-1.569)>.42)continue
    const sign=Math.sign(base-l.x)
    box((l.x+r.x)/2+sign*.644,-.04,(l.z+r.z)/2,.064,.123,r.z-l.z,0x9f9d97,0x443b36,r.x-l.x)
   }
   if(Math.abs(l.x-far(l.z)/2)<1.95)remove=true
   l=r
  }
  setKind?.("yard")
  const pitch=10/7
  for(let i=Math.ceil(lo/pitch);i*pitch<hi;i++){
   const t=section(i*pitch),w=t.right-t.left
   if(w>.05)box((t.left+t.right)/2,-.14,t.z,w,.04,.21,0x383636)
  }
 }
 return remove
}
