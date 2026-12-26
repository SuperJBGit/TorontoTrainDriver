// Terminal 1 parking structure. The two covered roadways use OSM 5191213
// and 5191214, snapped to the game's elevated deck ends. Interior grades,
// openings, concrete bands and lights are estimates. All coordinates are
// local to Toronto tile -38,8 and use the same origin as the building mesh.
const roads=[
 [[269.2,-284.3],[280.3,-292.8],[284.6,-295.8],[290.1,-298.8],[444.3,-364.5],[449.4,-367.2],[453.7,-370.3],[459.4,-375.5]],
 [[275,-278.2],[286.6,-287.2],[292.5,-290.8],[299,-293.8],[450.1,-350.9],[457,-354.4],[462.4,-357.9],[470.6,-363.1]]
]
const cement=[.4,.4,.37],shadow=[.046,.053,.057],soffit=[.11,.12,.12],white=[.83,.82,.73],dark=[.02,.025,.03],gold=[.82,.48,.055]
export function garage(m,P,base,top){
 const ox=P[0][0]-503.9,oz=P[0][1]+310.9
 const flat=[0,0,5.5,4],uv=[flat,flat,flat,flat]
 const quad=(a,b,c,d,col)=>m.quad(a,b,c,d,col,uv)
 const two=(a,b,c,d,col)=>{quad(a,b,c,d,col);quad(d,c,b,a,col)}
 for(let i=0;i<P.length;i++){
  const a=P[i],b=P[(i+1)%P.length],L=Math.hypot(b[0]-a[0],b[1]-a[1])
  if(L<.01)continue
  const u=(b[0]-a[0])/L,v=(b[1]-a[1])/L
  const p=(s,h,f=0)=>[a[0]+u*s-v*f,h,a[1]+v*s+u*f]
  const panel=(x,z,y,h,col,f=0)=>{if(z>x&&h>y)quad(p(x,y,f),p(z,y,f),p(z,h,f),p(x,h,f),col)}
  // Decks enter the west face in a pair. On the east face one opening
  // wraps round a corner and serves the fork at the end of the drive.
  const gaps=i===8?[[61.3,80,100.6]]:i===3?[[20,30.4,89.6],[34,L,89.7]]:i===4?[[0,5,89.7]]:[]
  function wall(x,z){
   panel(x,z,base-3,base,soffit)
   for(let j=0;j<8;j++){
    const y=base+(top-base)*j/8,h=base+(top-base)*(j+1)/8
    panel(x,z,y,y+1,cement);panel(x,z,y+1,h-.28,shadow);panel(x,z,h-.28,h,soffit)
   }
   const n=Math.ceil((z-x)/8)
   for(let j=0;j<n;j++){
    const s=x+j*(z-x)/n
    panel(s,Math.min(z,s+.52),base,top,cement,.053)
   }
  }
  let start=0
  for(const [x,z,y]of gaps){
   wall(start,x)
   panel(x,z,base-3,y-.035,cement)
   panel(x,z,y+4.42,top,cement)
   if(i===8){
    panel(70.36,70.84,y,y+4.43,cement,.16)
    for(let j=0;j<5;j++)panel(70.36,70.84,y+.15+j*.38,y+.34+j*.38,gold,.2)
   }
   for(let h=base+(top-base)/8;h<top-.5;h+=(top-base)/8)if(h>y+5.1)panel(x,z,h-.24,h,soffit,.035)
   panel(x,z,y+4.42,y+4.86,soffit,.035)
   if(x>0)panel(x-.42,x,y,y+4.85,cement,.08)
   if(z<L)panel(z,z+.42,y,y+4.85,cement,.08)
   for(let j=x+.28;j<z-.3;j+=.92)panel(j,j+.48,y+4.46,y+4.69,gold,.075)
   start=z
  }
  wall(start,L)
 }
 for(const [index,path] of roads.entries()){
  const dist=[0]
  for(let j=1;j<path.length;j++)dist.push(dist[j-1]+Math.hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]))
  const frames=path.map(([x,z],j)=>{
   const a=path[Math.max(j-1,0)],b=path[Math.min(j+1,path.length-1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
   const s=dist[j]/dist.at(-1),y=100.6-(index?11:10.9)*s
   if(j===0||j===path.length-1){
    const west=!j,edge=west?8:3
    const a=P[edge],b=P[edge+1],len=Math.hypot(b[0]-a[0],b[1]-a[1])
    return (w,h)=>{
     // Meet the face exactly. At the far fork the outer edge turns
     // around the building corner to meet the second ramp.
     const s=west?(index?75.35:66.05)+w*9.35/8.4:index?25.2-w*10.4/8.4:40.44-w*12.88/8.4
     if(s>len){
      const c=P[edge+2],t=(s-len)/Math.hypot(c[0]-b[0],c[1]-b[1])
      return [b[0]+(c[0]-b[0])*t,y+h,b[1]+(c[1]-b[1])*t]
     }
     return [a[0]+(b[0]-a[0])*s/len,y+h,a[1]+(b[1]-a[1])*s/len]
    }
   }
   return (w,h)=>[ox+x-dz*w/l,y+h,oz+z+dx*w/l]
  })
  for(let j=1;j<frames.length;j++){
   const a=frames[j-1],b=frames[j]
   const strip=(u,v,h,k,col)=>two(a(u,h),b(u,h),b(v,k),a(v,k),col)
   strip(-4.2,4.2,.012,.012,[.064,.069,.081])
   strip(-4.2,4.2,4.42,4.42,soffit)
   for(const side of [-1,1]){
    strip(side*3.77,side*3.85,.035,.035,white)
    strip(side*4.02,side*4.19,.04,.24,cement)
    strip(side*4.16,side*4.16,.88,1.08,cement)
    strip(side*4.16,side*4.16,3.68,3.76,white)
    strip(side*1.95,side*2.14,4.38,4.38,white)
    strip(side*4.2,side*4.2,0,4.42,soffit)
   }
   strip(-.066,.066,.035,.035,gold)
  }
 }
}
