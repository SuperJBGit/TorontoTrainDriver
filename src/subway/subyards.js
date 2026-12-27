import {mastPools,wilsonFrame} from './wilsonShop.js'
// Davisville yard scenery. All distances are metres. Heights and colours are estimates.

// A local northbound frame for the shops. All geometry joins the
// surrounding chunk's indexed, vertex-colour mesh.
export function localMesh(origin,right,quad,height=()=>0){
 const {x:rx,z:rz}=right
 const P=([x,y,z])=>[origin[0]+x*rx+z*rz,origin[1]+y+height(z),origin[2]+x*rz-z*rx]
 const face=(a,b,c,d,col,light=1)=>quad(P(a),P(b),P(c),P(d),col,light)
 const box=(x,y,z,w,h,l,top,side=top)=>{
  const a=x-w/2,b=x+w/2,v=z-l/2,u=z+l/2,lo=y-h/2,hi=y+h/2
  const A=[a,hi,v],B=[b,hi,v],C=[b,hi,u],D=[a,hi,u]
  const E=[a,lo,v],F=[b,lo,v],G=[b,lo,u],H=[a,lo,u]
  face(A,B,C,D,top);face(E,H,G,F,side,.57)
  face(A,D,H,E,side,.79);face(B,F,G,C,side,.92)
  face(A,E,F,B,side,.81);face(D,C,G,H,side,.87)
 }
 return {P,box,quad:face}
}
// Match the ends of OSM building_passage ways 1096836623-24 and
// 1096836627-32. Two approach segments end short in the scenery data.
export function shopLeads(P,rail){
 for(const [x,z,X,Z] of [
  [-67.06,-106.3,-67.39,-91.31],[-40.02,109.8,-40.84,94.69]
 ]){
  const a=P([x,z<0?-.19:0,z]),b=P([X,0,Z])
  rail(a,b)
 }
}
// Bring the outer retaining wall around the surveyed carhouse footprint.
// The far wing is shorter. Leave the road north of it at street level.
export function shopWidth(ds){
 const ramp=(a,b,t)=>Math.max(0,Math.min(1,(t-a)/(b-a)))
 return Math.max(0,74*Math.min(ramp(-132,-99,ds),ramp(21,-5,ds)),
  48*Math.min(ramp(-117,-98,ds),ramp(117,98,ds)),
  35*Math.min(ramp(-78,-57,ds),ramp(140,118,ds)))
}

// Endpoints in the baked Line 1 coordinate system, in decimetres. Match
// both ends, then follow each road south to north for parked equipment.
const tracks=[
 [96,51520,25865,681,51142,28150,715,44], // OSM 29471712
 [93,51457,26054,686,51068,28334,716,52]  // OSM 29471713
]
export function storageRoad(v,path,home){
 for(const [count,x,y,h,u,w,k,start] of tracks){
  if(v.length!==count)continue
  const at=(i,a,b,c)=>v[i]===a&&v[i+1]===b&&v[i+2]===c
  if(at(0,u,w,k)&&at(count-3,x,y,h))path.reverse()
  else if(!at(0,x,y,h)||!at(count-3,u,w,k))continue
  park(path,start,home,start===44)
  return true
 }
 return false
}

