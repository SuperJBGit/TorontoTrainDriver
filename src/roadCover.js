// Reuse the ground texture above the rail cut. Keep the floor and
// railway height samples separate from the surface used by road paint.
// Match the bank interpolation in tools/bake_cars.py.
export function roadCover(G,d){
 const {n,h}=d,N=n+2,top=h.slice()
 const left=51,right=94,south=71,north=85,stride=right-left+1
 const start=G.getAttribute('position').count,count=stride*(north-south+1)
 // gridIndex is shared across tiles. Only this tile needs additional faces.
 const idx=G.index,indices=new Uint16Array(idx.count+6*(right-left)*(north-south))
 indices.set(idx.array)
 let cursor=idx.count
 function extend(key){
  const attr=G.getAttribute(key),data=new Float32Array((start+count)*attr.itemSize)
  data.set(attr.array)
  G.setAttribute(key,new attr.constructor(data,attr.itemSize))
  return data
 }
 const p=extend('position'),normal=extend('normal'),uv=extend('uv')
 for(let j=south;j<=north;j++){
  const t=(j-south)/(north-south)
  for(let i=left;i<=right;i++)top[j*n+i]=(1-t)*h[south*n+i]+t*h[north*n+i]
 }
 for(let j=south;j<=north;j++)for(let i=left;i<=right;i++){
  const k=j*n+i,f=start+(j-south)*stride+i-left
  p[3*f]=i*5;p[3*f+1]=top[k]/10;p[3*f+2]=-j*5
  const dx=(top[k-1]-top[k+1])/10,dz=(top[k+n]-top[k-n])/10,len=Math.hypot(dx,10,dz)
  normal[3*f]=dx/len;normal[3*f+1]=10/len;normal[3*f+2]=dz/len
  uv[2*f]=i*.01;uv[2*f+1]=j*.01
  if(i===right||j===north)continue
  indices[cursor++]=f;indices[cursor++]=f+1;indices[cursor++]=f+stride+1
  indices[cursor++]=f;indices[cursor++]=f+stride+1;indices[cursor++]=f+stride
  // Suppress coplanar ground on both banks.
  if(j===south||j>=north-2||h[k]>=top[k]-1){
   const o=((j+1)*(N-1)+i+1)*6
   indices.fill(0,o,o+6)
  }
 }
 G.setIndex(new idx.constructor(indices,1))
 return {...d,h:top}
}

// Close the gap between the mapped tunnel and the highway shoulders.
// Local metres east and north. Portal lengths and profiles are estimates.
export function highwayEnds(S,h){
 const face=(a,b,c,d,col)=>{S.quad(a,b,c,d,col);S.quad(d,c,b,a,col)}
 const wall=[.31,.302,.283],shade=[.12,.116,.108],trim=[.49,.47,.42]
 for(const [x,join,north,y] of [[255,287,383.2,77.32],[470,438,389.2,76.55]]){
  const dir=Math.sign(join-x),centre=u=>north+(u-x)*.028
  const pt=(u,v,z)=>[u,z,-centre(u)-v]
  const underside=u=>y-(u-x)*.004
  const edge=(u,v)=>pt(u,v,underside(u))
  face(edge(x,-8),edge(x,8),edge(join,8),edge(join,-8),shade)
  for(const side of [-1,1]){
   const v=side*8
   face(pt(x,v,y-8.5),edge(x,v),edge(join,v),pt(join,v,underside(join)-8.5),wall)
   for(let i=0;i<4;i++){
    const u=x+i*(join-x)/4
    S.box(u,underside(u)-3.9,-centre(u)-v,.16,7.9,.19,shade)
   }
  }
  for(let j=71;j<85;j++){
   const z=j*5,a=h[j*101+x/5]/10,b=h[(j+1)*101+x/5]/10
   face([x,a,-z],[x,b,-z-5],[x,y,-z-5],[x,y,-z],wall)
   const lo=north-8,hi=north+8
   for(const [l,r] of [[z,Math.min(z+5,lo)],[Math.max(z,hi),z+5]]){
    if(r>l)face([x,y,-l],[x,y,-r],[x,y-9,-r],[x,y-9,-l],wall)
   }
  }
  const top=h[Math.round(north/5)*101+x/5]/10
  S.box(x+.15*dir,top+.22,-north,.42,.5,37,trim)
  for(const s of [-1,1])S.box(x+.1*dir,y-3.8,-north-s*8.34,.55,7.8,.6,trim)
 }
}

// Run the diagonal along a steep bank between neighbouring roads.
// The shared index belongs to every other terrain tile as well.
export function bankFaces(G,n,cells){
 const N=n+2,index=G.index.clone()
 for(const k of cells){
  const i=k%n+1,j=Math.floor(k/n)+1,a=j*N+i
  index.array.set([a,a+1,a+N,a+1,a+N+1,a+N],6*(j*(N-1)+i))
 }
 G.setIndex(index)
}
