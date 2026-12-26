// Call after house. Positions use the same local origin as the station kit.
export function westFront(B,h,ox,oz,Frame){
 const ref={
 'Clarkson-sheet':[-20458.2,-14823.7,-38.44],
 'Clarkson-white':[-20419.8,-14684.9,-128.48],
 'Oakville-glazed':[-24296.6,-20989.3,6.92],
 'Oakville-brick':[-24326.4,-21044.4,52.32],
 'Bronte-block':[-27523.8,-25259.3,4.52],
 'Appleby-white':[-30645.2,-29495.8,-127.03],
 'Burlington-modern':[-34561.3,-33784.9,-139.76],
 'Aldershot-pale':[-38276.3,-36797,40.35]}[h.stop+'-'+h.look]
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
 if(h.stop==='Clarkson'&&h.look==='sheet'){
  for(const s of [-1,1]){
   box(0,49.33*s,9.6,104,.22,13.64,ink)
   box(56*s,0,9.6,.24,91,13.64,ink)
   for(let j=0;j<18;j++){
    box(0,s*49.52,3.45+j*.74,104.1,.18,.132,silver,B.d)
    box(s*(56.22+Math.sin(j*.136)*.94),0,3.45+j*.74,.18,91,.132,silver,B.d)
   }
   for(let j=-48;j<=48;j+=12)box(j,49.71*s,8.52,.32,.32,16.37,silver)
   box(s*35,s*49.81,8.97,6.8,3.2,17.94,green)
   box(s*35,s*51.48,8.97,3.92,.21,17.1,glass)
   for(let j=1;j<6;j++)box(s*35,s*51.62,j*3.12,3.99,.16,.11,silver)
  }
 }else if(h.stop==='Clarkson'){
  hip(0,0,7.33,4.86,4.1,2.43,teal,.015)
  box(6.98,0,1.5,.22,2.35,3,glass)
  for(const t of [-1,0,1])box(7.17,t*1.09,1.46,.12,.09,2.91,silver)
  for(let i=0;i<12;i++){
   const point=(j,r)=>pt(7.22,Math.cos(j*Math.PI/12)*r,2.58+Math.sin(j*Math.PI/12)*r)
   B.m.quad(point(i,1.26),point(i,.03),point(i+1,.03),point(i+1,1.26),glass)
  }
 }else if(h.stop==='Oakville'&&h.look==='glazed'){
  // Expand the stepped outline about its centre at each upper course.
  const points=h.p.map(([e,b])=>[(e-x)*Math.cos(a)+(b-n)*Math.sin(a),(e-x)*Math.sin(a)-(b-n)*Math.cos(a)])
  points.forEach(([u,v],i)=>{
   const [q,t]=points[(i+1)%points.length]
   panel([[u,v,3.64],[q,t,3.64],[q*1.109,t*1.109,5.02],[u*1.109,v*1.109,5.02]],silver)
   panel([[u*1.109,v*1.109,5.02],[q*1.109,t*1.109,5.02],[q*.01,t*.01,5.02],[u*.01,v*.01,5.02]],silver)
  })
 }else if(h.stop==='Oakville'){
  hip(-.21,.96,22.2,4.99,4.34,2.31,red,.41)
 }else if(h.stop==='Bronte'){
  // Pitched planes meet at the corner entrance.
  const G=new Frame(.73,.683,-27533.15-ox,25267.49-oz)
  const P=(u,v,z)=>G.P(u,v,h.y+z)
  const outline=[[-11.4,-11.5],[-4,-21.2],[2,-15.5],[5.3,-19.5],[9.8,-16.1],[12.9,-16.5],[13.3,-11],[10.3,-10.9],[7,-6.5],[4.9,-6.7],[1.2,-3.16],[-4.8,-3.05],[-11.5,-9.2],[-1.8,-.3],[-1.8,-19.11]]
  const roof=outline.map(([u,v])=>[u,v,6.82-.205*Math.abs(u+1.8)])
  const top=i=>P(...roof[i])
  for(const [j,k,l] of [[12,0,11],[11,0,13],[13,0,14],[14,0,1],[13,14,2],[13,2,9],[13,9,10],[8,9,7],[6,7,5],[5,7,4],[3,4,2],[2,4,7],[2,7,9]]){
   B.m.quad(top(j),top(l),top(k),top(k),teal)
  }
  const edge=[0,1,14,2,3,4,5,6,7,8,9,10,13,11,12,0]
  for(let i=1;i<edge.length;i++){
   const j=edge[i-1],k=edge[i],A=roof[j],D=roof[k]
   const at=(p,z)=>P(p[0],p[1],z),low=p=>at(p,p[2]-.53)
   B.m.quad(low(A),top(j),top(k),low(D),teal)
   B.m.quad(at(A,3.23),low(A),low(D),at(D,3.23),[10,13].includes(j)?glass:cream)
   if(j===10||j===13){
    const a=at(A,0),d=at(D,0),E=new Frame(d[0]-a[0],d[2]-a[2],a[0],a[2]),w=Math.hypot(d[0]-a[0],d[2]-a[2])
    E.box(B.m,w/2,-.16,h.y+2.83,w,5.61,.25,glass)
    for(let b=0;b<=4;b++)E.box(B.m,b*w/4,-.31,h.y+2.82,.09,5.64,.09,ink)
    E.box(B.m,w/2,-.29,h.y+3,w,.1,.12,ink)
   }
  }
 }else if(h.stop==='Appleby'){
  hip(0,-1.1,15.06,9.11,4,1.52,dark,.59)
  box(0,-1.1,5.92,17.4,10.32,1.14,glass)
  hip(0,-1.1,9.24,5.66,6.53,.88,dark,.69)
  box(0,-9.53,2.1,15.63,.31,3.79,glass)
  for(let i=-4;i<=4;i++)box(i*1.94,-9.74,2.1,.074,.12,3.84,ink)
  for(const s of [-1,1])box(s*24.02,3.17,4,11.21,13.32,.22,dark)
 }else if(h.stop==='Burlington'){
  const arc=[[-52,-16.9],[-42.1,-8.1],[-35.8,-3.9],[-29,-.4],[-13.9,4],[1.5,4.7],[14.8,2.3],[29.2,-3.7],[42.1,-13.2],[50.7,-22.8]]
  for(let i=1;i<arc.length;i++){
   const [u,v]=arc[i-1],[q,t]=arc[i]
   panel([[u,v-1.7,5.61],[q,t-1.7,5.61],[q,t+3,7.19],[u,v+3,7.19]],silver)
   panel([[u,v+3,7.19],[q,t+3,7.19],[q,t+5.1,5.47],[u,v+5.1,5.47]],dark)
   const [x0,,z0]=pt(u,v,0),[x1,,z1]=pt(q,t,0),G=new Frame(x1-x0,z1-z0,x0,z0)
   const len=Math.hypot(q-u,t-v)
   for(let j=0;j<5;j++)G.box(B.d,len/2,-.27,h.y+3.77+j*.26,len,.11,.16,silver)
   for(let j=.5;j<len;j+=3.45)G.box(B.m,j,-.72,h.y+5.5,.19,.18,1.84,dark)
  }
 }else if(h.stop==='Aldershot'){
  hip(0,-.41,15.74,14.47,4.55,2.66,ink,.54)
  hip(0,-.41,8.69,8.03,7.23,1.02,dark,.57)
  B.m.quad(pt(5.62,-15,4.46),pt(-5.62,-15,4.46),pt(-.02,-15,7.36),pt(.02,-15,7.36),cream)
  for(const s of [-1,1]){
   panel([[0,-15,7.43],[s*5.68,-15,4.46],[s*5.68,-7.34,4.46],[0,-7.34,7.43]],ink)
   for(const i of [5.52,8.77]){
    box(s*i,-14.7,2.19,.52,.52,4.42,cream)
    box(s*i,-14.7,.24,.73,.73,.48,dark)
   }
  }
  box(0,-14.74,4.27,19.24,.69,.38,cream)
 }
}
