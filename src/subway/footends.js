// Crossing positions in the Finch and Kennedy reference directions. Only
// spans with exposed ends in the two cab views are included. Station walls
// hide the other landings. Preserve the original footway if no deck fits.
const visible={1:[12380,12734,14096,14292,14402,27078,27181,29692,30094],2:[22912]}
const same=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])<.16
const normal=(a,b)=>{
 const x=b[0]-a[0],z=b[2]-a[2],l=Math.hypot(x,z)
 return [-z/l,x/l]
}
export function joinWalks(id,roads,locate,edges){
 if(!visible[id])return
 const bridges=roads.filter(r=>r.bridge&&!r.bloor&&r.kind!=='foot')
 for(const walk of roads){
  if(walk.kind!=='foot'||!walk.bridge||walk.bloor)continue
  const [x,,z]=walk.p[0],pos=locate(x,z,12)
  if(!pos)continue
  if(+id===1){
   if(Math.hypot(x+5423.3,z+8995.9)<.2){walk.yorkdale=true;continue}
   // The Ranee Avenue path runs along the island, already in the station.
   if(Math.hypot(x+5336.6,z+8806.5)<.2){walk.island=true;continue}
  }
  if(!visible[id].some(s=>Math.abs(pos.row.s+pos.along-s)<21))continue
  const matches=[]
  for(const road of bridges){
   const width=pairedEdge(road,walk)
   if(width)matches.push({road,width})
  }
  if(!matches.length)continue
  for(const {road,width} of matches){
   const p=road.p,side=Math.sign(width[0])
   road.edges??=edges(p)
   road.sidewalks??=new Map()
   const ends=[]
   road.sidewalks.set(side,{width,ends})
   for(const n of [0,p.length-1]){
    const a=p[n],inside=p[n? n-1:1]
    const mate=matches.find(m=>m.road!==road&&same(a,m.road.p[n?0:m.road.p.length-1]))
    if(mate){
     // One carriageway at Lawrence West is split into two mapped spans.
     const other=mate.road.p,j=n?0:other.length-1
     const b=other[n?1:j-1]
     road.edges.set(a,n?normal(inside,b):normal(b,inside))
     a[1]=other[j][1]=Math.max(a[1],other[j][1])
     width[n]=mate.width[j]=(width[n]+mate.width[j])/2
     continue
    }
    // Carry the curb onto the connected approach. Its end follows the
    // pavement instead of dropping a column through the lanes below.
    const approach=roads.find(r=>!r.bridge&&r.w===road.w&&r.kind!=='foot'&&
     (same(a,r.p[0])||same(a,r.p.at(-1))))
    if(!approach)continue
    const atStart=same(a,approach.p[0]),b=approach.p[atStart?1:approach.p.length-2]
    const len=Math.hypot(b[0]-a[0],b[2]-a[2])
    if(len<.5)continue
    const t=Math.min(1,6/len)
    const tangent=n?normal(inside,b):normal(b,inside)
    road.edges.set(a,tangent)
    approach.edges??=edges(approach.p)
    approach.edges.set(approach.p[atStart?0:approach.p.length-1],!!n===atStart?tangent:tangent.map(u=>-u))
    const edge=approach.edges.get(b)??(atStart?normal(a,b):normal(b,a))
    const sign=atStart?1:-1
    const far=b.map((v,i)=>i===1?v:v+sign*side*(n?1:-1)*road.w/2*edge[i/2])
    ends[n]={far,t}
   }
   walk.attached=true
  }
 }
}

