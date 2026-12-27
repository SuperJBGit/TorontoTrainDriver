// Place details in station-local metres. Rail-facing side is +v.
export function milFront(B,h,ox,oz,Frame){
 const ref={
 'Dixie-brick':[-15866.4,-4053.2,42.13],
 'Cooksville-sheet':[-19628.5,-6949.4,-130.46],
 'Cooksville-pavilion':[-19562.7,-6863.2,139.13],
 'Erindale-glazed':[-23215.6,-8579.7,74.34],
 'Erindale-sheet':[-23064.4,-8563.8,-15.62],
 'Erindale-modern':[-23119.7,-8589.5,-16],
 'Streetsville-glazed':[-26441.5,-7656.8,147.17],
 'Meadowvale-brick':[-30112.7,-5214.6,71],
 'Lisgar-hipped':[-32870,-5972,52.19],
 'Milton-brick':[-39209.8,-13431,-61.23]}[h.stop+'-'+h.look]
 if(!ref||h.part)return
 const [x,n,angle]=ref,a=angle*Math.PI/180
 const F=new Frame(Math.cos(a),-Math.sin(a),x-ox,-n-oz)
 const pt=(u,v,y)=>F.P(u,v,h.y+y)
 const box=(u,v,z,w,d,t,c,M=B.m)=>F.box(M,u,v,h.y+z,w,t,d,c)
 const ink=[.034,.045,.057],glass=[.062,.129,.166],cream=[.58,.53,.42],silver=[.43,.46,.48],dark=[.084,.089,.1],teal=[.021,.234,.225],green=[.091,.3,.033],red=[.23,.032,.021]
 const panel=(p,c)=>{
  const q=p.map(t=>pt(...t)),[A,D,E]=q
  const up=(D[2]-A[2])*(E[0]-A[0])-(D[0]-A[0])*(E[2]-A[2])
  B.m.quad(...(up>0?q:q.reverse()),c)
 }
 function hip(u,v,w,d,z,rise,c,r=.24){
  const edge=(i,k)=>[u+[1,-1,-1,1][i]*w*k,v+[1,1,-1,-1][i]*d*k,z+(k===1?0:rise)]
  for(let i=0;i<4;i++){const j=(i+1)%4;panel([edge(i,1),edge(j,1),edge(j,r),edge(i,r)],c)}
  box(u,v,z+rise-.04,2*w*r,2*d*r,.085,c)
  for(const s of [-1,1]){
   box(u,v+d*s,z-.09,2*w,.13,.2,c)
   box(u+w*s,v,z-.09,.13,2*d,.2,c)
  }
 }
 const bronze=[.128,.091,.072],slate=[.17,.173,.184],brick=[.31,.118,.073]
 function gable(u,v,w,y,top,depth,roof,wall){
  const s=Math.sign(v),t=v-depth*s
  const p=[pt(u-w,v,y),pt(u+w,v,y),pt(u+.015,v,top),pt(u-.015,v,top)]
  B.m.quad(...(s>0?p:p.reverse()),wall)
  for(const i of [-1,1])panel([[u,v+s*.25,top+.09],[u+i*w,v+s*.25,y],[u+i*w,t,y],[u,t,top+.09]],roof)
 }
 if(h.look==='brick'){
  const [w,d]=h.stop==='Dixie'?[8.69,8.28]:[9.76,8.54]
  const roof=h.stop==='Meadowvale'?ink:bronze
  hip(0,0,w,d,4.23,2.55,roof,.145)
  for(const s of [-1,1]){
   box(0,s*d,3.67,w*2+.12,.21,1.08,roof)
   box(s*w,0,3.67,.21,d*2,1.08,roof)
   for(let i=-8;i<=8;i++){
    const u=i*w/9
    panel([[u-.026,s*d,4.26],[u+.026,s*d,4.26],[u*.145+.026,s*d*.145,6.81],[u*.145-.026,s*d*.145,6.81]],slate)
    const v=i*d/9
    panel([[s*w,v-.026,4.26],[s*w,v+.026,4.26],[s*w*.145,v*.145+.026,6.81],[s*w*.145,v*.145-.026,6.81]],slate)
   }
   for(const i of [-1,1])box(i*(w-1.2),s*(d-1.1),1.59,.54,.52,3.22,brick)
  }
  box(0,0,6.89,2.32,2.28,.39,glass)
  hip(0,0,1.51,1.48,7.08,.33,slate,.095)
 }else if(h.look==='sheet'){
  // Mark only the dark recessed panels, behind the silver deck bands.
  const opening=draw=>{
   const first=B.m.p.length/3
   draw()
   if(cook)(B.m.parking??=[]).push([first,B.m.p.length/3])
  }
  const cook=h.stop==='Cooksville'
  const w=cook?87:62,d=cook?32.4:31.85
  // Recessed stair and stall openings along the actual short and angled ends.
  for(let i=0;i<h.p.length;i++){
   const [e,b]=h.p[i],[q,t]=h.p[(i+1)%h.p.length]
   const length=Math.hypot(q-e,t-b)
   if(length<9||Math.abs((q-e)*Math.cos(a)+(t-b)*Math.sin(a))>.66*length)continue
   const G=new Frame(q-e,b-t,e-ox,-b-oz)
   for(let k=1;k<=5;k++){
    opening(()=>G.box(B.m,length/2,.21,k*3.21+1.34+h.y,length-.46,2.07,.18,ink))
    G.box(B.m,length/2,.35,k*3.21+h.y,length-.24,.49,.24,cook?silver:brick)
   }
   const count=Math.ceil(length/5.5)
   for(let j=0;j<=count;j++)G.box(B.m,j*length/count,.43,h.y+11.1,.34,17.22,.19,cook?silver:brick)
  }
  for(const s of [-1,1]){
   const len=(!cook&&s===1)?111:w*2
   const offset=(!cook&&s===1)?-7:0
   opening(()=>box(offset,s*d,11.26,len,.19,16.85,ink))
   for(let k=1;k<=6;k++)box(offset,s*(d+.14),3.23*k,len,.21,cook?.31:.92,cook?silver:brick)
   for(let j=-len/2+1;j<len/2;j+=6.5){
    box(j+offset,s*(d+.22),11.11,.34,.24,17.69,cook?silver:brick)
    if(cook)for(let r=0;r<4;r++)box(j+offset+r*1.56,s*(d+.37),11.47,1.27,.08,16.03,silver,B.d)
   }
   const core=cook?76*s:29*s
   box(core,s*(d+.35),10.71,7.74,1.71,21.51,glass)
   for(let j=-3;j<=3;j++)box(core+1.21*j,s*(d+1.28),10.71,.1,.13,21.53,silver)
   for(let k=1;k<=6;k++)box(core,s*(d+1.31),3.23*k,7.8,.14,.16,silver)
  }
 }else if(h.stop==='Cooksville'){
  // Thin butterfly canopy over the entrance plaza.
  for(const j of [-1,1]){
   const e=j*13.7
   panel([[-26,0,5.81],[24,0,5.81],[24,e,7.06],[-26,e,7.06]],slate)
   box(-1,e,7.05,50.27,.29,.43,silver)
   for(const u of [-17,-9,3,14,20])box(u,j*11.94,3.35,.26,.26,6.7,silver)
   if(j===1)for(let k=-6;k<7;k++)box(22.88,k*1.75,2.73,.23,.12,5.46,ink,B.d)
  }
  box(-1,0,5.66,50,.56,.41,slate)
 }else if(h.look==='glazed'&&h.stop==='Erindale'){
  box(0,0,4.34,10.55,9.78,.34,slate)
  box(0,0,4.53,10.82,10,.14,silver)
 }else if(h.stop==='Erindale'){
  box(0,0,4.94,36.33,16.78,.3,bronze)
  box(0,9.65,3.77,35.12,3.18,.18,silver)
  for(let i=-16;i<=16;i+=4){
   box(i,10.73,1.84,.18,.18,3.68,slate)
   box(i,10.73,.44,.56,.56,.88,cream)
  }
 }else if(h.stop==='Streetsville'){
  hip(0,0,11.6,9.11,4.14,1.72,slate,.52)
  box(0,0,6.16,11.7,9.17,.72,glass)
  hip(0,0,6.28,4.95,6.54,.88,slate,.34)
  gable(2.68,-9.31,4.93,4.04,5.97,6.24,silver,cream)
  for(const j of [-1,1])box(2.68+j*4.44,-8.55,2.04,.52,.5,4.08,brick)
 }else if(h.stop==='Lisgar'){
  hip(0,0,14.11,5.68,4.01,2.27,slate,.48)
  for(const s of [-1,1]){
   gable(.47,s*7.34,4.01,3.94,7.13,7.35,bronze,slate)
   box(.47,s*7.39,1.79,2.51,.12,3.58,glass)
   for(let j=0;j<10;j++){
    const end=(k,r)=>pt(.47+Math.cos(k*Math.PI/10)*r,s*7.5,3.55+Math.sin(k*Math.PI/10)*r)
    for(const [r,inner,c] of [[1.28,.01,glass],[1.42,1.28,cream]]){
     const p=[end(j,r),end(j+1,r),end(j+1,inner),end(j,inner)]
     B.m.quad(...(s>0?p:p.reverse()),c)
    }
   }
   for(const t of [-1,0,1])box(.47+t*1.27,s*7.52,1.78,.1,.11,3.57,cream)
  }
 }
}