// Distances along the two long mapped storage roads. Keep parking away
// from junctions and the third platform. These are illustrative consists.
export function park(path,start,home,primary){
 const lengths=[0]
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i]
  lengths.push(lengths[i-1]+Math.hypot(b[0]-a[0],b[2]-a[2]))
 }
 const at=t=>{
  let i=1
  while(i<lengths.length-1&&lengths[i]<t)i++
  const a=path[i-1],b=path[i],u=(t-lengths[i-1])/(lengths[i]-lengths[i-1])
  return a.map((v,j)=>v+u*(b[j]-v))
 }
 const pitch=23.19
 if(lengths.at(-1)<start+pitch*6+5)return
 for(let i=0;i<6;i++){
  const t=start+(i+.5)*pitch,centre=at(t)
  const a=at(t-8),b=at(t+8),len=Math.hypot(b[0]-a[0],b[2]-a[2])
  const right={x:(a[2]-b[2])/len,z:(b[0]-a[0])/len}
  const chunk=home(centre[0],centre[2])
  if(chunk)(chunk.parked??=[]).push({centre,right,primary,height:z=>at(t+z)[1]-centre[1],cab:i===0?-1:i===5?1:0})
 }
}
export function drawStorage(c,quad,quality,night,snow){
 for(const {centre,right,height,cab,primary} of c.parked??[]){
  if(!primary&&!quality)continue
  // A whole row of windows, railings or wheels reuses the same
  // longitudinal offsets. Interpolate the grade only once per offset.
  const heights=new Map()
  const mesh=localMesh(centre,right,quad,z=>{
   if(!heights.has(z))heights.set(z,height(z))
   return heights.get(z)
  })
  drawParked(mesh.box,mesh.quad,quality,night,snow,cab)
 }
}

