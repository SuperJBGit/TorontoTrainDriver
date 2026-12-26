// Entrances, towers and canopies in front of the station buildings from Bramalea to Kitchener, on top of the plain house station_house.js draws. All in metres.
// After photos on Wikimedia Commons (by Canmenwalker, Adam Moss, Martin Morin and others, CC BY, CC BY-SA and CC0); heights and colours are estimates.
export function kitFront(B,h,ox,oz,Frame){
 const position={Bramalea:h.look==='sheet'?[-24895.4,6493,11.76]:[-24924.4,6426.4,15.61],Brampton:[-30944.9,4710.8,15.23],'Mount Pleasant':[-35622.7,3421,-73.92],Georgetown:[-43393.4,1209.9,-164.53],Acton:[-52777.5,-1162.1,166.05],'Guelph Central':[-69837,-11127,51.18],Kitchener:[-89692.1,-20986.4,-155.22]}[h.stop]
 if(!position||h.part)return
 const [x,n,angle]=position,a=angle*Math.PI/180
 const F=new Frame(Math.cos(a),-Math.sin(a),x-ox,-n-oz)
 const box=(u,v,z,w,d,t,c,M=B.m)=>F.box(M,u,v,h.y+z,w,t,d,c)
 const slate=[.075,.078,.086],glass=[.055,.12,.155],brick=[.36,.117,.062],buff=[.67,.61,.51],ink=[.027,.032,.04],stone=[.27,.235,.196],red=[.24,.045,.035],white=[.84,.83,.75],metal=[.31,.34,.35]
 const face=(p,c,side=1)=>{
  const q=p.map(([u,v,y])=>F.P(u,v,h.y+y))
  const [A,D,E]=q,normal=(D[2]-A[2])*(E[0]-A[0])-(D[0]-A[0])*(E[2]-A[2])
  B.m.quad(...(normal*side>0?q:q.reverse()),c)
 }
 function pyramid(u,v,z,r,y,c){
  for(let i=0;i<4;i++){
   const A=[[1,1],[-1,1],[-1,-1],[1,-1]][i],B=[-A[1],A[0]]
   const at=([x,b],s,t)=>[u+x*s,v+b*s,t]
   face([at(A,r,z),at(B,r,z),at(B,.07,y),at(A,.07,y)],c)
  }
 }
 // Four identical, outward facing elevations of a tower.
 function elevations(u,v,r,draw){
  for(let i=0;i<4;i++){
   const x=[1,0,-1,0][i],z=[0,1,0,-1][i]
   const at=(s,o,y)=>[u+s*x-(r+o)*z,v+s*z+(r+o)*x,y]
   const band=(s,o,y,w,d,t,c,m=B.m)=>box(...at(s,o,y),i%2?d:w,i%2?w:d,t,c,m)
   const panel=(p,c)=>B.m.quad(...p.slice().reverse().map(([x,y,o])=>F.P(...at(x,o,h.y+y))),c)
   draw(band,panel)
  }
 }
 if(h.stop==='Bramalea'){
  if(h.look==='sheet'){
   // Each facade follows its actual edge, including the projecting stair cores.
   const p=h.p,sign=Math.sign(p.reduce((s,[x,y],i)=>s+x*p[(i+1)%p.length][1]-y*p[(i+1)%p.length][0],0))
   for(let i=0;i<p.length;i++){
    const [x,y]=p[i],[u,v]=p[(i+1)%p.length],l=Math.hypot(u-x,v-y)
    if(l<5)continue
    const f=new Frame(u-x,y-v,x-ox,-y-oz)
    for(let j=0;j<6;j++){
     f.box(B.m,l/2,.085*sign,h.y+1.68+j*3.25,l-.14,2.73,.11,slate)
     f.box(B.m,l/2,.19*sign,h.y+3.14+j*3.25,l,.31,.24,metal)
    }
    const bays=Math.ceil(l/5.6)
    for(let j=0;j<=bays;j++)f.box(B.d,j*l/bays,.18*sign,h.y+9.8,.14,19.6,.19,metal)
    if(l<13){
     f.box(B.m,l/2,.38*sign,h.y+10.14,l-.35,19.64,.23,glass)
     for(let j=1;j<12;j++)f.box(B.d,l/2,.54*sign,h.y+1.62*j,l-.3,.08,.11,metal)
    }
   }
  }else{
   box(0,10.55,4.42,109.7,2.13,.37,ink)
   box(-20,9.62,6.04,18,.53,2.36,ink)
   for(let i=-50;i<=50;i+=5)box(i,11.15,2.16,.19,.19,4.32,slate)
  }
 }else if(h.stop==='Brampton'){
  for(const u of [-14,11]){
   box(u,0,6.65,.85,.78,2.84,brick)
   box(u,0,8.1,1,.96,.17,buff)
  }
  for(const s of [-1,1])box(s*19.77,0,3.54,.13,12.8,.2,buff)
 }else if(h.stop==='Mount Pleasant'){
  const u=-1,v=1.1
  box(u,v,8.15,3.2,3.2,8.1,glass)
  for(const [z,w] of [[4.67,4],[11.92,3.65],[12.18,4.15]])box(u,v,z,w,w,.18,ink)
  pyramid(u,v,12.24,2.02,12.85,ink)
  elevations(u,v,1.6,(band,panel)=>{
   for(const s of [-1.49,0,1.49])band(s,.03,8.25,.09,.1,7.5,ink)
   for(const z of [5.6,7.75,8.37,8.98,11.7])band(0,.055,z,3.2,.11,.07,ink)
   const polar=(i,r,o)=>[r*Math.sin(i*Math.PI/12),10.46+r*Math.cos(i*Math.PI/12),o]
   for(let i=0;i<24;i++){
    panel([polar(i,.92,.16),polar(i+1,.92,.16),polar(i+1,.8,.16),polar(i,.8,.16)],ink)
    panel([polar(i,.81,.15),polar(i+1,.81,.15),polar(i+1,.01,.15),polar(i,.01,.15)],white)
    if(i%2===0){const [x,y]=polar(i,.72,0);band(x,.19,y,.05,.04,.08,ink,B.d)}
   }
   band(.22,.21,10.46,.48,.06,.076,ink)
   band(0,.21,10.75,.078,.06,.64,ink)
  })
 }else if(h.stop==='Georgetown'){
  box(0,5.35,4.07,4,3.55,4.65,stone)
  pyramid(0,5.35,6.38,2.54,10.23,red)
  box(0,5.35,10.45,.11,.11,.58,slate)
  box(-4,-1.5,6.35,.72,.76,3.25,brick)
  for(const s of [-1,1]){
   box(0,s*6.44,1.75,17.1,.16,3.48,stone)
   for(const u of [-6,-3.45,3.45,6]){
    box(u,s*6.55,1.71,1.3,.11,1.61,glass)
    box(u,s*6.64,1.99,1.35,.09,.075,buff)
   }
   face([[-9.42,0,7.33],[9.42,0,7.33],[9.42,s*7.29,3.58],[-9.42,s*7.29,3.58]],red)
   const p=[[s*8.58,-6.48,3.44],[s*8.58,6.48,3.44],[s*8.58,.01,7.23],[s*8.58,-.01,7.23]]
   B.m.quad(...(s<0?p:p.reverse()).map(([u,v,y])=>F.P(u,v,h.y+y)),white)
   for(const j of [-1,1])box(s*8.55,j*1.45,1.78,.14,1.51,1.9,glass)
  }
 }else if(h.stop==='Acton'){
  for(const s of [-1,1]){
   box(0,s*1.82,1.61,8.86,.18,3.22,brick)
   box(s*4.44,0,1.61,.17,3.71,3.22,brick)
  }
  box(-1.77,-1.97,1.19,1.08,.12,2.35,ink)
  box(1.45,-1.97,1.47,1.69,.12,2.52,slate)
  for(let i=0;i<10;i++)box(1.45,-2.06,.48+i*.22,1.64,.08,.075,ink,B.d)
 }else if(h.stop==='Guelph Central'){
  const u=-2,v=-3.25
  box(u,v,9.55,5.36,5.36,10.6,brick)
  for(const [z,r] of [[10.97,5.74],[11.3,6.02],[14.42,5.92],[14.77,6.65]])box(u,v,z,r,r,.22,stone)
  // Street entrance below the tower
  for(const t of [-3.24,-1.93,1.93,3.24]){
   box(u+t,-10.22,1.89,.57,.57,3.78,brick)
   for(const z of [.37,3.59])box(u+t,-10.22,z,.74,.74,.31,stone)
  }
  box(u,-8.44,3.91,7.94,5.21,.33,stone)
  box(u,-8.44,4.16,8.25,5.45,.2,slate)
  pyramid(u,v,14.88,3.42,16.28,slate)
  elevations(u,v,2.68,(band,panel)=>{
   for(const [s,width,y,t] of [[-1.44,.76,12.78,1.67],[0,.76,12.78,1.67],[1.44,.76,12.78,1.67],[-.83,.69,9.21,2.26],[.83,.69,9.21,2.26]]){
    band(s,.03,y,width,.13,t,ink)
    for(let j=0;j<6;j++){
     const arc=(i,r)=>[s+Math.cos(i*Math.PI/6)*r,y+t/2+Math.sin(i*Math.PI/6)*r,.1]
     panel([arc(j+1,width/2),arc(j,width/2),arc(j,.01),arc(j+1,.01)],ink)
    }
    band(s,.13,y-t/2,width+.17,.18,.1,stone)
   }
  })
 }else if(h.stop==='Kitchener'){
  for(const u of [-16,16]){
   const p=[[-2.37,3.72],[2.37,3.72],[.02,6.33],[-.02,6.33]]
   B.m.quad(...p.map(([x,y])=>F.P(u+x,6.83,h.y+y)),white)
   box(u,6.9,4.63,1.15,.14,1.32,ink)
   for(let i=0;i<5;i++)box(u,7,4.14+.24*i,1.19,.09,.061,buff,B.d)
   for(const t of [-1,1]){
    face([[u,7.28,6.49],[u+t*2.74,7.28,3.53],[u+t*2.74,1.06,3.53],[u,1.06,6.49]],slate)
   }
  }
  for(const u of [-19,-12,12,19]){
   box(u,0,6.39,.69,.65,3.41,brick)
   box(u,0,8.16,.85,.79,.19,buff)
  }
  for(const s of [-1,1]){
   box(0,7.83*s,3.62,49.73,.24,.21,white)
   for(let j=-22;j<=22;j+=4)box(j,s*7.24,3.29,.18,1.14,.34,buff,B.d)
  }
 }
}