// Find the outside edge at each deck cross-section.
// A footway is usable only if the complete road deck is alongside it.
export function pairedEdge(road,walk){
 if(!road.bridge||road.kind==='foot'||!walk.bridge||walk.kind!=='foot'||road.bloor||walk.bloor)return
 const p=road.p,a=p[0],b=p.at(-1),l=Math.hypot(b[0]-a[0],b[2]-a[2])
 if(l<5)return
 const x=(b[0]-a[0])/l,z=(b[2]-a[2])/l
 const along=q=>(q[0]-a[0])*x+(q[2]-a[2])*z
 const across=q=>(q[2]-a[2])*x-(q[0]-a[0])*z
 const path=walk.p.map(q=>[along(q),across(q),q[1]])
 if(path[0][0]>path.at(-1)[0])path.reverse()
 if(path[0][0]>4.2||path.at(-1)[0]<l-4.2)return
 const sign=Math.sign(path[0][1]),widths=[]
 let n=1
 for(const q of p){
  const s=along(q)
  while(n<path.length-1&&s>path[n][0])n++
  const u=path[n-1],v=path[n],span=v[0]-u[0]
  if(span<=0||Math.abs(v[1]-u[1])>.25*span)return
  const t=Math.max(0,Math.min(1,(s-u[0])/span))
  const y=u[2]+t*(v[2]-u[2]),w=sign*(u[1]+t*(v[1]-u[1])-across(q))+walk.w/2
  if(Math.abs(q[1]-y)>.6||w<road.w/2+walk.w-.5||w>road.w/2+walk.w+3.1)return
  widths.push(sign*w)
 }
 return widths
}

// A single slab with a raised curb and a railing on the outside only.
// The approach tapers along the connected road edge. Estimated sidewalk
// height and slab thickness match the neighbouring rendered bridges.
export function sidewalk(road,n,side,P,quad,rail){
 const {width,ends}=road.sidewalks.get(side)
 const w=side*road.w/2
 function section(i){
  const at=(x,h)=>P(road.p[i],x,h)
  return [at(w,0),at(w,.16),at(width[i],.16),at(width[i],-.9),at(w,-.9),at(width[i],1.34)]
 }
 function strip(a,b){
  quad(a[0],a[1],b[1],b[0],0x9d998f)
  quad(a[1],a[2],b[2],b[1],0xada99e)
  quad(a[2],a[3],b[3],b[2],0x878478,.85)
  quad(a[3],a[4],b[4],b[3],0x55565a,.72)
  rail(a[2],a[5],b[5],b[2])
 }
 const a=section(n-1),b=section(n)
 strip(a,b)
 function end(i,at){
  if(!ends[i])return
  const {far,t}=ends[i]
  const to=at[0].map((v,j)=>v+(far[j]-v)*t)
  const off=at[2].map((v,j)=>j===1?0:(v-at[1][j])*.12)
  const tip=(out,h)=>[to[0]+out*off[0],to[1]+h,to[2]+out*off[2]]
  const last=[tip(0,0),tip(0,.02),tip(1,.02),tip(1,-.3),tip(0,-.3),tip(1,1.1)]
  strip(at,last)
  quad(last[1],last[2],last[3],last[4],0x878478,.85)
  quad(at[0],at[4],last[4],last[0],0x878478,.85)
 }
 if(n===1)end(0,a)
 if(n===width.length-1)end(n,b)
}

