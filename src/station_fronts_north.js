// Entrances, canopies and roofs in front of the station buildings of the Stouffville line, and of Malton and Port Credit, on top of the plain house station_house.js draws.
// After photos on Wikimedia Commons (by Secondarywaltz, Terrysnyder, Dillan Payne and others, CC BY-SA); heights and colours are estimates.
export function northWestFront(B,h,ox,oz,Frame){
 const anchors={Unionville:[5379.73,23018.51,85],Centennial:[7452.83,25458.91,21],Malton:[-20745,6740.25,181],'Port Credit':[-16602.73,-9832.19,52]}
 const loc=anchors[h.stop]
 if(!loc||h.part)return
 const [x,n,degrees]=loc,a=degrees*Math.PI/180,Y=h.y
 const F=new Frame(Math.cos(a),-Math.sin(a),x-ox,-n-oz)
 const box=(u,v,y,w,d,t,c,M=B.m)=>F.box(M,u,v,Y+y,w,t,d,c)
 const pane=(p,c)=>B.m.quad(...p.map(([u,v,y])=>F.P(u,v,Y+y)),c)
 const red=[.41,.135,.084],green=[.14,.33,.26],dark=[.036,.046,.05],metal=[.49,.53,.56],cream=[.74,.685,.55],blue=[.085,.18,.23]
 if(h.stop==='Centennial'){
   // Follow every jog of the actual perimeter. Garage decks wrap the glazed cores.
   const p=h.p
   const area=p.reduce((sum,[x,y],i)=>sum+x*p[(i+1)%p.length][1]-y*p[(i+1)%p.length][0],0)
   for(let i=0;i<p.length;i++){
     const [x,y]=p[i],[u,v]=p[(i+1)%p.length],L=Math.hypot(u-x,v-y)
     const H=new Frame(u-x,y-v,x-ox,-y-oz),sign=Math.sign(area)
     const bay=(along,out,height,width,depth,t,c,M=B.m)=>H.box(M,along,sign*out,Y+height,width,t,depth,c)
     const core=L>11&&L<16
     if(core){
       bay(L/2,.15,6.6,L+.05,.22,12.8,blue)
       for(let j=0;j<=6;j++)bay(L*j/6,.3,6.6,.075,.11,12.8,metal,B.d)
       for(let y=1.55;y<13;y+=1.6)bay(L/2,.3,y,L,.1,.07,metal,B.d)
       bay(L/2,.17,13.16,L,.24,.86,red)
     }else{
       for(let j=0;j<3;j++){
         const y=4+j*3.2
         bay(L/2,.12,y+1.06,L+.04,.15,2.2,dark)
         bay(L/2,.2,y+2.69,L+.1,.3,1.02,red)
         bay(L/2,.37,y+2.21,L+.1,.08,.085,metal,B.d)
       }
       const count=Math.ceil(L/4.5)
       for(let j=0;j<=count;j++)bay(L*j/count,.26,8.24,.115,.1,8.55,metal,B.d)
       if(L>80){
         bay(L/2,.19,2.05,L,.25,3.2,blue)
         for(let j=0;j<=count*2;j++)bay(L*j/(count*2),.36,2,.085,.09,3.18,metal,B.d)
       }
     }
   }
   // Platform is north of the garage. Leave the rails clear.
   box(-2,-19.94,3.89,74,4.6,.18,metal)
   box(-2,-22.25,3.9,74,.15,.34,cream)
   for(let u=-38;u<=34;u+=4)box(u,-19.96,3.7,.14,4.3,.24,metal,B.d)
 }else if(h.stop==='Unionville'){
   // Two roof levels and a small open metal lantern.
   const hip=(x,y,w,d,base,peak)=>{
     for(const s of [-1,1]){
       pane([[x-s*w,y+s*d,base],[x+s*w,y+s*d,base],[x+s*w*.7,y+s*d*.62,peak],[x-s*w*.7,y+s*d*.62,peak]],green)
       pane([[x+s*w,y+s*d,base],[x+s*w,y-s*d,base],[x+s*w*.7,y-s*d*.62,peak],[x+s*w*.7,y+s*d*.62,peak]],green)
     }
     box(x,y,peak,w*1.42,d*1.25,.11,green)
   }
   hip(0,-3,13.65,9.08,3.32,4.66)
   box(0,-3,4.99,19.25,11.6,.81,dark)
   hip(0,-3,9.84,6.01,5.36,6.68)
   box(0,-3,6.98,2.35,2.35,.56,green)
   for(const u of [-1,1])for(const v of [-1,1])box(u,v-3,8.04,.095,.095,1.78,green)
   box(0,-3,8.95,2.25,2.25,.1,green)
   for(const u of [-6.8,-2.5,2.5,6.8])box(u,5.7,1.65,.29,.29,3.3,red)
 }else if(h.stop==='Malton'){
   // Silver roof and a smaller gable above the north entrance.
   for(const s of [-1,1]){
     const p=[[0,6.65,5.66],[s*2.5,6.65,3.13],[s*2.5,1.75,3.13],[0,1.75,5.66]]
     pane(s===1?p:p.reverse(),metal)
   }
   pane([[-2.5,6.62,3.1],[2.5,6.62,3.1],[.02,6.62,5.57],[-.02,6.62,5.57]],cream)
   box(0,6.67,3.6,2.25,.14,.4,dark)
 }else if(h.stop==='Port Credit'){
   box(-3.3,7.9,1.37,11.6,.18,2.67,blue)
   box(-3.3,8.68,3.08,12.5,2.42,.22,dark)
   for(let u=-9;u<3;u+=1.45)box(u,8.02,1.37,.075,.1,2.7,metal,B.d)
   box(-3.3,8.04,.34,11.75,.25,.67,cream)
   box(-3,7.94,4.42,18.65,.24,1.09,dark)
 }
}
// Markham, Mount Joy, Stouffville, Old Elm: +u is along the roof, +v faces the railway
export function elmFront(B,h,ox,oz,Frame){
 const pos=({Markham:[9557.8,26462.7,-107.55],'Mount Joy':[9505.45,28444.2,84.63],Stouffville:[10561.1,36267.6,-92.18],'Old Elm':[11594.1,38410.5,-112.44]})[h.stop]
 if(!pos)return
 const [x,n,a]=pos,r=a*Math.PI/180,F=new Frame(Math.cos(r),-Math.sin(r),x-ox,-n-oz)
 const box=(u,v,y,w,d,t,c,M=B.m)=>F.box(M,u,v,h.y+y,w,t,d,c)
 const put=(p,c,axis,side)=>{
  const q=p.map(([u,v,y])=>F.P(u,v,h.y+y))
  const o=q[0],A=q[1].map((x,i)=>x-o[i]),D=q[2].map((x,i)=>x-o[i])
  const N=[A[1]*D[2]-A[2]*D[1],A[2]*D[0]-A[0]*D[2],A[0]*D[1]-A[1]*D[0]]
  const normal=axis===0?[F.ax,0,F.az]:axis===1?[-F.az,0,F.ax]:[0,1,0]
  if(N.reduce((s,x,i)=>s+x*normal[i],0)*side<0)q.reverse()
  B.m.quad(...q,c)
 }
 const ink=[.036,.045,.061],trim=[.65,.65,.60],wine=[.225,.054,.042],ivory=[.78,.695,.445],green=[.056,.148,.108],slate=[.08,.09,.105],glass=[.056,.105,.122]
 if(h.stop==='Markham'){
  // Cream siding, green skirt, dark red sash frames, brick flue and a through ridge.
  for(const s of [-1,1]){
   box(0,5.075*s,1.92,28.55,.13,3.78,ivory)
   box(0,5.14*s,.49,28.6,.06,.98,green)
   for(const u of [-12,-9,-6,-3,0,3,6,9,12]){
    const door=Math.abs(u)===6
    box(u,5.165*s,door?1.34:1.92,door?1.72:1.27,.105,door?2.68:2.14,wine)
    box(u,5.228*s,door?1.85:1.92,door?1.38:1.02,.04,door?1.28:1.88,glass)
    box(u,5.26*s,1.91,.055,.04,door?1.3:1.9,wine,B.d)
    box(u,5.26*s,1.91,door?1.4:1.04,.04,.065,wine,B.d)
   }
   box(0,s*5.84,3.87,30.15,.13,.18,wine)
   box(s*14.32,0,1.93,.16,10.19,3.85,ivory)
   box(s*14.41,0,.48,.08,10.26,.96,green)
   box(s*14.47,0,1.32,.1,1.55,2.65,wine)
   box(s*14.54,0,2.13,.05,1.23,.7,glass)
   put([[-15.09,0,6.43],[15.09,0,6.43],[15.09,s*5.9,3.97],[-15.09,s*5.9,3.97]],slate,2,1)
   put([[s*14.36,-5.12,3.82],[s*14.36,5.12,3.82],[s*14.36,.01,6.4],[s*14.36,-.01,6.4]],ivory,0,s)
   // Narrow hand-painted lettering on each end gable, seen from the cab.
   const glyphs={M:'0006 0623 2346 4640',A:'0026 2640 1333',R:'0006 0636 3645 4544 4433 3303 2340',K:'0006 0346 0340',H:'0006 4046 0343'}
   ;[...'MARKHAM'].forEach((ch,i)=>{
    for(const line of glyphs[ch].split(' ')){
     const [x1,y1,x2,y2]=[...line].map(Number),dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)
     const point=(x,y,j)=>[s*14.39,-s*((i-3)*.49+(x-2)*.08+j*dy/len*.026),4.17+y*.09-j*dx/len*.026]
     put([point(x1,y1,1),point(x2,y2,1),point(x2,y2,-1),point(x1,y1,-1)],ink,0,s)
    }
   })
   for(const j of [-1,1])put([[s*15.09,0,6.43],[s*15.09,j*5.9,3.97],[s*15.09,j*5.9,3.8],[s*15.09,0,6.26]],wine,0,s)
  }
  box(-4,.4,5.59,.68,.73,3.08,wine)
  box(-4,.4,7.16,.81,.86,.2,wine)
 }else if(h.stop==='Mount Joy'){
  for(const s of [-1,1])for(const j of [-1,1]){
   const u=s*13.68,v=j*4.53
   box(u,v,.68,.6,.6,1.36,trim)
   box(u,v,2.45,.28,.28,2.22,wine)
   box(u,v,1.37,.68,.68,.11,trim)
   box(u,v,3.39,1.12,.36,.24,wine)
  }
  for(const j of [-1,1])box(j*9,5.58,3.51,12,.19,.26,trim)
  for(const j of [-1,1])box(j*9,5.58,3.24,12,.15,.18,wine)
  for(const u of [-9,-6,6,9])box(u,5.22,1.67,.14,.16,3.34,wine)
  for(const s of [-1,1])for(const j of [-1,1])box(j*7.05,5.02*s,.55,8.3,.09,1.1,trim)
 }else if(h.stop==='Stouffville'){
  for(const s of [-1,1]){
   for(const j of [-1,1])box(j*7.35,3.76*s,.48,8.90,.09,.98,[.305,.154,.095])
   for(let i=-11;i<=11;i++)if(Math.abs(i)>2.7)box(i,3.78*s,2.95,.94,.07,.38,[.56,.52,.43],B.d)
  }
  box(0,4.54,3.13,24.8,1.76,.18,trim)
  box(0,5.36,3.19,24.8,.16,.35,trim)
  for(const u of [-11.4,-7.6,-3.8,3.8,7.6,11.4]){
   box(u,5.12,1.53,.17,.17,3.07,trim)
   box(u,5.12,.43,.36,.36,.86,trim)
   box(u,5.12,2.94,.41,.41,.23,trim)
  }
  for(const u of [-8,8])box(u,5.46,3.16,2.8,.06,.28,[.1,.32,.21])
 }else{
  // A service block with an open-sided, lit ticket canopy toward the bus loop.
  for(const s of [-1,1]){
   box(s*5.15,0,2.49,.16,7.47,5.02,ink)
   box(0,s*3.7,2.49,10.46,.16,5.02,ink)
   for(let u=-4;u<=4;u++)box(u,s*3.793,2.56,.026,.034,4.81,slate,B.d)
  }
  box(10.9,0,4.06,11.6,7.64,.32,ink)
  box(10.9,0,3.87,11.46,7.48,.09,trim)
  for(const u of [10.4,16.15])for(const v of [-3.21,3.21])box(u,v,1.91,.21,.21,3.82,trim)
  for(const u of [7,11,15])box(u,0,3.8,.11,5.8,.05,[1,.88,.65],B.lamps)
  for(const v of [-1.45,0,1.45]){
   box(5.51,v,1.11,.62,1.06,2.22,slate)
   box(5.84,v,1.45,.06,.74,.54,[.11,.42,.29])
   box(5.84,v,.84,.05,.58,.12,ink)
  }
  box(13.2,0,.5,4.65,1.08,.16,slate)
  box(13.2,0,.84,4.65,.13,.69,trim)
  for(const u of [11.4,15])box(u,0,.22,.18,.85,.44,ink)
 }
}
