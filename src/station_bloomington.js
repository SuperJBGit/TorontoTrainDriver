// Bloomington. Southward platform and accessible boarding photos at Wikimedia
// Commons, Bloomington Station 14 and Bloomington GO platform. Dimensions and
// heated room spacing estimated. Keep the upper garage and bus lanes separate.
import{LAMP,pool,shelter}from'./station_kit.js'
const concrete=[.59,.60,.59],edge=[.74,.75,.73],lining=[.70,.70,.67]
export function bloomingtonBay(B,pf,a,c,w,last,index){
 const {F,top}=pf,m=B.m,h=w/2
 const p=(u,v,y)=>F.P(a+u,c+v,top+y)
 // Continuous slab with a rolled lower edge and a narrow drip reveal.
 F.down(m,a-4,a+4,c-h+.29,c+h-.29,top+3.5,lining)
 F.up(m,a-4,a+4,c-h,c+h,top+4.08,concrete)
 const profile=[[h-.29,3.5],[h-.15,3.54],[h-.04,3.65],[h,3.79],[h,4.01],[h-.025,4.02],[h-.025,4.05],[h,4.05],[h,4.08]]
 for(const side of [-1,1]){
  for(let i=1;i<profile.length;i++){
   const [u,y]=profile[i-1],[v,z]=profile[i]
   const q=[p(-4,side*u,y),p(4,side*u,y),p(4,side*v,z),p(-4,side*v,z)]
   m.quad(...(side<0?q.reverse():q),i===6?[.28,.29,.28]:edge)
  }
  // Cross-section closes both ends, including the two small steps in deck width.
  for(let i=1;i<=3;i++){
   const [u,y]=profile[i-1],[v,z]=profile[i]
   const q=[p(side*4,-u,y),p(side*4,-v,z),p(side*4,v,z),p(side*4,u,y)]
   m.quad(...(side<0?q.reverse():q),edge)
  }
  const q=[p(side*4,-h,3.79),p(side*4,-h,4.08),p(side*4,h,4.08),p(side*4,h,3.79)]
  m.quad(...(side<0?q.reverse():q),edge)
  for(const u of[-2,2]){
   const v=c+side*h*.57
   F.down(m,a+u-.52,a+u+.52,v-.128,v+.128,top+3.492,[.26,.26,.24])
   F.down(B.lamps,a+u-.45,a+u+.45,v-.088,v+.088,top+3.487,LAMP)
  }
 }
 // Cast round pier within the reserved 0.35 m half-width.
 const rim=(i,y)=>p(.32*Math.cos(i*Math.PI/6),.32*Math.sin(i*Math.PI/6),y)
 for(let i=0;i<12;i++)m.quad(rim(i,0),rim(i,3.5),rim(i+1,3.5),rim(i+1,0),concrete)
 if(index%6===3&&last&&Math.abs(a-last[0]-8)<1e-6&&pf.free(a-4,c,3.2,.82,.5)){
  pf.claim(a-4,c,3.2,.82)
  pf.claim(a-4,c+1.35,1.1,.55)
  shelter(B,F,a-4,c,top,true,6,1.54)
 }
 pool(B,F,a,c,top,6,w)
}
