import {two,beam} from './bridge_kit.js'
// King and Church run over the Weston tunnel and meet the surface
// railway at grade (Metrolinx Grade Crossing Design Standard, p. 75).
// Centre lines from the map. Profiles and sidewalk widths are estimates.
// Distances follow each street, skewed at the freight track for the panels.
const streets=[
 // x, north, east/north heading, skew, rail crossing, approach profile
 [-11389,6683.42,129.1,84.2,-.484,19.39,[[-42,57.67],[-35,57.94],[-17,58.56],[4,58.48],[14,58.39],[25,58.38],[33,58.62],[41,58.55]]],
 [-11122,6502.34,62.2,78.6,-.133,28.57,[[-38,54.52],[-30,55.09],[-10,55.15],[15,55.19],[24,55.39],[34,55.38],[39,55.53],[49,55.51]]]
]
export function westonStreets(S,T,[ox,oz]){
 if(ox===-7000&&oz===-2500)return oldWeston(S,T)
 if(ox!==-11500||oz!==-6500)return
 for(const [x,n,dx,dn,skew,cross,profile] of streets){
  const length=Math.hypot(dx,dn),tx=dx/length,tn=dn/length
  const at=(u,v,h)=>[x-ox+(u+v*skew)*tx-v*tn,h,-n-oz-(u+v*skew)*tn-v*tx]
  // Use the surface rail in the current bake. Never assume a crossing
  // where the upper line or the covered tracks are absent.
  let rail=-Infinity,covered=false
  const p=at(cross,0,0),q=at(0,0,0)
  T.near(p[0],p[2],1,(g,d,y)=>{if(!g.cv)rail=Math.max(rail,y)})
  T.near(q[0],q[2],4,g=>{if(g.cv)covered=true})
  if(!covered||!Number.isFinite(rail))continue
  const asphalt=[.12,.123,.128],walk=[.47,.47,.45],edge=[.32,.32,.31],panel=[.19,.19,.18]
  const nodes=[...profile,[cross-2.5,rail-.12],[cross+2.5,rail-.12]].sort((a,b)=>a[0]-b[0])
  for(let i=1;i<nodes.length;i++){
   const [a,ya]=nodes[i-1],[b,yb]=nodes[i]
   const crossing=a>=cross-2.51&&b<=cross+2.51
   const fade=s=>Math.abs(s-cross)<2.51?0:Math.min(1,(s-nodes[0][0])/6,(nodes.at(-1)[0]-s)/6)
   const band=(l,r,h,c)=>S.quad(at(a,l,ya+h*fade(a)),at(b,l,yb+h*fade(b)),at(b,r,yb+h*fade(b)),at(a,r,ya+h*fade(a)),c)
   band(-4.1,4.1,0,crossing?panel:asphalt)
   if(!crossing&&Math.abs((a+b)/2-cross)>6)band(-.06,.06,.026,[.88,.65,.17])
   for(const side of [-1,1]){
    band(side<0?-5.52:4.1,side<0?-4.1:5.52,.105,crossing?panel:walk)
    // Railings along the exposed approach sidewalks. End them before
    // the crossing panels, including the skew of the surface track.
    if(!crossing&&a>=-18&&b<cross-3){
     const edge=side*5.38,steel=[.16,.18,.19],count=Math.ceil((b-a)/2.2)
     for(const h of [.46,.85,1.24])beam(S,at(a,edge,ya+h),at(b,edge,yb+h),.074,.068,steel)
     for(let j=0;j<=count;j++){
      if(!j&&i>1&&nodes[i-2][0]>=-18)continue
      const u=a+(b-a)*j/count,y=ya+(yb-ya)*j/count
      beam(S,at(u,edge,y+.09),at(u,edge,y+1.27),.092,.092,steel,true)
     }
    }
    const v=side*5.52
    two(S,at(a,v,ya+.105*fade(a)),at(b,v,yb+.105*fade(b)),at(b,v,yb-.36),at(a,v,ya-.36),edge)
    two(S,at(a,side*4.1,ya),at(b,side*4.1,yb),at(b,side*4.1,yb+.105*fade(b)),at(a,side*4.1,ya+.105*fade(a)),edge)
   }
  }
 }
}

