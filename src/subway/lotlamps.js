// Lamp posts in the parking lots beside Lines 1, 2, 5 and 6. The map does not have them: that there are any, where they stand and their height are estimates.
// A post stands at the head of a row, on the line between two bays, with a head over the row on either side.
export const TALL=8.6,REACH=1.5,GLOW=17      // metres: the post, each arm, the pool of light
const APART=28,GRID=30
const lerp=(a,b,t)=>a+(b-a)*t
/** data: the lots of tools/bake_lrt_lots.py. The places {x,z,arm:[x,z]}, far enough apart, none in a lane or a bay.
 *  good(x,z): may a post stand there? */
export function lotLamps(data,[O0,O1],good=()=>true){
 const world=(e,n)=>[O0+e/10,-(O1+n/10)],key=(x,z)=>Math.floor(x/GRID)*65536+Math.floor(z/GRID)
 const lanes=new Map(),bays=new Map(),out=[],near=new Map(),into=(m,x,z,v)=>{const k=key(x,z);(m.get(k)??m.set(k,[]).get(k)).push(v)}
 const about=function*(m,x,z){for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)yield*m.get(key(x+i*GRID,z+j*GRID))??[]}
 for(const [w,...q] of data.lanes)for(let i=2;i<q.length;i+=2){
  const a=world(q[i-2],q[i-1]),b=world(q[i],q[i+1]),l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.ceil(l/2)
  for(let k=0;k<=m;k++)into(lanes,lerp(a[0],b[0],k/(m||1)),lerp(a[1],b[1],k/(m||1)),[lerp(a[0],b[0],k/(m||1)),lerp(a[1],b[1],k/(m||1)),w/20])
 }
 const rows=data.rows.map(([e0,n0,e1,n1,n])=>{const a=world(e0,n0),b=world(e1,n1),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return {a,b,n,tx:(b[0]-a[0])/l,tz:(b[1]-a[1])/l}})
 for(const r of rows)for(let i=0;i<r.n;i++){const u=i/((r.n-1)||1),x=lerp(r.a[0],r.b[0],u),z=lerp(r.a[1],r.b[1],u);into(bays,x,z,[x,z,r.tx,r.tz])}
 const inLane=(x,z)=>{for(const [a,b,h] of about(lanes,x,z))if(Math.hypot(a-x,b-z)<h+.6)return true;return false}
 // a car may stand anywhere up to a metre either side of the middle of its bay, and as far as 2.5 m along it
 const inBay=(x,z)=>{for(const [a,b,tx,tz] of about(bays,x,z)){const u=x-a,v=z-b;if(Math.abs(u*tx+v*tz)<1.1&&Math.abs(u*tz-v*tx)<2.6)return true}return false}
 const alone=(x,z)=>{for(const p of about(near,x,z))if(Math.hypot(p.x-x,p.z-z)<APART)return false;return true}
 for(const r of rows){
  if(r.n<4)continue
  for(const sg of [1,-1])for(let i=1;i<r.n;i++){
   const u=(i-.5)/(r.n-1),x=lerp(r.a[0],r.b[0],u)+r.tz*2.65*sg,z=lerp(r.a[1],r.b[1],u)-r.tx*2.65*sg
   if(!alone(x,z)||inLane(x,z)||inBay(x,z)||!good(x,z))continue
   const p={x,z,arm:[r.tz,-r.tx]};out.push(p);into(near,x,z,p)
  }
 }
 return out
}
/** the post: box(x0,x1,y0,y1,half width,colour) draws a box; the arms run along x */
export function lotLamp(box){
 box(-.28,.28,-.5,.55,.28,0x8d8b86);box(-.1,.1,.55,TALL,.1,0x6d7376);box(-REACH,REACH,TALL-.14,TALL,.06,0x6d7376)
 for(const s of [-1,1]){const a=s*(REACH-.1),b=s*(REACH+.6);box(Math.min(a,b),Math.max(a,b),TALL-.2,TALL,.2,0x383c40);box(Math.min(a,b)+.08,Math.max(a,b)-.08,TALL-.24,TALL-.2,.14,0xe8e4c8)}
}
/** what weather.js needs to light it: p the foot, tilt the slope of the ground */
export const lotPool=(p,arm,tilt)=>({c:[p[0],p[1]+.12,p[2]],r:GLOW,head:[p[0]+arm[0]*(REACH+.25),p[1]+TALL-.25,p[2]+arm[1]*(REACH+.25)],head2:[p[0]-arm[0]*(REACH+.25),p[1]+TALL-.25,p[2]-arm[1]*(REACH+.25)],tilt})
