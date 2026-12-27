// City massing, out_bld1 record 34, 10.6 m. OpenStreetMap contributors,
// ways 1096836634-42, north and south endpoints in the straight frame
// at 9900 m on the Finch track. Positive x is west, z points south.
const bays=[
 [28.9,28.6],[37.4,37],[44.6,44.3],[50.9,50.6],[58.4,58.1],
 [65.9,65.6],[72.1,71.8],[78.5,78.2],[84.2,83.9]
]
// The outdoor bake clips the approaches where they meet the building.
// First nine entries are north, the last is the outermost south rail.
// OSM way 35566896 continues for 40.55 m to the first baked sample.
const leads=[
 [28.90,-.26,-138.53],[37.38,-.26,-138.56],[44.50,-.16,-93.60],
 [50.98,-.16,-93.59],[58.33,-.16,-93.62],[65.95,-.16,-93.62],
 [72.09,-.16,-93.73],[78.49,-.16,-93.66],[84.19,-.16,-93.67],
 [84.04,.04,210.55]
]
export function wilsonWidth(s){
 if(s<9725||s>10162)return 0
 return s<9800?46:s>10078?87:106
}
// GTD Aquitaine, Wilson Complex - TTC, 17 May 2008. The paired
// arms, cage and ladder are visible from a passing train. Heights and
// positions are estimated between the sidings, away from the switches.
export const masts=[
 [21.4,-295],[20.8,-255],[20.9,-215],[20.6,-175],[20.4,-135],
 [20.4,-95],[20.5,-55],[20.5,-15],[20.5,65],[20.5,105],
 [20.4,145],[20.4,185],[20.3,225],[20.3,265]
]
export function mastPools(P){
 return masts.flatMap(([x,z])=>[-1,1].map(d=>({
  c:P([x+d*3,Math.min(0,z*.002),z]),r:9,head:P([x+d*1.53,8.82,z]),tilt:[0,0]
 })))
}
function floodlights({box,quad},quality,night){
 const steel=0x787f7c
 for(const [x,z] of masts){
  box(x,4.25,z,.18,12,.18,steel)
  box(x,8.89,z,3.38,.10,.10,steel)
  box(x,9.35,z,1.18,.15,.92,steel)
  for(const d of [-1,1]){
   const u=x+d*1.53
   box(u,8.97,z,.57,.25,.37,0x535957)
   quad([u-.28,8.82,z-.18],[u+.28,8.82,z-.18],[u+.28,8.82,z+.18],[u-.28,8.82,z+.18],night?0xffefcb:0xe4e1d6,night?3:1)
   if(!quality)continue
   box(x+d*.52,9.9,z,.05,1.16,.05,steel)
   box(x,10.43,z+d*.28,1.1,.06,.06,steel)
   box(x+d*.22,4.55,z+.21,.04,9.6,.04,steel)
  }
  if(quality===2)for(let i=0;i<26;i++){
   const y=i*.36
   quad([x-.24,y,z+.22],[x+.24,y,z+.22],[x+.24,y+.04,z+.22],[x-.24,y+.04,z+.22],steel)
  }
 }
}
export function wilsonShop({P,box,quad},quality,night,snow,rail){
 floodlights({box,quad},quality,night)
 if(quality)ringLights(box,quad,night)
 // Aquicon's Wilson Complex door and siding photos, Buttcon's north
 // expansion aerial. Door states, rooftop units and window spacing estimated.
 const wall=0xc0beb4,cap=0xe1dfd5,roof=snow?0xeef2f4:0xd9d9cd
 const shade=0x93958e,glass=night?0xb59a64:0x455460
 const block=(l,r,a,b)=>box((l+r)/2,4.35,(a+b)/2,r-l,11.6,b-a,roof,wall)
 block(26.65,41,-137.5,217.4)
 block(41,82,-92.5,217.4)
 block(82,91,-92.5,170)
 block(91,101.4,1.7,170)
 block(91,100.6,-67.7,-49.1)
 box(26.48,10.05,39.95,.42,.23,355,cap)
 box(26.54,5.65,39.95,.29,.62,355,cap)
 box(26.48,.53,39.95,.40,1.86,355,0x8c8d85)
 for(let i=0;i<35;i++){
  const z=-132.5+i*10.14
  if(i%3===0)box(29.6,10.88,z,3.8,1.46,6.2,cap,shade)
  if(i%4!==3){
   box(26.53,7.32,z,.29,1.78,8.6,0x404440)
   box(26.37,7.32,z,.08,1.48,8.27,glass)
  }
  if(quality)for(let k=-4;k<=4;k+=2){
   const t=z+k
   quad([26.30,1.5,t],[26.30,9.93,t],[26.30,9.93,t+.09],[26.30,1.5,t+.09],shade)
  }
 }
 for(const d of [-1,1])for(const [i,pair] of bays.entries()){
  const x=pair[d<0?0:1],z=d<0?(i<2?-137.5:-92.5):(i===8?170:217.4)
  const panel=(u,y,w,h,off,c)=>{
   const a=x+u-w/2,b=a+w,v=z+d*off
   quad([a,y,v],[b,y,v],[b,y+h,v],[a,y+h,v],c,d>0?.84:.96)
  }
  panel(0,-.5,4.32,5.97,.05,0x383d3c)
  panel(0,-.10,3.99,5.38,.10,0xe6e3d8)
  for(const u of [-.87,.87])for(const y of [1.58,2.36])panel(u,y,1.05,.48,.19,0x34413f)
  if(quality)for(let y=.55;y<5.2;y+=.76)panel(0,y,3.98,.04,.14,shade)
  box(x+2.33,2.25,z+d*.21,.26,.68,.32,0xe5b322)
  panel(2.33,2.23,.16,.16,.38,0xb33019)
  if(d<0||i===8){
   const lead=leads[d<0?i:9]
   rail(P(lead),P([x,lead[1],z-d*.04]))
  }
 }
}
// The pose is fixed by two points on the tangent, not the track's
// smoothed frame as it curves into the cut.
export function wilsonFrame(route){
 const origin=route.pos(0,0,9900),far=route.pos(0,0,10000)
 const x=far[0]-origin[0],z=far[2]-origin[2],n=Math.hypot(x,z)
 return {route,origin,right:{x:-z/n,z:x/n}}
}
export function wilsonRoad(path,v,home,frame,park){
 const {origin,right}=frame
 const offset=([x,,z])=>(x-origin[0])*right.x+(z-origin[2])*right.z
 const inYard=p=>{
  const x=p[0]-origin[0],z=p[2]-origin[2],s=x*right.z-z*right.x,w=x*right.x+z*right.z
  return s>=-505&&s<=415&&w>1&&w<144
 }
 if(!path.some(inYard))return false
 for(const p of path)p[1]+=.4
 // Way 210324562 is clipped for 166 m where the game main swings
 // ~2 m towards it. Restore its continuity at an estimated 4.1 m
 // spacing from the displayed main. Taper back to both mapped ends.
 const matches=(x,y)=>v[0]===x&&v[1]===y
 // The map bake stops these short branches at the main clearance
 // boundary. The complete switches are drawn by wilsonSwitch.js.
 if(matches(3266,78107)||matches(5874,74762)||matches(6430,74055))return true
 const parallel=s=>frame.route.pos(4.1,0,s)
 const shift=(p,a,t)=>p.map((u,i)=>u+(a[i]-u)*Math.min(1,Math.max(0,t)))
 if(matches(1488,80364)){
  const last=path.at(-1)
  path.length=0
  for(let s=9600;s>=9440;s-=5)path.push(parallel(s))
  for(let s=9435;s>9398;s-=5){
   const a=parallel(s)
   const u=(9435-s)/37.18,b=parallel(9397.82)
   path.push(a.map((v,j)=>v+(last[j]-b[j])*u*u))
  }
  path.push(last)
 }else if(matches(6250,74286)){
  for(let i=path.length-1;i>=0;i--){
   const [x,,z]=path[i],s=9900+(x-origin[0])*right.z-(z-origin[2])*right.x
   if(s>9684)break
   path[i]=shift(path[i],parallel(s),(9684-s)/73)
  }
  path.push(parallel(9600))
 }else if(matches(1994,79707)){
  // Way 978864568 meets the restored lead at the 9525 m switch.
  const start=parallel(9525)
  for(let i=0;i<path.length;i++){
   const u=i/(path.length-1)
   path[i]=shift(start,path.at(-1),.15+.85*u)
  }
  path.unshift(start)
 }
 // Estimated occupancy. OSM 35566887, 978864593. Recognize either order.
 for(const [l,a,b,c,d,t,primary] of [
  [318,6901,73443,2043,79495,546.74,true],
  [66,3489,77588,4468,76329,9.61,false]
 ]){
  if(v.length!==l)continue
  if(v[0]===c&&v[1]===d&&v[l-3]===a&&v[l-2]===b)path.reverse()
  else if(v[0]!==a||v[1]!==b||v[l-3]!==c||v[l-2]!==d)continue
  park(path,t,home,primary)
 }
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i]
  // The outer fan is tens of metres from either cab. Preserve its
  // rail centres but omit hidden tie edges and distant ballast sides.
  const across=Math.min(offset(a),offset(b))
  home((a[0]+b[0])/2,(a[2]+b[2])/2)?.yard.push([a,b,true,across])
 }
 return true
}