// Static exterior, dimensions and door spacing shared with rocket.js.
// Origin at rail height midway along one 23.19 m pitch. Cab faces sign(cab)*Z.
export function drawParked(box,quad,quality,night,snow,cab=0){
 const dir=cab<0?-1:1, detail=quality>0, high=quality>1
 const steel=0xb9b9b5, trim=0xe3e2da, frame=0x191e23, glass=night?0x18222e:0x354650
 const gear=0x353940, rubber=0x24272c, end=cab?10.45:11.25
 const mid=(end-11.25)/2, length=end+11.25
 const block=(x,y,z,w,h,l,c,s=c)=>box(x,y,z*dir,w,h,l,c,s)

 block(0,2.2,mid,3.08,2.4,length,steel)
 block(0,.83,mid,2.74,.34,length,gear)
 block(0,3.5,mid,2.78,.2,length-.38,snow?0xe0e5e9:0x747a80,0x5b6167)
 for(const sign of cab?[-1]:[-1,1]){
  block(0,2.17,sign*11.4225,2.65,2.34,.345,rubber)
  if(high)for(const side of [-1,1])for(const z of [11.32,11.45,11.57]){
   const x=side*1.34, a=(z-.02)*sign*dir, b=(z+.02)*sign*dir
   quad([x,1,a],[x,3.34,a],[x,3.34,b],[x,1,b],gear)
  }
 }
 for(const bogie of [-8.26,8.26]){
  block(0,.52,bogie,2.23,.34,3,frame)
  for(const s of [-1,1])for(const axle of [-1.04,1.04]){
   const z=bogie+axle, x=.7845*s
   // Octagon with a flat contact patch straddling the centre of each rail.
   const ring=[[-.14,0],[.14,0],[.36,.22],[.36,.5],[.14,.72],[-.14,.72],[-.36,.5],[-.36,.22]]
   const p=(i,h)=>[x+h*s,ring[i%8][1],(z+ring[i%8][0])*dir]
   for(const h of high?[.08,-.08]:[.08])
    for(let i=1;i<=3;i++)quad(p(9-i,h),p(i,h),p(i+1,h),p(8-i,h),gear)
   for(let i=0;i<8;i++){
    if(i!==0&&!high&&!(detail&&(i===1||i===7)))continue
    quad(p(i,-.08),p(i+1,-.08),p(i+1,.08),p(i,.08),0x55585b)
   }
  }
 }
 if(high){
  for(const z of [-4.4,-1,3.4])block(0,.51,z,2.14,.32,2.55,0x42484c)
  for(const z of [-6,6])block(0,3.55,z,2.3,.12,2.84,snow?0xe9eef1:0x858889,gear)
 }

 for(const s of [-1,1]){
  const panel=(x,z,w,y,h,color)=>{
   const a=(z-w/2)*dir,b=(z+w/2)*dir,t=x*s
   quad([t,y,a],[t,y+h,a],[t,y+h,b],[t,y,b],color)
  }
  panel(1.546,mid,length,3.22,.1,trim)
  panel(1.546,mid,length,1,.09,0x80848a)
  const doors=[-7.92,-2.64,2.64,7.92]
  for(let i=0;i<=4;i++){
   const a=i?doors[i-1]+.75:-11.25,b=i===4?end:doors[i]-.75
   const z=(a+b)/2,w=(b-a)*.69
   panel(1.548,z,w,1.91,1.03,frame)
   panel(1.556,z,w-.115,1.97,.9,glass)
   if(detail){
    panel(1.563,z,w-.13,2.74,.067,night?0x2e3942:0x607584)
    panel(1.548,z,b-a-.05,1.64,.035,0x858a8c)
   }
  }
  for(const z of doors){
   panel(1.548,z,1.5,1.09,2.05,gear)
   panel(1.553,z,1.42,1.11,1.99,0xa9acac)
   panel(1.56,z,.038,1.11,2,frame)
   for(const d of [-.375,.375]){
    panel(1.561,z+d,.52,1.99,.9,frame)
    if(detail)panel(1.567,z+d,.445,2.04,.8,glass)
   }
   if(detail)panel(1.562,z,1.47,1.11,.042,0xffbc4b)
  }
 }
 if(!cab)return
 // The dark windscreen leans back towards the roof. Wrap the shoulders
 // around to meet the sides, retaining a broad silver skirt below the glass.
 const rows=[[1,1.31,11.33],[1.69,1.48,11.54],[2.95,1.405,11.04],[3.4,1.22,10.68]]
 const point=(j,k)=>[rows[j][1]*k,rows[j][0],dir*rows[j][2]]
 for(let j=0;j<3;j++){
  quad(point(j,-1),point(j,1),point(j+1,1),point(j+1,-1),j===0?steel:frame)
  for(const s of [-1,1]){
   const shoulder=k=>[s*1.54,rows[k][0],dir*end]
   quad(shoulder(j),point(j,s),point(j+1,s),shoulder(j+1),j===1?frame:steel)
  }
 }
 for(const j of [0,3])quad(point(j,-1),point(j,1),[1.54,rows[j][0],dir*end],[-1.54,rows[j][0],dir*end],steel)
 block(0,.82,10.89,2.34,.36,.88,gear)
 for(const s of [-1,1]){
  const pane=(x,y)=>[s*x,y,dir*(11.555-(y-1.69)*.5/1.26)]
  quad(pane(.084,1.77),pane(1.32,1.77),pane(1.26,2.87),pane(.084,2.87),glass)
  if(high){
   const wiper=(x,y)=>[s*x,y,dir*(11.58-(y-1.69)*.5/1.26)]
   quad(wiper(.32,1.81),wiper(.36,1.81),wiper(1.14,2.62),wiper(1.1,2.62),frame)
  }
  const badge=(x,y,z,w,h,color)=>{
   const a=x*s-w/2,b=x*s+w/2
   quad([a,y,z*dir],[b,y,z*dir],[b,y+h,z*dir],[a,y+h,z*dir],color)
  }
  badge(1.03,3,11.023,.19,.125,night?0xff352b:0xd72129)
  badge(1.02,1.24,11.49,.42,.235,frame)
  if(detail)badge(1.02,1.29,11.51,.28,.115,0x878987)
 }
 block(0,1.37,11.48,.58,.145,.065,0xbc2635)
}

// Local metres from Davisville's northbound centre. x is right, z is forward.
// Geometry from OpenStreetMap contributors, building_passage ways
// 1096836623-24 and 1096836627-32. Each pair is [south x, north x].
// The setback follows the rail endpoints. No survey of wall or roof heights.
const blocks = [
  // Place the blind wall just beyond the last rail endpoint (-8.70).
  [-70.65, -44.45, -91.37, -8.30, 7.8, [
    [-67.39, -67.33], [-60.86, -60.81], [-53.23, -53.18], [-47.93, -47.88]
  ]],
  [-44.45, -31.77, -91.41, 94.685, 8.45, [
    [-40.95, -40.84], [-35.51, -35.40]
  ]],
  [-31.77, -20.32, -51.77, 111.71, 7.45, [
    [-28.44, -28.34], [-23.17, -23.08]
  ]]
]

