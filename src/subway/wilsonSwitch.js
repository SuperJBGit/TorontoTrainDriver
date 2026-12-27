// OpenStreetMap contributors. S increases toward Finch. A and D join
// the two mains, B C and E meet the existing yard rails. The second
// column is the point on the driven main. The third is the far joint.
// Yard offsets and grades match the rendered decimetre map at the joint.
export const connections=[
 [978864569,9672.233,9608.797],
 [210324571,9686.355,9736.616,4.484,.018,.013],
 [551051020,10199.089,10146.357,3.930,-.003,.005],
 [551051022,10216.135,10279.448],
 [551051025,10277.788,10236.301,3.948,-.005,.040]
]
import {curve,soften,strip} from './turnout.js'
import {PEBBLE} from './infrastructure.js'
import {drawLinks} from './line1cross.js'

export function wilsonLinks(route,rows){
 return connections.map(([id,near,end,offset,m,rise])=>{
  const mirror=offset?-1:1
  if(!offset){
   const j=rows.findIndex(r=>r.s>=end)
   const a=rows[j-1],b=rows[j],t=(end-a.s)/(b.s-a.s)
   m=(b.o1-a.o1)/(b.s-a.s)
   offset=a.o1+(b.o1-a.o1)*t
   rise=(a.h1-a.h)*(1-t)+(b.h1-b.h)*t
  }
  const a={z:near,x:0,m:0},b={z:end,x:offset,m}
  const [left,right]=near<end?[a,b]:[b,a]
  const plan={id,first:left.z,last:right.z,mirror,bed:PEBBLE}
  const at=curve(left,right,true,true)
  plan.sample=z=>{
   const t=at(z)
   t.x=mirror*(t.x+soften(route,plan,t))
   return t
  }
  // Mirror the existing left-hand crossing parts for a right-hand spur.
  plan.far=z=>mirror*(offset+m*(z-end))
  plan.height=z=>rise*(z-near)/(end-near)
  return plan
 })
}

export function drawWilsonLink(plan,route,quad,lo,hi,setKind){
 const frames=new Map()
 const P=([x,y,z])=>{
  let f=frames.get(z)
  if(!f){f=route.axis(z);frames.set(z,f)}
  const [p,r]=f,u=x*plan.mirror
  return [p.x+u*r.x,p.y+(y+plan.height(z)),p.z+u*r.z]
 }
 const face=(a,b,c,d,col)=>quad(P(a),P(b),P(c),P(d),col)
 const box=(x,y,z,w,h,l,col,side=col,dx=0)=>{
  const a=x-dx/2,b=x+dx/2
  strip(face,z-l/2,z+l/2,a-w/2,a+w/2,b-w/2,b+w/2,y+h/2,y-h/2,col,side)
 }
 for(let s=Math.max(lo,4*Math.round(plan.first/4));s<hi&&s<plan.last+2;s+=4)
  drawLinks([plan],s,plan.far,box,face,setKind)
}

// On the Finch track only. The central crossings never cross the
// outside power rails. For B, C and E stop them where the service
// rail and its vehicle envelope would pass through the conductor.
const gaps=[[9692,9721],[10159,10193],[10246,10273]]
export function powerGap(a,b){
 if(b<9692||a>10273)return false
 return gaps.some(([u,v])=>b>=u&&a<=v)
}