// OSM 461142652, 9329113, 118517371. Old Weston Road crosses two
// surface tracks obliquely, then carries Junction Road over the cut.
// Local metres east/north. Profiles, panels and widths are estimates.
function oldWeston(S,T){
 const surface=(x,n)=>{
  let z=-Infinity
  T.near(x,-n,.8,(g,d,y)=>{if(!g.cv&&y>41)z=Math.max(z,y)})
  return z
 }
 const a=surface(478,272.76),b=surface(480.46,260.12)
 if(!isFinite(a+b))return
 const asphalt=[.12,.123,.128],side=[.37,.37,.35],steel=[.15,.17,.17],panels=[.195,.197,.19],stripe=[.86,.62,.16]
 // Each cross-section has a skew so the panels follow the rail heads.
 const rows=[
 [464.6,334,43.72,0],[468.4,317,43.58,0],[472,300,43.38,.7],
 [476.03,282.9,a-.11,2.5],[477.23,276.7,a-.11,3.1],[478.77,268.83,a-.11,3.1],
 [479.78,263.57,b-.11,2.8,.035],[481.14,256.67,b-.11,2.8,.035],
 [482.9,247.4,44.02,2.05],[485,236.6,44.18,.8],[488.3,219.9,44.18,0],[491.1,205.6,44.18,0]]
 const p=([x,n,y,k,s=0],v,h=0)=>[x+(.981+k*.193)*v,y+h+s*v,-n+(.981*k-.193)*v]
 function segment(A,B,level=false,rail=false,w=4.1){
  const band=(l,r,h,c)=>S.quad(A(l,h),B(l,h),B(r,h),A(r,h),c)
  band(-w,w,0,level?panels:asphalt)
  // Keep the underside visible from the open tracks below.
  S.quad(A(-w-1.25,-.27),A(w+1.25,-.27),B(w+1.25,-.27),B(-w-1.25,-.27),side)
  if(!level&&w>3)band(-.06,.06,.024,stripe)
  for(const s of [-1,1]){
   const v=s*(w+1.25),l=s*w
   band(Math.min(v,l),Math.max(v,l),.065,level?panels:side)
   two(S,A(l,0),B(l,0),B(l,.065),A(l,.065),side)
   two(S,A(v,.065),B(v,.065),B(v,-.27),A(v,-.27),side)
   if(rail){
    beam(S,A(v,1.1),B(v,1.1),.08,.08,steel,true)
    const lo=A(v,.065),hi=B(v,.065),m=Math.ceil(Math.hypot(lo[0]-hi[0],lo[2]-hi[2])/4)
    for(let j=0;j<=m;j++){const q=lo.map((x,i)=>x+(hi[i]-x)*j/m);beam(S,q,[q[0],q[1]+1.035,q[2]],.09,.09,steel,true)}
   }
  }
 }
 for(let i=1;i<rows.length;i++){
  const end=j=>(v,h)=>p(rows[j],v,h)
  segment(end(i-1),end(i),i===5||i===7,i>=9)
 }
 const junction=(v,h=0)=>[491.1+.981*v,44.18+h,-205.6-.193*v]
 const south=(v,h=0)=>[493.16+.981*v,44.18+h,-195.1-.193*v]
 S.quad(junction(-5.35),south(-5.35),south(5.35),junction(5.35),asphalt)
 S.quad(junction(-5.35,-.27),junction(5.35,-.27),south(5.35,-.27),south(-5.35,-.27),side)
 two(S,junction(5.35),south(5.35),south(5.35,-.27),junction(5.35,-.27),side)
 for(const s of [-1,1])two(S,south(s*3.5),south(s*5.35),south(s*5.35,-.27),south(s*3.5,-.27),side)
 // The west arm uses the same two corner vertices as the junction.
 let last=(v,h)=>{const l=junction(-5.35,h),r=south(-5.35,h);return l.map((x,i)=>x+(r[i]-x)*(.5+v/10.7))}
 for(const [x,n,y] of [[468,192.7,44.14],[442,183.9,43.8],[410,173,43.23],[386,164.8,43.34],[369.4,159.1,43.52]]){
  const next=(v,h=0)=>[x+.323*v,y+h,-n+.946*v]
  segment(last,next,false,x>=410)
  last=next
 }
 last=south
 for(const [x,n,y] of [[495,182.5,44.1],[498.5,165,43.53],[499.5,159.7,43.26]]){
  const next=(v,h=0)=>[x+.981*v,y+h,-n-.193*v]
  segment(last,next,false,n>170,2.25)
  last=next
 }
}