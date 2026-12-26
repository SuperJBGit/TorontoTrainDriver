import{Frame}from'./station_kit.js'

// The Bay Street crossing at West Harbour. Frame runs out toward Niagara.
// Offsets are relative to the mean of the mapped polygon (OSM 838334179).
const east=-39280.7,north=-41932,rail=2.46
const wings=[[-2.5,-7.5,16.55,4.05],[5.46,9.73,18.9,4.10]]
const frame=(ox,oz)=>new Frame(.956,.293,east-ox,-north-oz)
export function bayClaim(pf){
 if(!pf?.claim)return
 const F=frame(pf.ox,pf.oz),{ax,az}=pf.F
 // Both James Street access towers on the north platform. Their positions
 // follow hamiltonStation, including the transverse orientation of the hall.
 const J=new Frame(-.3041,.95264,-39132.534-pf.ox,41992.502-pf.oz)
 for(const [u,v,w,d]of[[-22.81,1,3.58,6],[-22.85,-4.66,3.34,5.46]]){
  const [x,z]=J.W(u,v)
  pf.claim(x*ax+z*az,-x*az+z*ax,d/2+.55,w/2+.55)
 }
 for(const [a,b,w,d]of wings){
  const[x,z]=F.W(a,-b)
  pf.claim(x*ax+z*az,-x*az+z*ax,w/2+.42,d/2+.42)
 }
}
export function bayAccess(B,ox,oz){
 const F=frame(ox,oz)
 const box=(a,b,y,w,d,h,c,m=B.m)=>F.box(m,a,-b,rail+y,w,h,d,c)
 const charcoal=[.045,.055,.058],steel=[.19,.21,.22],sill=[.47,.48,.46],glass=[.055,.112,.129],light=[.83,.84,.77]
 // The two landings sit behind the platform edges. The floors meet a
 // covered crosswalk 7.6 metres above both main tracks.
 for(const [a,b,w,d]of wings){
  const side=b>0?-1:1
  box(a,b,0,w,d,1.3,sill)
  box(a,b,5.73,w,d,10.2,charcoal)
  box(a,b,11,w+.65,d+.58,.4,steel)
  box(a,b,7.69,w+.15,d+.14,.25,sill)
  const bays=Math.round(w/2.05),step=w/bays
  for(const sign of[-1,1]){
   const v=b+sign*(d/2+.025)
   for(let i=0;i<bays;i++){
    const u=a-w/2+(i+.5)*step
    box(u,v,9.53,step-.13,.064,2.05,glass)
    box(u,v+sign*.036,9.53,.066,.08,2.11,steel,B.d)
    if(i%3!==1)box(u,v,4.32,step-.18,.063,4.27,glass)
   }
  }
  const door=b<0?-4.31:2.2,v=b+side*(d/2+.09)
  // The two graded platforms meet the towers 0.19 to 0.32 m above
  // rail. Extend the doors into both decks, leaving the headers fixed.
  box(door,v,1.64,2.44,.14,3.15,glass)
  box(door,v,1.64,.09,.18,3.15,steel,B.d)
  box(door,v+side*.44,3.36,3.5,1.25,.16,steel)
  box(door,v+side*.41,3.23,2.58,.14,.08,light,B.lamps)
 }
 const a=-2.47,b=1.04
 box(a,b,7.91,3.37,13.45,.62,sill)
 box(a,b,10.88,3.75,13.7,.34,charcoal)
 for(const sign of[-1,1]){
  box(a+sign*1.57,b,9.43,.11,13.34,2.48,glass)
  for(let i=-4;i<=4;i++)box(a+sign*1.65,b+i*1.58,9.43,.1,.11,2.48,steel)
  for(const y of [8.38,9.5,10.55])box(a+sign*1.65,b,y,.1,13.43,.085,steel,B.d)
 }
}