export function drawCarhouse(box, quad, quality, night, snow) {
  const detail = quality >= 1
  const brick = 0x996552, shade = 0x765347, stone = 0xb7ad98
  const roof = snow ? 0xe3e9ea : 0x625f5b
  const lamp = night ? 0xffedb5 : 0xe7e4d3
  const glass = night ? 0xa99363 : 0x506571
  const panel = (l, r, bottom, top, z, color) =>
    quad([l,bottom,z], [l,top,z], [r,top,z], [r,bottom,z], color)

  for (const [l,r,s,n,h,bays] of blocks) {
    const mid = (s+n)/2, x = (l+r)/2
    box(x,h-.22,mid,r-l,.44,n-s,shade)
    box(x,h+.06,mid,r-l+.38,.12,n-s+.38,roof,stone)
    // Two side walls, with a little space between adjoining wings.
    for (const edge of [l+.14,r-.14])
      box(edge,(h-.79)/2,mid,.26,h-.09,n-s-.64,shade,brick)

    for (const end of [0,1]) {
      const sign = end ? 1 : -1, z = end ? n : s
      const face = z-sign*.16
      // Four short shop tracks terminate inside. No north exits mapped.
      if (end && bays.length === 4) {
        box(x,(h-.79)/2,face,r-l,h-.09,.32,brick)
        for (const [_,cx] of bays) panel(cx-2,cx+2,3.3,5.9,z+.035,glass)
        continue
      }
      box(x,(h+4.36)/2,face,r-l,h-5.24,.32,brick)
      box(x,4.93,z,r-l,.26,.54,stone)
      let last = l
      for (const bay of bays) {
        const cx = bay[end], a = cx-2.05, b = cx+2.05
        box((last+a)/2,2.225,face,a-last,5.15,.32,brick,shade)
        last = b
        // Recessed roll-up doors and deep reveals. Keep the rail tops clear.
        const door = z-sign*1.65
        quad([a,-.04,z],[b,-.04,z],[b,-.04,door],[a,-.04,door],0x514e49)
        for (const edge of [a,b])
          quad([edge,-.35,z],[edge,4.8,z],[edge,4.8,door],[edge,-.35,door],0x473e36)
        quad([a,4.8,z],[b,4.8,z],[b,4.8,door],[a,4.8,door],0x302d2a)
        panel(a,b,.045,4.8,door,0x434a4d)
        panel(a+.06,b-.06,.12,3.84,door+sign*.03,0x747b79)
        panel(a+.19,b-.19,2.28,2.99,door+sign*.06,night ? 0xc5ad78 : 0x303e46)
        panel(a+.09,b-.09,5.45,h-.8,z+sign*.035,glass)
        box(cx,5.16,z+sign*.36,1.28,.13,.32,lamp,0x817b6b)
        if (detail) {
          for (const dx of [-.94,0,.94]) {
            panel(cx+dx-.045,cx+dx+.045,2.26,3,door+sign*.09,0x525553)
            panel(cx+dx-.045,cx+dx+.045,5.4,h-.77,z+sign*.07,stone)
          }
          for (const y of [.69,1.42,2.18,3.11,3.81])
            panel(a+.06,b-.06,y,y+.044,door+sign*.08,0x525553)
        }
      }
      box((last+r)/2,2.225,face,r-last,5.15,.32,brick,shade)
    }
  }

  // Track-facing ribbon windows and downlights. Two shorter end sections
  // remain exposed where the adjoining blocks step back.
  for (const [edge,start,stop,h] of [
    [-20.32,-51.77,111.71,7.45], [-31.77,-91.41,-51.77,8.45],
    [-44.45,-8.30,94.685,8.45]
  ]) {
    const count = Math.floor((stop-start)/6.4), step = (stop-start)/count
    const strip = (a,b,lo,hi,offset,color) => {
      const x = edge+offset
      quad([x,lo,a],[x,hi,a],[x,hi,b],[x,lo,b],color)
    }
    strip(start,stop,-.34,.65,.04,0x817e73)
    for (let i=0; i<count; i++) {
      const z = start+(i+.5)*step, a = z-step*.43, b = z+step*.43
      strip(a,b,h-3,h-.95,.04,night && i%4===1 ? 0x3f4a4c : glass)
      if (detail) {
        strip(a,b,h-2.34,h-2.26,.08,stone)
        for (const d of [-1.32,0,1.32]) strip(z+d-.045,z+d+.045,h-3,h-.95,.09,stone)
      }
      if (i%3===1) box(edge+.19,h-3.3,z,.39,.15,1.65,0x62635f,lamp)
    }
  }
}