// Yorkdale, OSM 42785319. TTC Yorkdale station guide and Toronto report
// backgroundfile-117309.pdf pp 1–3: covered walk over Yorkdale Road,
// beneath Allen to the concourse. The stair shells, approach, dimensions
// and finishes are estimates fitted to the scene. No roof-level link.
export function drawYorkdale(road,quad,detail){
 const a=road.p[0],b=road.p.at(-1),dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)
 // t west along the mapped chord, u south. Heights in world metres.
 const p=(t,u,h)=>[a[0]+(dx*t+dz*u)/l,h,a[2]+(dz*t-dx*u)/l]
 const concrete=0xb7b3a9,metal=0x667477,cap=0xbcc2bf,glass=0x50626b,frame=0xd1d3cd
 function side(t,v,u,h,k,c,light=1){
  quad(p(t,u,h),p(v,u,h),p(v,u,k),p(t,u,k),c,light)
 }
 function end(t,u,v,h,k,c,light=1){
  quad(p(t,u,h),p(t,v,h),p(t,v,k),p(t,u,k),c,light)
 }
 function flat(t,v,w,h,c,light=1){
  quad(p(t,-w,h),p(v,-w,h),p(v,w,h),p(t,w,h),c,light)
 }
 // Yorkdale Road reaches 101.20. Keep the 26 m span clear of all lanes.
 // The eastern approach tucks below the shared slab at 105.41.
 function walk(t,v,h,w,n,under){
  const top=h+2.6
  flat(t,v,w,top,cap,under?.6:1)
  flat(t,v,w,h-.4,metal,.57)
  for(const s of [-1,1]){
   const u=s*w,f=s<0?.78:1
   if(under)side(t,v,u,100.8,h-.4,concrete,.53)
   side(t,v,u,h-.4,h+.47,concrete,f)
   side(t,v,u,h+.47,top-.26,glass,f)
   side(t,v,u,top-.26,top,frame,f)
   side(t,v,u+s*.015,h-.12,h+.03,metal,f)
   if(detail&&!under)side(t,v,u+s*.016,top-.75,top-.27,0x84969b,f)
   for(let i=1;i<n;i++){
    const x=t+(v-t)*i/n
    side(x-.055,x+.055,u+s*.032,h+.47,top-.26,frame,f)
   }
  }
 }
 walk(3,29,106.5,1.5,detail?14:7,false)
 walk(-22,-5,102.3,1.48,6,true)
 end(-22,-1.48,1.48,100.8,104.9,metal)
 // Paired entrance at the end of the underpass. The last riser
 // sinks into the estimated ground surface.
 function entrance(t,d,y,count){
  const x=t+d*.025
  end(x,-1.15,1.15,y,y+2.24,glass)
  end(x+d*.02,-.04,.04,y,y+2.24,frame)
  end(x+d*.02,-1.15,1.15,y+2.24,y+2.35,frame)
  const start=t+d*.82
  flat(t,start,1.27,y,concrete)
  for(let i=0;i<count;i++){
   const q=start+d*i*.29,h=y-i*.18
   end(q,-1.27,1.27,h-.18,h,concrete,.72)
   if(i<count-1)flat(q,q+d*.29,1.27,h-.18,concrete)
  }
  for(const s of [-1,1]){
   const u=s*1.27
   side(t,start,u,y-count*.18,y,concrete,.7)
   for(let i=1;i<count;i++)side(start+d*(i-1)*.29,start+d*i*.29,u,y-count*.18,y-i*.18,concrete,.7)
  }
 }
 entrance(-22,-1,102.3,8)
 // Enclosed stair towers. Sloped window bands trace the flights on
 // opaque walls. Their actual interiors and further routes are omitted.
 function stairs(t,v,base,west){
  const w=2.1,roof=109.52
  flat(t,v,w,roof,cap)
  for(const x of [t,v]){
   end(x,-w,w,100.7,roof-.25,concrete,x===t?.92:.78)
   end(x,-w,w,roof-.25,roof,metal)
  }
  // Upper landing seen from the railway above the lower passage.
  const d=west?1:-1,x=(west?v:t)+d*.025
  end(x,-1.61,1.61,107.04,108.95,glass)
  for(const u of [-.54,.54])end(x+d*.02,u-.05,u+.05,107.04,108.95,frame)
  end(x+d*.02,-1.61,1.61,106.92,107.04,metal)
  for(const s of [-1,1]){
   const u=s*w,f=s<0?.77:1
   side(t,v,u,100.7,roof-.25,concrete,f)
   side(t,v,u,roof-.25,roof,metal,f)
   const run=(v-t-1.46)*(west?.6:1),low=base+.63,mid=(base+106.5)/2+.63,high=107.13
   function flight(y,z){
    const x=t+.73,j=x+run,r=u+s*.025
    quad(p(x,r,y),p(j,r,z),p(j,r,z+1.6),p(x,r,y+1.6),glass,f)
    if(detail)for(let i=1;i<4;i++){
     const a=x+run*i/4,b=y+(z-y)*i/4
     side(a-.04,a+.04,r+s*.018,b,b+1.6,frame,f)
    }
   }
   // A return flight on the mall side, straight descent on the east.
   if(west){
    flight(low,mid-.99);flight(high,mid+.99)
    side(t+.9+run,v-.73,u+s*.025,mid-.3,mid+1.9,glass,f)
   }
   else flight(low,high)
  }
 }
 stairs(-5,3,102.3,false)
 stairs(29,35,101.68,true)
 entrance(35,1,101.68,2)
}
