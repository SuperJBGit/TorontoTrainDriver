// Weeds and scrub on the grass beside Lines 1 and 2: thick on the banks, thin on level ground by the track (photo of a
// train near Rosedale, see dispatch/briefs/bankgreen.md; how thick is an estimate). They stand on the very faces that
// are drawn as grass, so none floats or grows out of a street.
const hash=(a,b,c=0)=>{const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return v-Math.floor(v)}
const inside=(P,x,z)=>{let on=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [a,b]=P[i],[c,d]=P[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)on=!on}return on}
/** plants a square metre: [on a bank, on the level]. How far from the middle of either track, m, and how far out at most */
const KIND={grass:{per:[.55,.12],clear:2.9,out:30},stalk:{per:[.035,.012],clear:3,out:30},scrub:{per:[.17,0],clear:4.6,out:44}}
const CELL=2
/** all of it at once, see growing */
export function plants(...a){const g=growing(...a);for(;;){const r=g.next();if(r.done)return r.value}}
/** what grows on one piece of ground, a little at a time: up to 20 ms on a fast computer in one go. q: the piece as outside.js built it (faces with 2 more green are grass); share: 0 to 1 */
export function*growing(q,model,k,share){
 const out={grass:[],stalk:[],scrub:[]},{p,col,idx}=q
 // everything that is not grass, by squares of 2 m, to see what lies over a plant
 const over=new Map(),key=(i,j)=>i*100003+j
 for(let t=0;t<idx.length;t+=3){
  if(t%900===0&&t)yield
  const [a,b,c]=[idx[t]*3,idx[t+1]*3,idx[t+2]*3]
  if(col[a+1]>1.9&&col[b+1]>1.9&&col[c+1]>1.9)continue
  if(Math.abs((p[b]-p[a])*(p[c+2]-p[a+2])-(p[c]-p[a])*(p[b+2]-p[a+2]))<.05)continue      // upright: nothing lies on it
  const x0=Math.floor(Math.min(p[a],p[b],p[c])/CELL),x1=Math.floor(Math.max(p[a],p[b],p[c])/CELL),z0=Math.floor(Math.min(p[a+2],p[b+2],p[c+2])/CELL),z1=Math.floor(Math.max(p[a+2],p[b+2],p[c+2])/CELL)
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const n=key(i,j),l=over.get(n);if(l)l.push(a,b,c);else over.set(n,[a,b,c])}
 }
 /** is there a face over (x, z) between the heights lo and hi? */
 const covered=(x,z,lo,hi)=>{
  const l=over.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));if(!l)return false
  for(let n=0;n<l.length;n+=3){
   const a=l[n],b=l[n+1],c=l[n+2],D=(p[b+2]-p[c+2])*(p[a]-p[c])+(p[c]-p[b])*(p[a+2]-p[c+2])
   const u=((p[b+2]-p[c+2])*(x-p[c])+(p[c]-p[b])*(z-p[c+2]))/D,w=((p[c+2]-p[a+2])*(x-p[c])+(p[a]-p[c])*(z-p[c+2]))/D
   if(u<-.01||w<-.01||u+w>1.01)continue
   const y=u*p[a+1]+w*p[b+1]+(1-u-w)*p[c+1];if(y>lo&&y<hi)return true
  }
  return false
 }
 // straight overhead anything counts; at the edge of the crown only what is higher than the bank climbs that far, not the path along its top
 const roofed=(x,y,z,h,r,climb)=>covered(x,z,y+.02,y+h+.3)||r>0&&[[r,0],[-r,0],[0,r],[0,-r]].some(([a,b])=>covered(x+a,z+b,y+.6+climb*r,y+h+.3))
 yield
 let X=0,Z=0;for(let i=0;i<p.length;i+=3){X+=p[i]*3/p.length;Z+=p[i+2]*3/p.length}
 const near=model.buildings.map(b=>b.p.map(v=>[v[0],-v[1]])).filter(P=>Math.abs(P[0][0]-X)<220&&Math.abs(P[0][1]-Z)<220)
 // a road that belongs to the next piece of ground may lie on this one's edge
 const roads=[]
 for(const r of model.roads)for(let i=1;i<r.p.length;i++){
  const a=r.p[i-1],b=r.p[i],w=r.w/2+.8
  if(Math.min(a[0],b[0])-w<X+110&&Math.max(a[0],b[0])+w>X-110&&Math.min(a[2],b[2])-w<Z+110&&Math.max(a[2],b[2])+w>Z-110)roads.push([a,b,w])
 }
 const paved=(x,y,z,h)=>roads.some(([a,b,w])=>{
  const dx=b[0]-a[0],dz=b[2]-a[2],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1)))
  if(Math.hypot(a[0]+dx*t-x,a[2]+dz*t-z)>w)return false
  const top=a[1]+(b[1]-a[1])*t;return top>y-.5&&top<y+h+.8
 })
 yield
 let tried=0
 for(let t=0;t<idx.length;t+=3){
  if(t%600===0)yield
  const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3
  if(!(col[a+1]>1.9&&col[b+1]>1.9&&col[c+1]>1.9))continue
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,twice=Math.hypot(nx,ny,nz)
  if(twice<.02)continue
  const flat=Math.abs(ny)/twice,bank=flat<.955?0:1
  if(flat<.35)continue                                      // a wall, not a slope
  const mx=p[a]+(ux+vx)/3,mz=p[a+2]+(uz+vz)/3,mid=model.locate(mx,mz,1)
  if(!mid||mid.row.cov||mid.d>60+Math.sqrt(twice))continue
  for(const kind in KIND){
   const K=KIND[kind],want=twice/2*K.per[bank]*share,n=Math.floor(want+hash(mx,mz,kind.length))
   for(let i=0;i<n;i++){
    if(++tried%40===0)yield
    let u=hash(mx+i*.37,mz,1),v=hash(mx,mz+i*.53,2);if(u+v>1){u=1-u;v=1-v}
    const x=p[a]+ux*u+vx*v,y=p[a+1]+uy*u+vy*v,z=p[a+2]+uz*u+vz*v,l=model.locate(x,z,1)
    if(!l||l.row.cov||l.d>K.out||bank&&l.d>10)continue
    if(Math.min(Math.abs(l.across),Math.abs(l.across-l.row.o1))<K.clear)continue
    // in stretches, with gaps between them
    const patch=.5+.5*Math.sin(l.row.s*.071+Math.sign(l.across)*1.7)*Math.sin(l.row.s*.023+x*.05)
    if(hash(x,z,3)>(kind==='scrub'?patch*1.25:.55+patch*.6))continue
    const r=hash(x,z,4),size=kind==='scrub'?.2+.5*r*r+.16*patch:kind==='grass'?.42+.5*r:.6+.5*r,h=kind==='scrub'?3.6*size*1.15:1.2*size
    if(paved(x,y,z,h))continue
    if(roofed(x,y,z,h,kind==='scrub'?2.1*size:0,Math.sqrt(1-flat*flat)/flat))continue
    if(near.some(P=>inside(P,x,z)))continue
    const g=.82+.36*hash(x,z,5),dry=hash(x,z,6)
    out[kind].push({x,y:y-.05,z,size,tall:.85+.3*hash(x,z,7),turn:hash(x,z,8)*6.283,tint:kind==='stalk'?[g,g,g]:kind==='grass'?[g*(.62+.4*dry*dry),g*1.12,g*.75]:[g*(.8+.3*dry),g*1.08,g*.85]})
   }
  }
 }
 return out
}