// West platform, Dillan Payne photograph of 22 May 2026. Lengths and
// panel sizes are estimates. Leave the turnout south of the screen open.
export function stationFences(box,quad,quality){
 const gold=0xdfaf36,dark=0x655b48
 // The 4.2 m gap between mains cannot fit two 2.2 m clearance envelopes.
 for(let z=-39;z<75;z+=3){
  box(-15.10,.51,z+1.5,.16,1.78,3,0x885f50,0x6f4841)
  box(-15.10,2.46,z+1.5,.086,2.14,3,0xc4bdaa,0xaaa794)
  box(-15.10,2.37,z,.133,2.48,.095,0x625d54)
  for(const h of quality?[1.39,1.94,2.49,3.04,3.56]:[1.39,3.56])
   box(-15.10,h,z+1.5,.13,.058,3,0x605d53)
 }
 // East roof maintenance rail. The roof itself belongs to stationKit.
 for(let z=-72;z<72;z+=4){
  box(2.23,4.86,z,.048,1.08,.048,gold)
  for(const h of [4.86,5.38])box(2.23,h,z+2,.047,.047,4,gold)
 }
}

// Davisville, beside the east platform. City of Toronto 3D massing,
// out_bld1.pkl 17528 and 26865. Window pattern and colours estimated
// from Davisville_TTC_Station_Platform,_May_22_2026.jpg.
export function drawOffice(box,quad,quality,night,snow){
 const west=5.2,east=33.3,south=-17,north=33,base=4.55,roof=43.55
 const stone=0xd6c9b3,pale=0xe3dac8,shadow=0x998c7b,trim=0xaaa398
 const pane=night?0x222e3d:0x445969,sky=night?0x303c48:0x53697c
 // Recess the support behind the existing platform wall and leave the
 // station canopy (top 4.32 m) continuous under the projecting office.
 box(20.55,2.05,8,25.5,5,50,shadow,0x9d866a)
 box((east+west)/2,(base+roof)/2,8,east-west,roof-base,50,0x686768,stone)
 box((east+west)/2,roof+.07,8,east-west+.24,.14,50.24,snow?0xe3e5e4:0x848580,pale)
 // A cap over the central service core.
 box(25.05,roof+.5,8,11.7,1,21.3,shadow,trim)
 box(24.3,roof+3.4,8,4.4,6.8,9.4,snow?pale:trim,shadow)
 // Read the track-facing elevation from south to north, then turn
 // around either corner. Each pane is one quad per group of windows.
 for(const face of [0,-1,1]){
  const wall=(a,b,lo,hi,color,offset=.045)=>{
   const p=(u,y)=>face?[u,y,face<0?south-offset:north+offset]:[west-offset,y,u]
   if(face===-1)quad(p(a,hi),p(a,lo),p(b,lo),p(b,hi),color)
   else quad(p(a,hi),p(b,hi),p(b,lo),p(a,lo),color)
  }
  const a=face?west:south,b=face?east:north,count=face?5:9,step=(b-a-1.6)/count
  wall(a,b,base+.02,6.67,0xc9aa7e)
  wall(a,b,6.67,6.94,shadow,.14)
  wall(a,b,10.45,10.7,pale,.13)
  wall(a,b,roof-.42,roof,pale,.13)
  for(let row=0;row<10;row++){
   const y=7.22+row*3.55,h=row?2.14:2.87
   for(let i=0;i<count;i++){
    const start=a+.8+i*step,l=start+.47,r=start+step-.47
    const lit=night&&(i*7+row*3+face*2+5)%13===3
    const glass=lit?0xc6a87a:(i+row)%4?pane:sky
    if(quality&&row===0)wall(l-.095,r+.095,y-.08,y+h+.08,0x554e46,.025)
    wall(l,r,y,y+h,glass)
    if(!row||quality>0&&!face){
     const k=row?1:3
     for(let j=1;j<=k;j++){
      const u=l+(r-l)*j/(k+1)
      wall(u-.047,u+.047,y,y+h,row?pale:0x363c40,.079)
     }
     if(!row)wall(l,r,y+.73,y+.8,trim,.093)
    }
   }
   if(quality>1)wall(a,b,y-.14,y-.035,shadow,.086)
  }
 }
}