// Private footbridge, OpenStreetMap way 162155367. Follow the three
// mapped corners. The stairs, truss, paint and pier spacing are estimates.
// Keep the first stair between the two leads north of the diagonal.
export function yardWalk(road,localMesh,quad,quality){
 const [a,b]=road.p,c=road.p.at(-1)
 const paint=0x84908b,steel=0x556461,deck=0xa9aaa2
 function span(start,end,lean=false){
  const dx=end[0]-start[0],dz=end[2]-start[2],l=Math.hypot(dx,dz)
  const {box,quad:face}=localMesh(start,{x:-dz/l,z:dx/l},quad)
  box(0,-.19,l/2,2.04,.38,l+.04,deck,steel)
  const count=Math.ceil(l/2.8)
  for(const d of [-1,1]){
   const x=d*.98
   for(const y of [.07,1.29])box(x,y,l/2,.13,.15,l,paint,steel)
   for(let i=0;i<count;i++){
    const z=i*l/count,u=(i+1)*l/count
    box(x,.68,z,.09,1.3,.09,steel)
    if(quality){
     const h=i%2?.1:1.25,k=1.35-h
     face([x,h,z],[x,h+.11,z],[x,k+.11,u],[x,k,u],paint)
    }
   }
   box(x,.68,l,.09,1.3,.09,steel)
   box(x,.65,l/2,.06,.06,l,paint)
  }
  // T-shaped supports, kept off the service tracks and switch blades.
  for(const z of lean?[12.1,27,48.2,67.9,94.1,126].map(t=>t*l/128.1):[.7,4.7]){
   box(0,-3.86,z,.36,6.7,.43,steel)
   box(0,-.52,z,2.2,.36,.58,paint,steel)
  }
  return {box,face,l}
 }
 const north=span(a,b),south=span(b,c,true)
 function stairs({box,face},z,d,n,h){
  const step=h/n,run=.29,centre=d<0?.17:0
  for(let i=0;i<n;i++)box(centre,-(i+.5)*step,z+d*(i+.5)*run,1.53,step+.025,run+.01,deck,steel)
  for(const x of [centre-.76,centre+.76]){
   const end=z+d*run*n
   for(const y of [-.25,.42,1.02])face([x,y,z],[x,y+.12,z],[x,y+.12-h,end],[x,y-h,end],steel)
   for(let i=0;i<=n;i+=4)box(x,.42-step*i,z+d*i*run,.07,1.36,.07,steel)
  }
 }
 // The yard floor is 6.74 m below the deck. Bury the last riser.
 stairs(north,0,-1,38,6.8)
 stairs(south,south.l,1,13,2.28)
}

// Wilson Complex - TTC, GTD Aquitaine (2008). Estimated high mast
// positions in the open fans at 60–70 m centres. Mesh only, no new lights.
export const highMasts=[
 [33,-288],[33,-225],[33,-164],[48,-104],[33,235],[33,304],[36,373]
]
function ringLights(box,face,night){
 for(const [x,z] of highMasts){
  box(x,6,z,.24,16.4,.24,0x828887)
  box(x,.15,z,.5,1.9,.5,0x81817d)
  const p=(a,r,h)=>[x+r*Math.cos(a),h,z+r*Math.sin(a)]
  for(let i=0;i<8;i++){
   const a=Math.PI*i/4,b=a+Math.PI/4
   face(p(a,1,13.91),p(b,1,13.91),p(b,1,14.28),p(a,1,14.28),0x54595b)
   face(p(a,.11,14.1),p(b,.11,14.1),p(b,1,14.1),p(a,1,14.1),0x666c6b)
   face(p(a+.10,1.06,14),p(b-.10,1.06,14),p(b-.10,1.09,14.22),p(a+.10,1.09,14.22),night?0xffefca:0xd2d1c6,night?3:1)
  }
 }
}
