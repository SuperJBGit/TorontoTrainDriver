// At the start of house(): if (rhFront(B,h,ox,oz,Frame)) return
// Only Bloomington replaces the entire house. The other five decorate it.
export function rhFront(B,h,ox,oz,Frame){
 const rec={
 'Oriole':[1266.6,13583.4,28.39,17.4,8.6],
 'Old Cummer':[773.5,16574.6,-75.69,14.7,11.7],
 'Langstaff':[-3397.6,21558.3,-65.69,24.1,14.5],
 'Richmond Hill':[-3646,25531.7,-167.28,14.2,12.8],
 'Gormley':[-1422.9,32977.5,-73.07,47.6,10.9],
 'Bloomington':[-1255.8,36784.9,-93.94,128.8,96.6]}[h.stop]
 if(!rec||h.part)return false
 const [x,n,deg,L,W]=rec,a=deg*Math.PI/180
 const F=new Frame(Math.cos(a),-Math.sin(a),x-ox,-n-oz)
 // The garage deck is above the slope at the centre of its mapped footprint.
 const floorY=h.buswayY??h.y
 const box=(u,v,z,w,d,t,c,M=B.m)=>{
  // The garage straddles a rising busway. Extend the feet down to meet its lower approach.
  const foot=h.stop==='Bloomington'&&z-t/2<.1?8:0
  F.box(M,u,v,floorY+z-foot/2,w,t+foot,d,c)
 }
 const point=(u,v,z)=>F.P(u,v,floorY+z)
 const ink=[.026,.032,.035],steel=[.31,.36,.39],glass=[.056,.104,.137],white=[.77,.78,.76],brick=[.37,.109,.054],cream=[.62,.55,.42],concrete=[.42,.416,.39],slate=[.058,.056,.061],soffit=[.41,.171,.075]
 const panel=(p,c)=>{
  const q=p.map(t=>point(...t)),[A,D,E]=q
  const up=(D[2]-A[2])*(E[0]-A[0])-(D[0]-A[0])*(E[2]-A[2])
  B.m.quad(...(up>0?q:q.reverse()),c)
 }
 if(h.stop==='Bloomington'){
  // Through busway near v=+41.5. Two car lanes run past the opposite edge.
  // Raise the first deck, and keep supports away from both road centrelines.
  for(const u of [-58,-44,-30,-16,-2,12,26,38,50,59]){
   for(const v of [-29,-15,-1,13,27])
    box(u,v,2.36,.87,.84,5.67,concrete)
   if(u>=-55&&u<=50)
    for(const v of [35.4,47.63])box(u,v,2.36,.74,.75,5.67,concrete)
  }
  for(const z of [5.55,8.82,12.09,15.36]){
   box(0,-7.2,z,127.9,75.2,.66,concrete)
   box(-2.51,39.2,z,106.9,17.63,.66,concrete)
   if(z>15)break
   for(const t of [-1,1]){
    box(t*63.36,-7.14,z+1.66,.48,74.96,2.68,ink)
    box(t>0?-2.56:0,t>0?47.46:-44.34,z+1.66,t>0?106.2:127.35,.56,2.68,ink)
    for(let j=0;j<4;j++){
     box(t*63.98,-7.14,z+.48+.34*j,.18,75,.144,steel,B.d)
     box(t>0?-2.56:0,t>0?48.09:-44.91,z+.48+.34*j,t>0?106:127.28,.17,.14,steel,B.d)
    }
   }
   for(const u of [-55.81,50.84])box(u,39.22,z+1.64,.44,17.34,2.86,ink)
  }
  for(let u=-59;u<=59;u+=11.8){
   box(u,-44.98,10.46,.35,.38,10.36,white)
   if(u>-56&&u<50)box(u,48.05,10.46,.35,.38,10.36,white)
  }
  for(const t of [-1,1])for(let v=-43.77;v<=30;v+=10.32)box(t*64,v,10.46,.33,.36,10.36,white)
  for(let u=-51;u<51;u+=11)box(u,41.58,5.13,1.58,.51,.08,white,B.d)
  // Glass spine over the atrium and solar arrays, estimated layout.
  box(-16,-6.86,16.46,15.32,74.68,1.75,glass)
  for(const t of [-1,1]){
   panel([[-16,-44,18.74],[-16,30.31,18.74],[-16+t*7.69,30.31,17.3],[-16+t*7.69,-44,17.3]],glass)
   box(-16+t*7.67,-6.85,17.35,.15,74.47,.28,white)
   for(let v=-43.6;v<31;v+=3.2){
    panel([[-16,v,18.79],[-16,v+.16,18.79],[-16+t*7.69,v+.16,17.38],[-16+t*7.69,v,17.38]],white)
   }
  }
  for(const u of [-52,-35,3,20,37,54]){
   for(let v=-40;v<=24;v+=6.5){
    const pv=[.038,.071,.118]
    panel([[u-7.45,v,16.26],[u+7.45,v,16.26],[u+7.45,v+5.15,15.88],[u-7.45,v+5.15,15.88]],pv)
    box(u,v,15.94,14.91,.08,.66,steel,B.d)
    for(let a=-6;a<=6;a+=3)panel([[u+a,v,16.28],[u+a+.07,v,16.28],[u+a+.07,v+5.15,15.9],[u+a,v+5.15,15.9]],steel)
   }
  }
  // Glazed atrium. Its suspended facade leaves traffic at ground level.
  box(-16,-45.9,11.84,31.6,5.12,12.49,glass)
  box(-16,-46,18.25,33.69,6.77,.48,steel)
  box(-16,-46,5.67,32.24,6,.42,soffit)
  for(let j=-6;j<=6;j++)box(-16+2.54*j,-48.54,11.89,.13,.26,12.53,white)
  for(let i=0;i<4;i++)box(-16,-48.59,6.18+i*3.78,31.62,.21,.14,white)
  for(const u of [-30,-2])box(u,-44.92,2.52,.63,.72,6.12,concrete)
  box(-16,-45.9,2.56,15.45,4.97,5.96,glass)
  for(let u=-22;u<-8;u+=2)box(u,-48.46,2.67,.12,.18,5.53,steel)
  return true
 }
 if(h.look==='brick'){
  const w=L+1.42,d=W+1.23
  box(0,0,h.h+.04,w,d,.47,ink)
  box(0,0,h.h+.31,w+.12,d+.13,.11,slate)
  box(0,0,h.h+.4,w-.62,d-.62,.095,steel)
  for(const t of [-1,1]){
   box(0,t*d/2,h.h-.19,w,.15,.35,ink)
   box(t*w/2,0,h.h-.19,.16,d,.35,ink)
   if(h.stop==='Old Cummer'){
    for(let j=-7;j<=7;j++)box(j,t*(d/2+.09),h.h-.016,.047,.055,.58,concrete,B.d)
    box(0,t*d/2,h.h+.27,w,.28,.11,white)
    box(0,t*d/2,h.h-.34,w,.26,.08,white)
   }
   if(h.stop==='Oriole')for(const v of [-3.72,3.72])box(t*8.78,v,1.76,.32,.29,3.58,brick)
  }
  return false
 }
 const long=h.stop==='Gormley'
 const v=long?0:-1.03,z=h.h+.19,top=z+(long?1.58:2.15),half=long?6.15:5.93
 const end=L/2+.69,u=long?-4:1.17,r=long?3.7:3.16,peak=z+(long?3.12:3.48)
 for(const t of [-1,1]){
  const b=v+t*half
  panel([[-end,v,top],[end,v,top],[end,b,z],[-end,b,z]],slate)
  box(0,b,z-.11,2*end,.17,.28,long?ink:steel)
  const g=[[t*(end-.67),v-half,z-.18],[t*(end-.67),v+half,z-.18],[t*(end-.67),v+.01,top],[t*(end-.67),v-.01,top]]
  B.m.quad(...(t<0?g:g.reverse()).map(p=>point(...p)),cream)
  const front=t*(long?6.14:7.54)
  for(const j of [-1,1]){
   panel([[u,v,peak],[u+j*r,v,z],[u+j*r,front+j*.001,z],[u,front,peak]],ink)
  }
  const glassY=long?3.75:3.84
  box(u,front,glassY/2+.24,r*1.64,.24,glassY,glass)
  for(const j of [-1,1])box(u+j*r*.85,front,2.02,.29,.33,4.21,cream)
  const arch=[[u-r*.83,front,z-.24],[u+r*.83,front,z-.24],[u+.01,front,peak-.15],[u-.01,front,peak-.15]]
  B.m.quad(...(t>0?arch:arch.reverse()).map(p=>point(...p)),glass)
  for(let j=-2;j<=2;j++){
   const height=peak-.34-Math.abs(j)*.84
   box(u+j*r*.29,front+t*.16,height/2,.084,.12,height,ink)
  }
  for(const y of [1.11,2.97,4.24])box(u,front+t*.19,y,r*1.65,.11,.12,ink)
  if(!long){
   for(const dx of [-8,-5,6,9]){
    box(dx,v+t*5.31,1.91,1.27,1,1.94,glass)
    box(dx,v+t*5.76,.89,1.56,.23,.18,cream)
   }
  }
  if(long)for(const dx of [-18,-13,-9,3,8,13,18]){
   box(dx,t*5.15,1.67,1.37,.88,1.89,glass)
   box(dx,t*5.56,.7,1.63,.29,.12,cream)
  }
 }
 return false
}