// Estimated pole positions in the open spaces between the mapped roads.
// One head faces each way. Use the same static mesh as the trackwork.
// Ground levels below the twin lamp heads approximate the yard grade.
const poles=[[-70,-240,-1.7],[-71,-205,-1.35],[-57,-160,-.7],[-57,-125,-.4],[-31,121,-.1]]
export function yardPools(route){
 const st=route.stops.find(t=>t.name==='Davisville')
 if(!st)return []
 const {P}=localMesh(route.pos(0,0,st.s),route.axis(st.s)[1])
 const frame=wilsonFrame(route)
 return poles.flatMap(([x,z,y])=>[-1,1].map(d=>({
  c:P([x+d*3,y,z]),r:8,head:P([x+d*1.23,8.44,z]),tilt:[0,0]
 }))).concat(mastPools(localMesh(frame.origin,frame.right).P))
}
export function yardLights(box,quad,quality,night){
 const lamp=night?0xffefcb:0xdfded1
 for(const [x,z] of poles){
  box(x,2.6,z,.17,11.6,.17,0x666969,0x464948)
  box(x,8.42,z,2.95,.12,.12,0x63676a)
  for(const d of [-1,1]){
   const c=x+d*1.23
   box(c,8.55,z,.6,.19,.45,0x626769)
   quad([c-.28,8.44,z-.21],[c+.28,8.44,z-.21],[c+.28,8.44,z+.21],[c-.28,8.44,z+.21],lamp,night?3:1)
  }
 }
}

// City of Toronto, Yonge-Davisville yard constraints report, p.16.
// The mapped southern bridge crosses the service tracks at z=-38.6.
// Enclose the landings above the stairs and connect them to the deck.
// Roof heights, glazing and the turn towards the east hall are estimates.
export function crossing(box,quad,quality,night,snow){
 const glass=night?0x897859:0x526164,stone=0xc4bba8,trim=0xe0dbcb,roof=snow?0xf2f1ee:0x676a66
 for(const [x,w] of [[-8.95,2.7],[5.97,3.1]]){
  box(x,5.12,-31.1,w,1.74,18.2,stone,0xa69883)
  box(x,7.22,-31.1,w,2.56,18.2,stone)
  box(x,8.63,-31.1,w+.26,.29,18.54,roof,trim)
  for(const d of [-1,1]){
   const u=x+d*(w/2+.012)
   for(let j=0;j<8;j++){
    const a=-36.67+j*1.78
    quad([u,6.67,a],[u,8.1,a],[u,8.1,a+1.58],[u,6.67,a+1.58],glass)
    if(quality)box(u,7.32,a+.79,.046,.055,1.59,trim)
   }
  }
 }
 // Span sits on the existing deck and parapets, no second floor.
 for(const d of [-1,1]){
  const z=-38.6+d*1.46
  box(-1.61,7.79,z,12.1,1.32,.12,glass)
  if(quality)for(let j=0;j<9;j++)box(-7.59+j*1.49,7.78,z,.092,1.5,.19,trim)
  box(-1.61,7.19,z,12.1,.12,.24,trim)
 }
 box(-1.61,8.58,-38.6,12.1,.32,3.39,roof,trim)
}
