// Barrie detail pass. Call exactly once for each ordinary house record.
const refs={
 "Rutherford-sheet": [
  -9566.32164,
  21474.66249,
  0.92286,
  0.38513,
  133.40315,
  77.01822
 ],
 "Rutherford-pavilion": [
  -9522.89168,
  21529.58712,
  0.92283,
  0.3852,
  36.03178,
  28.30792
 ],
 "Maple-block": [
  -10159.97852,
  23884.51438,
  0.21595,
  -0.9764,
  14.67369,
  9.1752
 ],
 "King City-brick": [
  -11768.44763,
  30616.10015,
  0.17783,
  -0.98406,
  22.8477,
  9.91134
 ],
 "Aurora-block": [
  -6350.05287,
  39581.21367,
  0.26348,
  -0.96466,
  23.73253,
  9.51127
 ],
 "Newmarket-plain": [
  -6365.34713,
  46246.49661,
  0.46574,
  -0.88492,
  114.27773,
  59.78424
 ],
 "East Gwillimbury-pale": [
  -6034.22177,
  48164.42784,
  -0.55889,
  0.82924,
  35.27762,
  21.8596
 ],
 "Bradford-white": [
  -14060.20481,
  52441.64562,
  -0.73877,
  0.67396,
  47.28154,
  12.66455
 ],
 "Barrie South-brick": [
  -19874.72281,
  78510.61423,
  -0.71714,
  0.69693,
  29.1085,
  10.78126
 ],
 "Allandale Waterfront-glazed": [
  -24603.60472,
  80963.11115,
  -0.98595,
  0.16702,
  57.37056,
  4.75297
 ],
 "Allandale Waterfront-lake": [
  -24598.72108,
  80986.07299,
  0.9855,
  -0.16966,
  61.08168,
  8.69521
 ]
}
const slate=[.131,.14,.16],red=[.24,.061,.039],dark=[.091,.054,.044],buff=[.69,.48,.21],stone=[.43,.35,.24],glass=[.045,.107,.141],silver=[.52,.55,.55],snow=[.7,.68,.59]
export function barrieFront(B,h,ox,oz,Frame){
 const ref=refs[h.stop+'-'+h.look]
 if(!ref)return
 const [x,n,ax,ay,l,w]=ref,F=new Frame(ax,-ay,x-ox,-n-oz),U=l/2,V=w/2
 const P=(u,v,y)=>F.P(u,v,h.y+y)
 const box=(u,v,y,a,b,z,c,M=B.m)=>F.box(M,u,v,h.y+y,a,z,b,c)
 function panel(points,c){
  const q=points.map(t=>P(...t)),[a,d,e]=q
  const up=(d[2]-a[2])*(e[0]-a[0])-(d[0]-a[0])*(e[2]-a[2])
  B.m.quad(...(up>0?q:q.reverse()),c)
 }
 function hip(u,v,a,b,z,t,c,r=.06,R=.55){
  const corner=(j,k)=>[u+[1,-1,-1,1][j]*a*(k?R:1),v+[1,1,-1,-1][j]*b*(k?r:1),z+(k?t:0)]
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   panel([corner(i,false),corner(j,false),corner(j,true),corner(i,true)],c)
  }
  box(u,v,z+t-.04,2*a*R,2*b*r,.09,c)
  for(const s of [-1,1]){
   box(u,v+b*s,z-.101,2*a,.13,.22,c)
   box(u+a*s,v,z-.101,.13,2*b,.22,c)
  }
 }
 function gable(u,v,z,a,t,d,s=1,c=stone,trim=snow){
  const ridge=z+t
  const at=(x,y,b)=>P(u+x,v+s*b,y)
  const q=[at(-a,z,0),at(a,z,0),at(.012,ridge,0),at(-.012,ridge,0)]
  B.m.quad(...(s>0?q:q.reverse()),c)
  for(const j of [-1,1]){
   panel([[u,v+s*.23,ridge+.16],[u+j*(a+.25),v+s*.23,z],[u+j*(a+.25),v-s*d,z],[u,v-s*d,ridge+.16]],slate)
   const f=[at(0,ridge,.24),at(0,ridge+.17,.24),at(j*(a+.26),z,.24),at(j*(a+.26),z-.17,.24)]
   B.m.quad(...(j*s<0?f:f.reverse()),trim)
  }
  box(u,v+s*.12,z+.27,a*1.8,.11,.12,trim,B.d)
  box(u,v+s*.12,z+t/2,.115,.115,t,trim,B.d)
 }
 function arch(u,v,z,r,H,c,s=1){
  box(u,v,z+H/2,2*r,.08,H,c)
  for(let j=0;j<12;j++){
   const p=(i,k)=>P(u+k*Math.cos(i*Math.PI/12),v,z+H+k*Math.sin(i*Math.PI/12))
   for(const [a,b,C] of [[.002,r,c],[r,r+.16,stone]]){
    const f=[p(j,a),p(j,b),p(j+1,b),p(j+1,a)]
    B.m.quad(...(s>0?f:f.reverse()),C)
   }
  }
 }
 switch(h.stop){
 case 'Rutherford':
  if(h.look==='sheet'){
   for(const s of [-1,1]){
    box(0,s*(V+.12),11.35,l,.19,16.8,slate)
    for(let j=0;j<6;j++)box(0,s*(V+.27),3.21+3.29*j,l,.11,.26,silver)
    for(let j=-65;j<=65;j++)box(j,s*(V+.42),11.4,.098,.17,17.12,snow,B.d)
    for(const u of [-50,34]){
     box(u,s*(V+.64),10.67,6.24,.82,21.34,silver)
     box(u,s*(V+1.09),10.86,5.08,.1,20.65,glass)
     for(let j=0;j<7;j++)box(u,s*(V+1.17),.6+j*3.33,5.11,.07,.094,silver,B.d)
    }
    for(let j=1;j<6;j++)box(s*(U+.1),0,j*3.28+1.5,.44,w-2,2.46,slate)
    for(let j=-36;j<37;j++)box(s*(U+.4),j,11.43,.12,.12,17.21,snow,B.d)
   }
  }else{
   box(11.5,14.31,5.46,13.2,1.93,.54,slate)
   box(11.5,14.18,6.69,8.01,.23,2.28,slate)
   box(11.5,14.34,6.81,5.72,.11,.17,snow)
  }
  break
 case 'Maple': {
  // Metrolinx Maple GO Station CHER, figures 5-7. +u points south,
  // +v faces the tracks. The east elevation has no gable.
  const cream=[.84,.68,.35],wine=[.24,.039,.036],green=[.091,.18,.09]
  hip(0,0,U+.79,V+.79,4.16,2.72,slate,.025,.66)
  box(0,0,4.04,l+1.51,w+1.51,.14,dark)
  // Each facade faces out. End gables have sash triplets underneath.
  for(const side of [-1,0,1]){
   const face=(a,b,y)=>side?[side*b,-side*a,y]:[a,b,y]
   const edge=side?U+.43:V+.54
   const at=(a,y,b=0)=>P(...face(a,edge+b,y))
   const beam=(a,b,y,da,db,dy,col,M=B.m)=>{
    const [u,v]=face(a,edge+b,y)
    box(u,v,y,side?db:da,side?da:db,dy,col,M)
   }
   const span=side?2.38:2.86
   B.m.quad(at(-span,4),at(span,4),at(.01,6.38),at(-.01,6.38),wine)
   for(const s of [-1,1]){
    const run=s*(span+.18)
    panel([face(0,edge+.2,6.56),face(run,edge+.2,4.12),face(run,edge-4.61,4.12),face(0,edge-4.61,6.56)],slate)
    const strip=[at(0,6.37,.21),at(0,6.56,.21),at(run,4.12,.21),at(run,3.93,.21)]
    B.m.quad(...(s<0?strip:strip.reverse()),cream)
    beam(s*span*.65,.045,4.17,.18,.16,.46,cream)
   }
   for(let i=-4;i<=4;i++){
    const r=2.33-.44*Math.abs(i)
    beam(i*span*.18,.055,4+r/2,.095,.09,r,cream,B.d)
   }
   for(const y of [4.32,4.84,5.36])beam(0,.115,y,span*2*(6.4-y)/2.4,.065,.074,cream,B.d)
   beam(0,.19,6.34,.12,.12,1.43,cream)
   beam(0,.19,6.87,.22,.22,.13,cream)
   if(!side){
    // Bargeboard around the west gable's trellis. Tie the two projecting
    // corners back to the outer posts on the canted window below.
    const arc=(i,r)=>at(r*Math.cos(i*Math.PI/12),4.1+r*Math.sin(i*Math.PI/12),.168)
    for(let i=0;i<12;i++)B.m.quad(arc(i,1.73),arc(i+1,1.73),arc(i+1,1.605),arc(i,1.605),cream)
    for(const s of [-1,1]){
     const q=[at(s*2.69,4.08,-.04),at(s*1.68,3.17,-.14),at(s*1.68,3.39,-.14),at(s*2.48,4.08,-.04)]
     B.m.quad(...(s>0?q.reverse():q),cream)
     beam(s*1.68,-.14,2.4,.13,.13,3.17,cream)
    }
    continue
   }
   beam(side*.345,-.29,1.22,8.71,.21,4.94,wine)
   beam(side*.345,-.25,.47,8.71,.26,.22,green)
   for(const y of [1,3.19,3.69])beam(side*.345,-.18,y,8.71,.15,.14,cream)
   for(let j=-5;j<=5;j++)beam(side*.345+j*.85,-.16,2.1,.088,.12,3.13,cream,B.d)
   for(const j of [-1,0,1]){
    beam(j*.94,-.12,2.1,.94,.10,2.15,cream)
    beam(j*.94,-.05,2.1,.80,.06,1.93,glass)
    beam(j*.94,0,2.21,.82,.06,.072,cream,B.d)
   }
  }
  // Canted agent's bay. Run a wall section along each surveyed
  // elevation, keeping the two outer wall returns clear of the glazing.
  function wall(u0,v0,u1,v1,kind){
   const n=Math.hypot(u1-u0,v1-v0)
   const G=new Frame((u1-u0)*F.ax-(v1-v0)*F.az,(u1-u0)*F.az+(v1-v0)*F.ax,...F.W(u0,v0))
   const rect=(a,b,y,z,off,col,M=B.m)=>M.quad(G.P(a,off,h.y+y),G.P(b,off,h.y+y),G.P(b,off,h.y+z),G.P(a,off,h.y+z),col)
   rect(0,n,-1.25,.32,0,stone)
   rect(0,n,.32,4,0,wine)
   rect(0,n,.34,.58,.02,green)
   for(const y of [1,3.14,3.63])rect(0,n,y,y+.12,.025,cream)
   if(kind==='return')return
   for(let i=.19;i<n;i+=.25){
    rect(i-.025,i+.025,.59,.98,.028,cream,B.d)
    rect(i-.025,i+.025,3.27,3.62,.028,cream,B.d)
   }
   const N=kind==='bay'?Math.max(1,Math.round(n/.93)):kind==='freight'?2:kind==='entry'?3:5
   for(let j=0;j<=N;j++){
    const a=n*j/N
    rect(Math.max(0,a-.055),Math.min(n,a+.055),.56,3.68,.04,cream)
    if(j===N)break
    const lo=a+.085,hi=a+n/N-.085
    const door=kind==='freight'||(kind==='entry'&&j===0)||(kind==='street'&&j===3)
    if(door){
     rect(lo,hi,.06,3.15,.05,cream)
     rect(lo+.06,hi-.06,.12,2.24,.06,wine)
     rect(lo+.06,hi-.06,2.34,3.03,.06,glass)
     if(kind==='freight'){
      for(const y of [.34,1.3,2.06])rect(j?hi-.94:lo+.06,j?hi-.06:lo+.94,y,y+.07,.07,dark,B.d)
      for(const r of [1,2])rect(lo+(hi-lo)*r/3-.03,lo+(hi-lo)*r/3+.03,2.34,3.03,.07,cream,B.d)
     }
     if(kind!=='freight')rect(lo+.16,hi-.16,.86,2.12,.08,glass)
    }else{
     rect(lo,hi,1.12,3.14,.04,glass)
     rect(lo,hi,2.15,2.23,.06,cream)
    }
   }
  }
  wall(-7.58,4.01,-3.36,4.01,'freight')
  wall(-3.36,4.01,-3.36,4.7,'return')
  wall(-3.36,4.7,-1.63,5.04,'bay')
  wall(-1.63,5.04,1.63,5.04,'bay')
  wall(1.63,5.04,3.36,4.7,'bay')
  wall(3.36,4.7,3.36,4.01,'return')
  wall(3.36,4.01,7.58,4.01,'entry')
  wall(7.58,-4.7,-7.58,-4.7,'street')
  break
 }
 case 'Aurora': {
  const trim=red
  hip(0,0,U+.79,V+.79,4.16,2.72,slate,.025,.66)
  for(const s of [-1,1]){
   gable(0,s*(V+.44),4,2.94,2.23,4.71,s,trim,buff)
   for(const u of [-U+.2,-U*.57,-U*.23,.24*U,.64*U,U-.2])box(u,s*(V+.14),2,.18,.18,4,trim)
   for(const y of [.34,1.08,3.31,3.84])box(0,s*(V+.16),y,l,.15,.14,trim)
   for(const u of [-U*.75,-U*.41,.47*U,.81*U]){
    box(u,s*(V+.14),2.18,1.45,.14,1.87,trim)
    box(u,s*(V+.23),2.18,1.18,.08,1.54,glass)
    box(u,s*(V+.3),2.18,.06,.06,1.57,buff,B.d)
    box(u,s*(V+.3),2.32,1.24,.06,.068,buff,B.d)
   }
   box(0,s*(V+.15),1.63,2.19,.17,3.19,trim)
   box(0,s*(V+.27),1.73,1.74,.13,2.8,glass)
   box(0,s*(V+.37),1.73,.08,.08,2.82,buff)
   box(0,s*(V+.48),6.49,.13,.13,1.15,buff)
   for(const v of [-2.6,0,2.6]){
    box(s*(U+.08),v,2.17,.23,1.63,2.11,trim)
    box(s*(U+.21),v,2.17,.08,1.34,1.83,glass)
    box(s*(U+.3),v,2.17,.09,.084,1.84,buff)
   }
   box(s*(U+.11),0,3.54,.21,w,.19,trim)
   box(s*(U+.11),0,.55,.21,w,1.1,trim)
  }
  break
 }
 case 'King City':
  hip(0,-.41,11.96,4.94,3.94,2.19,slate,.033,.53)
  box(0,0,6.75,1.53,1.56,1.52,stone)
  hip(0,0,1.01,1.01,7.56,1.05,slate,.03,.03)
  gable(.54,-5.03,3.6,3.19,2.52,5,-1,dark)
  for(const u of [-4.66,.43,5.14])arch(u,4.42,.72,u===.43?1.24:.55,1.87,glass)
  break
 case 'Newmarket':
  for(let j=0;j<17;j++){
   const u=-44+6*j
   arch(u,30.04,.34,1.48,5.51,[.31,.31,.29])
   box(u+2.84,30.06,5.37,.6,.26,10.81,snow)
   box(u,30.04,9.12,2.86,.19,1.22,glass)
  }
  for(const y of [7.79,10.87])box(4.4,30.11,y,103.62,.27,.22,silver)
  break
 case 'East Gwillimbury':
  hip(0,0,15.12,9.36,4.28,2.69,slate,.12,.44)
  hip(1,0,6.73,11.74,4.39,4.27,slate,.36,.04)
  for(const s of [-1,1]){
   hip(s*14.88,0,3.86,5.11,4.19,1.27,slate)
   for(const v of [-4,4])box(s*18,v,2.08,.55,.55,4.16,stone)
  }
  break
 case 'Bradford':
  hip(.05,-1.03,24,5.51,3.76,3.61,slate,.038,.79)
  gable(.68,4.41,3.55,3.36,2.18,4.74,1,snow,stone)
  for(const y of [.39,1.07])box(1.49,4.27,y,41.21,.14,.71,red)
  for(let j=-16;j<22;j+=4)box(j,4.31,2.12,.21,.24,2.68,snow)
  break
 case 'Barrie South':
  hip(0,0,15.23,6.14,4.1,3.35,slate,.03,.67)
  for(const s of [-1,1])gable(2,s*5.84,3.94,3.46,3.08,5.36,s,red)
  break
 case 'Allandale Waterfront':
  if(h.look==='glazed'){
   hip(0,-.19,29.15,2.69,3.62,1.35,slate,.02,.9)
   for(let i=-20;i<=20;i+=10)arch(i,2.51,3.53,1.17,.15,glass)
  }else{
   hip(0,0,31.12,5.13,3.82,2.62,slate,.03,.89)
   box(-23,0,6.34,5.79,5.79,4.35,red)
   hip(-23,0,3.65,3.65,8.59,2.08,slate,.085,.085)
   for(const s of [-1,1])box(-23,s*2.98,7.41,3.94,.15,.42,glass)
  }
 }
}
