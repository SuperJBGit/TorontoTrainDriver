// Woods, single trees, fences, walls and hedges behind the sidewalks of Lines 5 and 6, from tools/bake_lrt_greens.py. Where they are is mapped
// (OpenStreetMap); how close the trees of a wood stand, and every height, is an estimate.
import {WALK} from './lots.js'
const hash=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return((n^n>>>15)>>>0)/4294967296}
const STEP=2.5,CLEAR=1.4      // the length of a piece of fence; how far behind the sidewalk a trunk stands

/** paved: lots.js, which knows the ground as drawn. Returns {trees, build(chunk, put)}, put(four corners, colour, kind, light, seen from above) */
export function greens(paved,data,[O0,O1],CHUNK){
 const world=(e,n)=>[O0+e/10,-(O1+n/10)],trees=[],per=new Map()
 /** the ground behind the sidewalk, or null where nothing may stand */
 const spot=(x,z,clear)=>{
  const q=paved.place(x,z);if(!q||q.true&&q.d<WALK[1]+clear)return null
  const y=paved.ground(x,z,q,0);return y===null||paved.onDrive(x,z,clear*.6)?null:{q,y}
 }
 data.trees.forEach(([e,n,kind],i)=>{
  const [x,z]=world(e,n),a=spot(x,z,CLEAR);if(!a)return
  const u=hash(i*7+3),deep=kind===2&&(a.q.true?a.q.d:Math.abs(a.q.l.x))>42      // deep in a wood: half as many, and larger
  if(deep&&hash(i*13+5)<.5)return
  trees.push({s:a.q.l.s,x:a.q.l.x,p:[x,a.y,z],h:(deep?1.2:kind===2?.95:.8)+u*.6,turn:u*31,mapped:true})
 })
 for(const [kind,...q] of data.fences)for(let i=2;i<q.length;i+=2){
  const a=world(q[i-2],q[i-1]),b=world(q[i],q[i+1]),l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(l/STEP))
  for(let j=0;j<m;j++){
   const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],p=at(j/m),r=at((j+1)/m),A=spot(...p,.3),B=spot(...r,.3)
   if(!A||!B||Math.abs(A.y-B.y)>l/m)continue
   const k=Math.floor(A.q.l.s/CHUNK);(per.get(k)??per.set(k,[]).get(k)).push([kind,[p[0],A.y,p[1]],[r[0],B.y,r[1]]])
  }
 }
 function build(k,put){
  for(const [kind,a,b] of per.get(k)??[]){
   const up=(p,y,o=0)=>[p[0]+nx*o,p[1]+y,p[2]+nz*o],l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,nx=-(b[2]-a[2])/l,nz=(b[0]-a[0])/l
   const face=(y0,y1,o,c,light)=>put(up(a,y0,o),up(b,y0,o),up(b,y1,o),up(a,y1,o),c,'garden',light)
   if(kind===0){      // chain link: a post and two rails, nothing between
    const t=.05/l,c=[a[0]+(b[0]-a[0])*t,a[1],a[2]+(b[2]-a[2])*t]
    put(up(a,-.1),up(c,-.1),up(c,1.55),up(a,1.55),0x6d7375,'garden',.9)
    face(1.45,1.52,0,0x7c8284,1);face(.1,.15,0,0x7c8284,.85)
   }else{
    const [w,h,c]=kind===1?[.12,1.1,0xa39f95]:[.4,1.25,0x44602e]
    face(-.2,h,w,c,.95);face(-.2,h,-w,c,.8);put(up(a,h,-w),up(b,h,-w),up(b,h,w),up(a,h,w),c,'garden',1.1,true)
   }
  }
 }
 return {trees,build,per}
}
