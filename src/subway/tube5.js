// Candidate running tunnels measured along Line 5 eastbound track 0.
// Conservative model allowances at launch/extraction shafts and station
// boxes. Keep both mapped rails unchanged where they converge too soon.
export const radius=2.875,axis=2.05
const minSeparation=6.72
const shafts=[[4130,4500],[7340,7630]]
export function tubes(rows,platforms){
 const mask=rows.map(({s,o,cov})=>cov&&s>=840&&s<=10920&&Math.abs(o)>=minSeparation&&
  !shafts.some(([a,b])=>s>=a&&s<=b)&&
  !platforms.some(p=>p.tube&&s>=p.a-24&&s<=p.b+24))
 const runs=[]
 for(let i=0;i<mask.length;i++){
  if(!mask[i])continue
  const start=i
  while(mask[i+1])i++
  if(rows[i].s-rows[start].s<90)continue
  runs.push([rows[start].s,rows[i].s])
  for(let j=start;j<=i;j++){
   rows[j].tubeIn=j>start
   rows[j].tubeOut=j<i
  }
 }
 return runs
}

// Wire height above rail, estimated. Keep 5.50 m on surface tracks,
// easing over the covered approach boxes. Only for Line 5.
export function wireHeight(s){
 const u=Math.max(0,Math.min(1,(s-640)/195,(11100-s)/175))
 return 5.5-1.05*u*u*(3-2*u)
}
const arc=Math.acos((-axis-.025)/radius)
function profile(n){
 return Array.from({length:n+1},(_,j)=>{
  const t=(2*j/n-1)*arc
  return [radius*Math.sin(t),axis+radius*Math.cos(t)]
 })
}
const shell=[profile(12),profile(20),profile(28)]
export const lampX=2.12,lampY=3.80
export function lining(U,at,a,b,quality,t){
 const curve=shell[quality],n=curve.length-1
 const x0=t?a.o:0,x1=t?b.o:0,y0=t?a.y1:a.y,y1=t?b.y1:b.y
 const A=(x,h)=>at(a.s,x0+x,y0+h),B=(x,h)=>at(b.s,x1+x,y1+h)
 const q=(p,r,u,v,c,k='bore')=>U.quad(p,r,u,v,c,k,1,0)
 // Fan out the circular rim to a rectangular headwall at each end.
 // The two headwalls meet at the midpoint between the tracks.
 function cap(r,P,x){
  const lo=t?x-3.06:r.o/2,hi=t?r.o/2:3.06
  const side=Math.round(n/3)
  function rim(j){
   if(j<=side)return at(r.s,lo,r.y-.025+5.975*j/side)
   if(j>=n-side)return at(r.s,hi,r.y-.025+5.975*(n-j)/side)
   return at(r.s,lo+(hi-lo)*(j-side)/(n-2*side),r.y+5.95)
  }
  for(let j=0;j<n;j++){
   // On the left shoulder use the other diagonal so the triangles
   // stay outside the opening, including the coarse Light profile.
   const u=P(...curve[j]),v=P(...curve[j+1]),l=rim(j),h=rim(j+1)
   if(j<side)q(v,h,l,u,0x5e5b56,'headwall')
   else q(u,v,h,l,0x5e5b56,'headwall')
  }
 }
 if(!a.tubeIn)cap(a,A,x0)
 if(!b.tubeOut)cap(b,B,x1)
 const start=U.p.length/3
 for(let j=0;j<n;j++){
  const u=curve[j],v=curve[j+1]
  q(A(...u),A(...v),B(...v),B(...u),j<n/4||j>=3*n/4?0x77746e:0x6c6b66)
 }
 const end=U.p.length/3
 function band(x,y,h,c){
  q(A(x,y),A(x,y+h),B(x,y+h),B(x,y),c,'conduit')
 }
 for(const sign of [-1,1]){
  band(sign*2.57,1.22,.19,0x3c3c38)
  band(sign*2.60,1.46,.055,0xb3ad9e)
  band(sign*2.61,2.88,.105,0x393c3b)
  if(quality)band(sign*2.64,2.72,.044,0xa09e95)
  // Clip each lamp at mesh cuts, so its centre stays on the 12 m grid.
  for(let m=Math.ceil((a.s-.7)/12)*12;m<b.s+.7;m+=12){
   const point=(s,h)=>{
    const f=(s-a.s)/(b.s-a.s)
    return at(s,x0+(x1-x0)*f+sign*lampX,y0+(y1-y0)*f+h)
   }
   const s=Math.max(a.s,m-.7),e=Math.min(b.s,m+.7)
   if(s>=e)continue
   q(point(s,lampY-.095),point(s,lampY+.095),point(e,lampY+.095),point(e,lampY-.095),0xfff8e0,'light')
  }
 }
 return [start,end]
}

// The second track is measured from Kennedy. These track-1 chainages
// are projections of the four wire ramp endpoints onto its centreline.
export function contact(s,reverse){
 if(reverse){
  const u=Math.min((18278.91-s)/194.55,(s-7818.98)/174.91)
  return wireHeight(640+195*Math.max(0,Math.min(1,u)))
 }
 return wireHeight(s)
}

// Move the elbow of two rigid links to meet the contact wire at height h.
// Base (z,y) = (-1.20,3.50), shoe joint = (-.72,h-.14). The two lengths
// come from the extended pose in citadis.js. Reuse the train mesh.
export function collector(geometry,start,end){
 const attr=geometry.attributes.position,rest=attr.array.slice(start,end)
 const l1=.88**2+2.2**2,l2=.98**2+1.72**2
 let last=5.5
 return h=>{
  if(h===last)return
  last=h
  const dy=h-.14-3.5,d=Math.hypot(.48,dy)
  const along=(l1-l2+d*d)/(2*d),across=Math.sqrt(Math.max(0,l1-along*along))
  const y=3.5+(along*dy-across*.48)/d,z=-1.2+(along*.48+across*dy)/d
  for(let j=0;j<rest.length;j+=3){
   const level=rest[j+1]
   if(level>5)attr.array[start+j+1]=level+h-5.5
   else if(level>4){
    attr.array[start+j+1]=level+y-4.38
    attr.array[start+j+2]=z
   }
  }
  attr.needsUpdate=true
 }
}
