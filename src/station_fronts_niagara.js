// Add once inside house(B,h,ox,oz,...). +v faces the tracks.
export function niagaraFront(B,h,ox,oz,Frame){
 const ref={
  'Confederation':[-30527.39,-44715.17,-17.788],
  'St. Catharines':[10081.26,-55193.45,-12.221],
  'Niagara Falls':[25611.18,-59516.57,-179.78]
 }[h.stop]
 if(!ref||h.part)return
 const [x,n,angle]=ref,a=angle*Math.PI/180
 const F=new Frame(Math.cos(a),-Math.sin(a),x-ox,-n-oz)
 const scale=h.stop==='St. Catharines'?.845:h.stop==='Niagara Falls'?.758:1
 const depth=v=>(v+7.2)*scale-7.2
 const P=(u,v,z)=>F.P(u,depth(v),h.y+z)
 const box=(u,v,z,w,d,t,c,M=B.m)=>F.box(M,u,depth(v),h.y+z,w,t,d*scale,c)
 const ink=[.025,.036,.045],glass=[.045,.081,.093],slate=[.071,.079,.085],ivory=[.77,.73,.62],brick=[.36,.096,.045],brown=[.18,.107,.066],green=[.05,.101,.072],grey=[.24,.25,.26],stone=[.39,.36,.29]
 function roof(p,c){
  const q=p.map(t=>P(...t)),[A,D,E]=q
  const up=(D[2]-A[2])*(E[0]-A[0])-(D[0]-A[0])*(E[2]-A[2])
  B.m.quad(...(up>0?q:q.reverse()),c)
 }
 function panel(v,side,points,c){
  const q=points.map(([u,y])=>P(u,v,y))
  B.m.quad(...(side>0?q:q.reverse()),c)
 }
 function hip(u,v,w,d,z,rise,c,cut){
  for(const s of [1,-1]){
   roof([[u-w,v+s*d,z],[u+w,v+s*d,z],[u+w-cut,v+s*.06,z+rise],[u-w+cut,v+s*.06,z+rise]],c)
   roof([[u+s*w,v-d,z],[u+s*w,v+d,z],[u+s*(w-cut),v+.06,z+rise],[u+s*(w-cut),v-.06,z+rise]],c)
   box(u,v+d*s,z-.085,2*w+.08,.13,.17,c)
   box(u+w*s,v,z-.085,.13,2*d,.17,c)
  }
  box(u,v,z+rise,2*(w-cut)+.12,.18,.1,c)
 }
 function arch(u,v,side,y,r,t,c,outer){
  const calc=(i,scale)=>[u+Math.cos(i*Math.PI/10)*r*scale,y+Math.sin(i*Math.PI/10)*t*scale]
  for(let i=0;i<10;i++){
   panel(v,side,[calc(i,1),calc(i+1,1),calc(i+1,.01),calc(i,.01)],c)
   panel(v+side*.02,side,[calc(i,1.16),calc(i+1,1.16),calc(i+1,1),calc(i,1)],outer)
  }
 }
 if(h.stop==='Confederation'){
  box(-1.7,-.1,5.14,51.9,18.42,1.47,ink)
  box(23.6,4.24,5.14,5.98,9.73,1.47,ink)
  for(const s of [-1,1]){
   const v=s>0?7.56:-7.63
   for(let j=-24;j<=18;j+=6){
    box(j,s*8.52,.22,.91,.88,.45,stone)
    box(j,s*8.52,2.41,.69,.67,3.99,ink)
    box(j,v,3.83,5.99,.21,1.12,glass)
    for(let i=-2;i<=2;i++)box(j+i*1.19,v+s*.12,3.81,.06,.09,1.19,ink,B.d)
    box(j+2.86,s*9.16,5.14,.048,.17,1.43,grey,B.d)
   }
   box(-1.7,9.17*s-.1,5.21,51.94,.12,.045,slate,B.d)
  }
  box(-26.8,0,2.23,.57,16.5,4.46,glass)
  for(let j=-8;j<=8;j+=2)box(-27.13,j,2.24,.19,.16,4.47,ink)
 }else if(h.stop==='St. Catharines'){
  hip(0,0,23.16,8.41,3.69,3.01,green,6.46)
  box(-8.33,.43,6.15,.72,.7,2.53,brown)
  box(-8.33,.43,7.4,.86,.83,.14,stone)
  for(const s of [-1,1]){
   for(const [x,w,d] of [[-17.6,8.72,6.26],[.52,28.16,7.18],[18.1,7.77,6.46]]){
    box(x,s*d,1.73,w,.34,3.59,brown)
    const count=Math.floor(w/3.05)
    for(let i=0;i<count;i++){
     const u=x+w*((i+.5)/count-.5)
     if(Math.abs(u)<3.07)continue
     box(u,s*(d+.21),1.93,1.58,.12,1.96,glass)
     box(u,s*(d+.29),.93,1.78,.21,.12,stone)
     box(u,s*(d+.28),2.44,1.56,.08,.08,brown,B.d)
     box(u,s*(d+.28),1.93,.08,.08,1.99,brown,B.d)
    }
   }
   box(21.91*s,0,1.67,.28,12.53,3.61,brown)
   for(const j of [-20.1,20.1])box(j,s*7.94,1.83,.23,.23,3.68,brown)
   for(let j=-22;j<=22;j+=1.59)box(j,s*7.86,3.44,.092,1.07,.13,stone,B.d)
  }
  for(const t of [-1,1]){
   box(t*22.1,0,1.96,.21,2.1,1.91,glass)
   box(t*22.22,0,1.96,.11,.1,1.91,stone)
   box(t*22.22,0,2.37,.11,2.2,.09,stone)
   box(t*1.23,-7.42,1.63,2.26,.19,3.23,glass)
   box(t*1.23,-7.61,1.63,.093,.13,3.23,stone)
  }
  box(0,-7.57,2.44,4.9,.23,.095,stone)
  // Curved parapet and round attic light over the rail-facing entrance.
  box(0,7.83,2.91,5.46,1.61,5.89,brown)
  arch(0,8.658,1,5.78,2.31,1.79,brown,slate)
  box(0,8.69,2.02,4.61,.17,4.02,glass)
  for(const u of [-2.31,-1.51,-.78,.78,1.51,2.31])box(u,8.81,2.01,.095,.14,4.02,ivory)
  for(const y of [2.62,4.04])box(0,8.83,y,4.78,.19,.13,ivory)
  box(0,8.83,4.74,4.23,.11,.49,ivory)
  for(const s of [-1,1]){
   box(s*2.77,8.39,3.11,.52,.86,6.22,brown)
   box(s*2.77,8.39,6.27,.64,.95,.19,stone)
   box(s*2.77,8.39,6.49,.26,.26,.28,brown)
  }
  arch(0,8.79,1,6.13,.39,.43,ink,stone)
  arch(0,8.79,-1,6.13,.39,-.43,ink,stone)
 }else{
  // Long brick wings and taller pavilion offset to the east.
  for(const [x,w,d,mid,count] of [[-29.1,11.92,5.89,false,4],[-12.42,22.06,7.27,true,7],[16.64,36.96,5.78,false,11]]){
   const high=mid?8.71:4.55
   hip(x,0,w/2+.31,d+.52,high+.1,mid?2.53:2.1,slate,mid?3.26:2.32)
   box(x,0,high/2-.085,w,2*d,high,brick)
   for(const s of [-1,1]){
    box(x,s*(d+.05),.24,w,.22,.47,stone)
    box(x,s*(d+.055),high-.19,w,.21,.19,slate)
    for(let j=0;j<count;j++){
     const u=x+w*((j+.5)/count-.5)
     const door=(mid&&j===3)||(!mid&&j%4===1)
     const ww=door?1.74:1.12
     const rise=door?3.03:2.26,y=3.19-rise/2
     box(u,s*(d+.09),y,ww,.18,rise,glass)
     box(u,s*(d+.19),3.19,ww+.22,.17,.093,ivory)
     arch(u,s*(d+.14),s,3.19,ww/2,.4,glass,ivory)
     box(u,s*(d+.22),y,.071,.08,rise,ivory,B.d)
     box(u,s*(d+.22),2.11,ww,.08,.09,stone,B.d)
     if(!door)box(u,s*(d+.16),.94,ww+.22,.16,.15,stone)
     if(mid){
      box(u,s*(d+.09),6.33,1.39,.18,1.98,glass)
      box(u,s*(d+.23),6.33,.073,.11,1.99,ivory,B.d)
      box(u,s*(d+.23),5.32,1.54,.12,.11,stone)
      arch(u,s*(d+.14),s,7.32,.7,.29,glass,ivory)
     }
    }
   }
  }
  for(const t of [-1,1]){
   const end=t<0?-35.14:35.21
   for(const i of [-1,0,1]){
    box(end,i*3.33,2.11,.18,1.89,2.32,glass)
    box(end+t*.12,i*3.33,2.11,.14,.084,2.32,ivory,B.d)
    box(end+t*.12,i*3.33,3.32,.14,2.09,.16,ivory)
   }
   panel(t*7.39,t,[[-14.81,8.48],[-10.03,8.48],[-12.39,10.92],[-12.45,10.92]],brick)
   for(const j of [-1,1])roof([[-12.42,t*7.73,11.13],[-12.42,t*1.3,11.13],[-12.42+j*2.72,t*1.3,8.46],[-12.42+j*2.72,t*7.73,8.46]],slate)
  }
 }
}
