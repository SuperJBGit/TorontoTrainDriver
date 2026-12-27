// Record exterior vertex ranges while the existing opaque batches are built.
// Platform furniture, shelters, glazing, lit windows and signs keep their light.
export function exterior(B,draw){
 const a=B.m.p.length,b=B.d.p.length
 draw()
 if(B.m.p.length>a)(B.m.walls??=[]).push(a,B.m.p.length)
 if(B.d.p.length>b)(B.d.walls??=[]).push(b,B.d.p.length)
}

// Bake once in station-local metres. Approximate each actual bulb or lit
// panel by the centre of its faces. Index six-metre cells for both batches.
export function lampCells(B){
 if(!B.m.walls&&!B.d.walls)return null
 const cells=new Map(),p=B.lamps.p
 for(let j=0;j+11<p.length;j+=12){
  const x=(p[j]+p[j+3]+p[j+6]+p[j+9])*.25
  const y=(p[j+1]+p[j+4]+p[j+7]+p[j+10])*.25
  const z=(p[j+2]+p[j+5]+p[j+8]+p[j+11])*.25
  const k=Math.floor(x/6)*65536+Math.floor(z/6)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const key=k+a*65536+b
   let bin=cells.get(key)
   if(!bin)cells.set(key,bin=[])
   bin.push(x,y,z)
  }
 }
 splitWalls(B.m,cells)
 return cells
}

export function lampReach(m,cells){
 const {p,n,walls}=m,result=new Uint8Array(p.length/3).fill(255)
 if(!walls)return result
 const house=m.houseStart?.pos??Infinity
 for(let i=0;i<walls.length;i+=2)for(let j=walls[i];j<walls[i+1];j+=3){
  const x=p[j],y=p[j+1],z=p[j+2]
  const bin=cells.get(Math.floor(x/6)*65536+Math.floor(z/6))
  let best=36
  if(bin)for(let k=0;k<bin.length;k+=3){
   const dx=bin[k]-x,dy=bin[k+1]-y,dz=bin[k+2]-z
   const d=dx*dx+dy*dy+dz*dz
   // A light under a roof cannot brighten its upper face. Allow a
   // small inset for flush glazing and the depth of the trim.
   if(d>=best)continue
   const facing=n[j]*dx+n[j+1]*dy+n[j+2]*dz
   // Recessed lights must not snap off at a small change of wall
   // angle. Attenuate a source behind a house face continuously.
   if(j>=house&&Math.abs(n[j+1])<.001)best=Math.min(best,d+9*Math.min(0,facing+.06)**2)
   else if(facing>=-.06)best=d
  }
  const t=1-Math.sqrt(best)/6
  result[j/3]=Math.round(255*(.15+.85*t*t*(3-2*t)))
 }
 // Adjacent wall faces share an edge, but store separate normals.
 // Give their coincident vertices one common brightness at a corner.
 if(house<p.length){
  const joined=new Map()
  for(let j=house;j<p.length;j+=3)if(Math.abs(n[j+1])<.001){
   const k=[p[j],p[j+1],p[j+2]].map(v=>Math.round(v*1000)).join(',')
   const group=joined.get(k)
   if(group)group.push(j/3)
   else joined.set(k,[j/3])
  }
  for(const group of joined.values())if(group.length>1){
   let sum=0
   for(const j of group)sum+=result[j]
   for(const j of group)result[j]=Math.round(sum/group.length)
  }
 }
 return result
}
// Existing vertices stay put. Split long vertical house quads where
// light reaches them, after all doorway and window sources are known.
function splitWalls(m,cells){
 if(!m.houseStart)return
 const {p,n,c,i}=m,from=m.houseStart.index
 const next=i.slice(0,from),start=p.length
 for(let j=from;j<i.length;){
  const a=i[j],b=i[j+1],d=i[j+5],e=i[j+2]
  if(b!==a+1||e!==a+2||i[j+3]!==a||i[j+4]!==e||d!==a+3){
   next.push(a,b,e);j+=3;continue
  }
  j+=6
  const A=a*3,B=b*3,D=d*3,E=e*3
  const dx=p[B]-p[A],dz=p[B+2]-p[A+2],len=Math.hypot(dx,dz)
  let l=a,r=d
  // Parking panels carry their own uniform light mask. Keep those quads intact.
  if(len>3&&!m.parking?.some(([lo,hi])=>a>=lo&&a<hi)&&Math.abs(n[A+1])<.001&&p[D]===p[A]&&p[D+2]===p[A+2]&&p[E]===p[B]&&p[E+2]===p[B+2]){
   const count=Math.ceil(len/2.4),lo=Math.min(p[A+1],p[B+1],p[D+1],p[E+1]),hi=Math.max(p[A+1],p[B+1],p[D+1],p[E+1])
   const cut=(u,v,t)=>m.v(p[u]+dx*t,p[u+1]+(p[v+1]-p[u+1])*t,p[u+2]+dz*t,n[A],n[A+1],n[A+2],c.slice(A,A+3))
   let last=false
   for(let k=0;k<count;k++){
    const t=(k+.5)/count,x=p[A]+t*dx,z=p[A+2]+t*dz
    const bin=cells.get(Math.floor(x/6)*65536+Math.floor(z/6))
    let lit=false
    if(bin)for(let h=0;h<bin.length;h+=3){
     const u=bin[h]-x,w=bin[h+2]-z,y=Math.max(0,lo-bin[h+1],bin[h+1]-hi)
     const s=Math.max(-.5/count,Math.min(.5/count,(u*dx+w*dz)/(len*len)))
     if((u-s*dx)**2+(w-s*dz)**2+y*y<36){lit=true;break}
    }
    if(k&&(lit||last)){
     const u=cut(A,B,k/count),v=cut(D,E,k/count)
     next.push(l,u,v,l,v,r);l=u;r=v
    }
    last=lit
   }
  }
  next.push(l,b,e,l,e,r)
 }
 m.i=next
 if(p.length>start)m.walls.push(start,p.length)
}
