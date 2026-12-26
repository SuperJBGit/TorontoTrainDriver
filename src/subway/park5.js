// The Ismaili Centre with its glass prayer hall, beside the stop Aga Khan Park & Museum on Line 5.
// Outlines, levels and wall heights: City of Toronto 3D massing. Shape and colours after a photo on Wikipedia ("The
// Ismaili Centre 2022.jpg"). The glass roof's height and facets are estimates. The museum itself stands behind the bank,
// past the edge of the drawn land, and is never seen from a train: it is left out.
const STONE=0xe3e2dc,LIGHT=0xeeede8,ROOF=0xc9c9c4
// easting and northing in game metres
export const HALL={e:3874,n:8835,r:21,level:63.9,wall:6.1,top:25}
const WEST={h:9.8,p:[[3782,8832],[3803,8833],[3817,8835],[3825,8838],[3833,8810],[3798,8805],[3800,8796],[3787,8793],[3778,8824]]}
const LINK={h:6.1,p:[[3825,8838],[3835,8843],[3844,8851],[3856,8846],[3856,8811],[3833,8804],[3825,8838]].slice(0,6)}
const SOUTH={h:11,p:[[3798,8805],[3808,8808],[3815,8783],[3805,8780]]}
const UPPER={h:11.9,p:[[3829,8813],[3817,8810],[3813,8822],[3826,8826]]}
/** the plain block of the map that stands where the Centre is drawn */
export const replaced=b=>{
 const q=b.rec[3];let e=0,n=0
 for(let i=0;i<q.length;i+=2){e+=q[i];n+=q[i+1]}
 e/=q.length*5;n/=q.length*5
 return e>3776&&e<3896&&n>8778&&n<8858
}
/** at: (s, x, y) -> world point beside the line; floor: height of the drawn land, or null; quad(a,b,c,d,colour,kind,light,face) */
export function park5(at,floor){
 const V=(e,n,y)=>[e,y,-n]
 function solid(quad,{p,h},level,colour=STONE){
  const c=p.reduce((a,q)=>[a[0]+q[0]/p.length,a[1]+q[1]/p.length],[0,0])
  p.forEach((a,i)=>{
   const b=p[(i+1)%p.length],low=q=>Math.min(level,floor(q[0],-q[1])??level)-.5
   quad(V(...a,low(a)),V(...b,low(b)),V(...b,level+h),V(...a,level+h),colour,'wall',.86+.14*(i%2),0)
   quad(V(...a,level+h),V(...b,level+h),V(...c,level+h),V(...c,level+h-.001),ROOF,'park',1,1)
  })
 }
 function hall(quad){
  const {e,n,r,level,wall,top}=HALL,ring=(k,m,R,y)=>{const a=k/m*2*Math.PI;return V(e+Math.cos(a)*R,n+Math.sin(a)*R,level+y)}
  for(let k=0;k<28;k++){
   const shade=.88+.12*Math.cos((k+.5)/28*2*Math.PI+2.3)
   quad(ring(k,28,r,-1.5),ring(k+1,28,r,-1.5),ring(k+1,28,r,wall),ring(k,28,r,wall),LIGHT,'wall',shade,0)
   // courses of stone
   for(const y of [1.5,3,4.5])quad(ring(k,28,r+.03,y),ring(k+1,28,r+.03,y),ring(k+1,28,r+.03,y+.05),ring(k,28,r+.03,y+.05),0xc4c3bd,'wall',shade,0)
   quad(ring(k,28,r,wall),ring(k+1,28,r,wall),ring(k+1,28,13,wall),ring(k,28,13,wall),ROOF,'park',1,1)
  }
  // the glass: seven facets that lean in to a small blunt top set off the middle, each with its panes
  const m=7,tones=[0x7fa6c4,0x9cc0d8,0x5f88a8,0x8ab1cc,0x6d97b6,0xa9cadf,0x7499b5],foot=k=>ring(k+.3,m,14.6,wall-.2),head=k=>{const q=ring(k+.3,m,3.2,top);return [q[0]-1.6,q[1]-(k%m===2||k%m===3?1.4:0),q[2]+1]}
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  for(let k=0;k<m;k++){
   const a=foot(k),b=foot(k+1),c=head(k+1),d=head(k)
   quad(a,b,c,d,tones[k],'glass',1,0)
   const out=[(a[0]+b[0])/2-e,0,(a[2]+b[2])/2+n],l=Math.hypot(out[0],out[2]),lift=q=>[q[0]+out[0]/l*.06,q[1]+.03,q[2]+out[2]/l*.06]
   for(let i=1;i<7;i++){const u=mix(a,d,i/7),v=mix(b,c,i/7),w=mix(a,d,(i+.05)/7),x=mix(b,c,(i+.05)/7);quad(lift(u),lift(v),lift(x),lift(w),0xd5e2ea,'glass',1,0)}
   for(let i=0;i<4;i++){const t=i/4,g=.006,u=mix(a,b,t),v=mix(a,b,t+g*2),w=mix(d,c,t+g*2),x=mix(d,c,t);quad(lift(u),lift(v),lift(w),lift(x),0xd5e2ea,'glass',1,0)}
  }
  for(let k=1;k<m-1;k++)quad(head(0),head(k),head(k+1),mix(head(k+1),head(0),.001),0xb9d2e2,'park',1,1)
 }
 return {
  /** the pieces that stand in the chunk of the line from s0 to s1 */
  build(s0,s1,quad){
   if(s0<=13119&&s1>13119){for(const q of [WEST,LINK,SOUTH,UPPER])solid(quad,q,HALL.level);hall(quad)}
  }
 }
}
