import{niagaraFront}from'./station_fronts_niagara.js';
import{westFront}from'./station_fronts_west.js';
import{milFront}from'./station_fronts_mil.js';
// The station buildings beside the GO platforms. Left to world.js they are small brick buildings like any other: a house with a
// pitched roof and a chimney at every stop. Where they stand: station_house_data.js.
// Looks follow photos on Wikimedia Commons (categories "<name> GO Station"); eaves, windows, doors and the way a roof slopes are estimates.
import*as THREE from 'three';import{Frame,STEEL,DARK,CONC,PALE,GREEN,WHITE,UV}from'./station_kit.js';import{eastFront}from'./station_fronts.js';import{northWestFront,elmFront}from'./station_fronts_north.js';import{kitFront}from'./station_fronts_kit.js';
const BROWN=[.30,.165,.105],GREY=[.40,.40,.39],BEIGE=[.62,.56,.44],METAL=[.17,.18,.19],GLASS=[.05,.075,.09],LIT=[.045,.041,.03];
/** wall, foot: colours; roof; band under the roof; glass: how much of a wall is window, from/to: its foot and head */
const FRAME=[.45,.46,.40],TEAL=[.05,.13,.125];
const RED=[.36,.13,.085],BUFF=[.50,.45,.36],SLATE=[.24,.24,.235];
import{barrieFront}from'./station_fronts_bar.js';
const LOOKS={
 // blank walls: a door just where it is asked for, and no windows. ribs: lines along sheet metal
 plain:{wall:WHITE,foot:CONC,roof:METAL,band:WHITE,glass:0,from:.5,to:2.7,blank:true},
 sheet:{wall:[.36,.375,.38],foot:CONC,base:.12,roof:METAL,band:METAL,glass:0,from:.5,to:2.6,blank:true,ribs:.3},
 pavilion:{wall:[.40,.50,.47],foot:CONC,roof:[.47,.49,.50],band:[.52,.54,.55],glass:.93,from:.35,to:9,deep:.75},
 lodge:{wall:RED,foot:BUFF,base:.9,roof:[.40,.42,.43],band:[.45,.47,.47],glass:.5,from:1.1,to:2.3},
 country:{wall:RED,foot:BUFF,base:1,roof:SLATE,band:BUFF,glass:.4,from:1.1,to:2.6},
 dark:{wall:METAL,foot:GREY,roof:METAL,band:METAL,glass:.92,from:.3,to:3,awning:true},
 block:{wall:BUFF,foot:GREY,roof:METAL,band:METAL,glass:0,from:1,to:1},
 brick:{wall:BROWN,foot:CONC,roof:METAL,band:METAL,glass:.55,from:.8,to:2.7},
 metal:{wall:METAL,foot:BROWN,roof:METAL,band:STEEL,glass:.6,from:2.9,to:4.6},
 white:{wall:WHITE,foot:CONC,roof:METAL,band:METAL,glass:.6,from:.5,to:2.7},
 pale:{wall:PALE,foot:GREY,roof:GREY,band:DARK,glass:.8,from:.5,to:4.6},
 vault:{wall:METAL,foot:CONC,roof:[.33,.325,.31],band:[.42,.41,.39],glass:.92,from:.4,to:2.5},
 lake:{wall:FRAME,foot:CONC,roof:[.085,.09,.09],band:FRAME,bar:FRAME,glass:.93,from:.45,to:2.15,clere:[2.3,2.72]},
 glazed:{wall:METAL,foot:CONC,roof:METAL,band:GREY,glass:.9,from:.5,to:3.1},
 modern:{wall:GREY,foot:CONC,roof:METAL,band:METAL,line:GREEN,glass:.85,from:.5,to:4.4},
 hipped:{wall:BROWN,foot:CONC,roof:BEIGE,band:[.25,.17,.11],glass:.5,from:.8,to:2.3},
 wedge:{wall:[.38,.276,.19],foot:CONC,roof:METAL,band:[.102,.092,.084],glass:.69,from:.4,to:2.72,ribs:.28}};
import{rhFront}from'./station_fronts_rh.js';
/** draw one, about (ox,oz). named: this stop's own signs can be put up */
export function house(B,h,ox,oz,named){
 // Houses are the last opaque geometry appended to this station.
 B.m.houseStart??={index:B.m.i.length,pos:B.m.p.length}
 barrieFront(B,h,ox,oz,Frame);
 const K=h.stop==='Whitby'?{...LOOKS.hipped,roof:[.48,.49,.475],band:[.48,.5,.49]}:h.stop==='Mimico'?{...LOOKS.hipped,band:WHITE,roof:[.71,.7,.62],glass:.77}:h.stop==='Danforth'&&h.look==='vault'?{...LOOKS.vault,roof:[.42,.335,.28],band:[.38,.31,.26]}:LOOKS[h.look],m=B.m,stair=h.stop==='Kipling'&&h.look==='plain';let P=h.p.map(([e,n])=>[e-ox,-n-oz]);
 let area=0;P.forEach((a,i)=>{const b=P[(i+1)%P.length];area+=a[0]*b[1]-b[0]*a[1]});if(area>0)P.reverse();   // now the outside is on the same hand along every wall
 if(rhFront(B,h,ox,oz,Frame))return;
 const eave=h.eave??h.h,U=h.stop!=='Long Branch'&&h.up&&P.map(([x,z])=>x*h.up[0]-z*h.up[1]),lo=U&&Math.min(...U),hi=U&&Math.max(...U),top=P.map((_,i)=>h.y+(U?eave+(h.h-eave)*(U[i]-lo)/(hi-lo):eave));
 const doors=(h.door??[]).map(([e,n])=>{let k=0,d=1e9;P.forEach((a,i)=>{const b=P[(i+1)%P.length],x=e-ox-a[0],z=-n-oz-a[1],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,(x*dx+z*dz)/(dx*dx+dz*dz))),q=Math.hypot(x-t*dx,z-t*dz);if(q<d&&Math.hypot(dx,dz)>3){d=q;k=i}});return k});
 // a pair of glass doors with a window beside them, a lamp, and the name straight on the wall over them
 const entry=(F,x,Z,l,y,head,roof)=>{const s=Math.max(2.1,Math.min(l-2.1,(x-F.ox)*F.ax+(Z-F.oz)*F.az)),q=(s0,s1,o,ya,yb,c,M=m)=>M.quad(F.P(s0,o,ya),F.P(s1,o,ya),F.P(s1,o,yb),F.P(s0,o,yb),c),bar=(c,yy,sw,sh)=>F.box(B.d,c,.06,yy,sw,sh,.08,STEEL);
  q(s-1.9,s+1.9,.03,y+.05,y+head,GLASS);q(s+.15,s+1.8,.04,y+.6,y+head-.15,LIT,B.lamps);for(const c of[-1.9,-.95,.03,1.9])bar(s+c,y+head/2,.08,head);bar(s,y+head,3.88,.08);bar(s,y+2.15,3.8,.07);for(const c of[-1.05,-.85])F.box(B.d,s+c,.13,y+1.1,.04,.5,.05,PALE);
  F.box(B.lamps,s,.2,y+head+.12,1.4,.05,.14,[1,.93,.74]);if(named&&roof-y>head+.95)F.sign(B.signs,s,.17,y+head+.6,3.2,.6,UV.name,1)};
 P.forEach((a,i)=>{
  const j=(i+1)%P.length,b=P[j],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)return;
  const F=new Frame(b[0]-a[0],b[1]-a[1],a[0],a[1]),at=(s,o,y)=>F.P(s,o,y),y1=top[i],y2=top[j],T=s=>y1+(y2-y1)*s/l;
  const wall=(s0,s1,o,ya,yb,yc,yd,c,M=m)=>M.quad(at(s0,o,ya),at(s1,o,yb),at(s1,o,yc),at(s0,o,yd),c);
  const z=h.y+(stair ? .58 : K.base??.35);wall(0,l,0,h.y-1.5,h.y-1.5,z,z,stair?[.22,.215,.20]:K.foot);
  // Kipling's white stair enclosure. Leave the entrance on the platform
  // end only. Estimated panel spacing, concrete sill and a metal drip edge.
  if(stair){
   const n=Math.max(l>1.2?2:1,Math.round(l/1.42)),w=l/n
   wall(0,l,0,z,z,z+.055,z+.055,SLATE)
   for(let k=0;k<n;k++){
    const a=k*w,b=(k+1)*w,end=k+1===n?l:b-.045
    wall(a,end,0,z+.055,z+.055,T(end),T(a),[.395,.415,.403])
    if(end<b-1e-6)wall(end,b,0,z+.055,z+.055,T(b),T(end),[.15,.16,.155])
   }
  }else wall(0,l,0,z,z,y2,y1,K.wall);
  // the edge of the roof stands a little proud of the wall
  const t=K.deep??(h.over?.18:.34);const lip=stair ? .06 : 0;
  wall(-.1,l+.1,.14,y1-t,y2-t,y2+.1-lip,y1+.1-lip,stair?[.32,.335,.33]:K.band);
  if(lip)wall(-.1,l+.1,.14,y1+.1-lip,y2+.1-lip,y2+.1,y1+.1,METAL);
  m.quad(at(-.1,0,y1-t),at(l+.1,0,y2-t),at(l+.1,.14,y2-t),at(-.1,.14,y1-t),K.band);m.quad(at(-.1,.14,y1+.1),at(l+.1,.14,y2+.1),at(l+.1,-.2,y2+.1),at(-.1,-.2,y1+.1),K.roof);
  if(K.line)wall(-.1,l+.1,.16,y1-t-.02,y2-t-.02,y2-t+.09,y1-t+.09,K.line);
  if(K.ribs)for(let y=z+K.ribs;y<Math.min(y1,y2)-t;y+=K.ribs)wall(0,l,.012,y,y,y+.07,y+.07,K.wall.map(v=>v*.72));
  if(K.blank){if(doors.includes(i))for(const[e,n]of h.door)entry(F,e-ox,-n-oz,l,h.y,h.to??K.to,y1);return}
  const door=doors.includes(i),head=Math.min(h.to??K.to,Math.min(y1,y2)-h.y-t-.15);if(l<1.6||head-K.from<.7||h.gable?.some(g=>Math.hypot(g[0][0]-ox-a[0],-g[0][1]-oz-a[1])<.2||Math.hypot(g[1][0]-ox-a[0],-g[1][1]-oz-a[1])<.2&&Math.hypot(g[0][0]-ox-b[0],-g[0][1]-oz-b[1])<.2))return;
  // windows in bays, the door in the middle one
  const n=Math.max(1,Math.round(l/3)),w=l/n,g=w*Math.min(.94,K.glass+.02),D=n>>1;
  for(let k=0;k<n;k++){const c=(k+.5)*w,out=door&&k===D,f=out?.06:K.from,s0=c-g/2,s1=c+g/2,lit=(k*7+i*3)%4===1;
   wall(s0,s1,.03,h.y+f,h.y+f,h.y+head,h.y+head,GLASS);if(lit&&!out)wall(s0+.1,s1-.1,.04,h.y+f+.1,h.y+f+.1,h.y+head-.12,h.y+head-.12,LIT,B.lamps);
   const bar=(s,y,sw,sh)=>F.box(B.d,s,.06,h.y+y,sw,sh,.08,K.bar??STEEL);for(const s of g>2.2?[s0,c,s1]:[s0,s1])bar(s,(f+head)/2,.07,head-f);for(const y of[f+.03,head])bar(c,y,g,.07);if(head>3.4)bar(c,2.4,g,.07);for(let y=4;y<head-.8;y+=1.6)bar(c,y,g,.07);
   // over the windows a second row: panes and louvres by turns, louvres over a door
   if(K.clere){const[f,t]=K.clere,L=out||k%2===0;wall(s0,s1,.03,h.y+f,h.y+f,h.y+t,h.y+t,L?METAL:GLASS);if(L)for(let y=f+.07;y<t;y+=.13)F.box(B.d,c,.06,h.y+y,g,.05,.07,K.wall)}
   if(out){bar(c,2.2,g,.09);for(const s of[-.12,.12])F.box(B.d,c+s,.13,h.y+1.1,.04,.5,.05,PALE);
    const y=Math.min(3,head+.05);if(K.awning){const s0=l*.1,s1=l*.9,q=[at(s0,1.7,h.y+2.6),at(s1,1.7,h.y+2.6),at(s1,.05,h.y+3.6),at(s0,.05,h.y+3.6)];m.quad(...q,K.band);m.quad(...q.reverse(),DARK);for(let i=0;i<=8;i++){const s=s0+(s1-s0)*i/8;B.d.quad(at(s-.05,1.72,h.y+2.63),at(s+.05,1.72,h.y+2.63),at(s+.05,.05,h.y+3.63),at(s-.05,.05,h.y+3.63),STEEL)}}
    else if(!h.over&&!h.tower)F.box(m,c,.75,h.y+y,Math.min(l,g+1.4),.16,1.5,K.band===GREY?DARK:K.band);F.box(B.lamps,c,.75,h.y+y-.1,1.2,.03,.16,[1,.93,.74]);
    if(named&&!h.tower&&T(c)-h.y>y+.2)F.sign(B.signs,c,1.53,h.y+y+.02,2.6,.49,UV.name,1)}}
 });
 if(h.vault){ // a shallow metal arch over the whole house, well past the walls
  let l=0,F=null,a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;P.forEach((a,i)=>{const b=P[(i+1)%P.length],q=Math.hypot(b[0]-a[0],b[1]-a[1]);if(q>l){l=q;F=new Frame(b[0]-a[0],b[1]-a[1])}});for(const[x,z]of P){const a=x*F.ax+z*F.az,b=-x*F.az+z*F.ax;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}
  const end=h.ends??1.6;a0-=end;a1+=end;b0-=h.vault;b1+=h.vault;const N=10,y0=h.y+eave-.15,r=h.y+h.h-y0,at=i=>[b0+(b1-b0)*i/N,y0+r*Math.sin(Math.PI*i/N)];
  for(let i=0;i<N;i++){const[p,y]=at(i),[q,z]=at(i+1),T=[F.P(a0,p,y+.12),F.P(a0,q,z+.12),F.P(a1,q,z+.12),F.P(a1,p,y+.12)],U=[F.P(a0,p,y),F.P(a1,p,y),F.P(a1,q,z),F.P(a0,q,z)];m.quad(...T,K.roof);m.quad(...U,K.band);
   for(let s=a0+1;s<a1;s+=h.tower?.6:2.4){const S=[F.P(s,p,y+.16),F.P(s,q,z+.16),F.P(s+.07,q,z+.16),F.P(s+.07,p,y+.16)];B.d.quad(...S,h.tower?METAL:K.band)}
   for(const[s,o]of[[a0,1],[a1,-1]]){const E=[F.P(s,p,y-.1),F.P(s,q,z-.1),F.P(s,q,z+.16),F.P(s,p,y+.16)],e=s+o*end,G=[F.P(e,p,Math.min(y,y0)),F.P(e,q,y0),F.P(e,q,z),F.P(e,p,y+.001)];for(const Q of[E,G]){m.quad(...Q,K.band);m.quad(...Q.slice().reverse(),K.band)}}}
  for(const b of[b0,b1])F.box(m,(a0+a1)/2,b,y0+.06,a1-a0,.18,.08,K.band)}
 if(h.tower){ // Rouge Hill: a tower through the arched roof, its own roof sweeping up from the low corner to the high one, and sloping glass at its foot
  const[lo,hi]=h.tower,F=new Frame(hi[0]-lo[0],lo[1]-hi[1],lo[0]-ox,-lo[1]-oz),W=Math.hypot(hi[0]-lo[0],hi[1]-lo[1]),D=-h.deep,Y=v=>h.y+v,N=8;   // +b looks to the tracks
  const put=(M,q,a,b,u,c)=>{const p=q.map(v=>F.P(...v)),e=[0,1,2].map(i=>p[1][i]-p[0][i]),f=[0,1,2].map(i=>p[2][i]-p[0][i]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],o=F.P(0,0,0),w=F.P(a,b,u);if(n.reduce((s,v,i)=>s+v*(w[i]-o[i]),0)<0)p.reverse();M.quad(...p,c)};
  const foot=2.95,low=3.95,rise=h.high-low,curve=s=>low+rise*Math.sin(Math.PI/2*Math.max(-.12,Math.min(1,s/W)));
  for(let i=0;i<N;i++){const s=W*i/N,t=W*(i+1)/N;for(const[o,b]of[[.12,1],[D-.12,-1]])put(m,[[s,o,Y(foot)],[t,o,Y(foot)],[t,o,Y(curve(t))],[s,o,Y(curve(s))]],0,b,0,TEAL)}
  for(const[o,b]of[[.16,1],[D-.16,-1]]){for(const s of[.06,W-.06])F.box(B.d,s,o,Y((foot+curve(s))/2),.14,curve(s)-foot,.08,FRAME);F.box(B.d,W/2,o,Y(foot+.06),W,.16,.1,FRAME);F.box(B.d,W*.62,o,Y(low+.12),W*.72,.06,.06,FRAME)}
  // the high end: ribbed metal, a strip of glass, louvres; the low end is a small dark wall
  const across=(s,a,y0,y1,c,b0=D-.12,b1=.12)=>put(m,[[s,b0,Y(y0)],[s,b1,Y(y0)],[s,b1,Y(y1)],[s,b0,Y(y1)]],a,0,0,c),H=h.high,bars=(s,y,t)=>F.box(B.d,s,D/2,Y(y),.07,t,-D,FRAME);
  across(W,1,foot,H,FRAME);across(W+.02,1,foot+.1,H-.98,METAL,D+.1,-.1);across(W+.02,1,H-.88,H-.42,TEAL,D+.1,-.1);across(W+.02,1,H-.34,H-.1,METAL,D+.1,-.1);across(0,-1,foot,low,METAL);
  for(let b=D+.25;b<-.15;b+=.26)F.box(B.d,W+.04,b,Y((foot+H-.88)/2),.05,H-1.1-foot,.07,FRAME);for(const y of[.28,.18])bars(W+.05,H-y,.04);F.box(B.d,W+.05,D/2,Y(H-.65),.06,.46,.06,FRAME);
  // the roof over it
  const a0=-.4,a1=W+.5,b0=D-.5,b1=.5;for(let i=0;i<N+2;i++){const s=a0+(a1-a0)*i/(N+2),t=a0+(a1-a0)*(i+1)/(N+2),y=Y(curve(s)),z=Y(curve(t));
   put(m,[[s,b0,y+.14],[t,b0,z+.14],[t,b1,z+.14],[s,b1,y+.14]],0,0,1,K.roof);put(m,[[s,b0,y],[t,b0,z],[t,b1,z],[s,b1,y]],0,0,-1,FRAME);for(const[b,d]of[[b0,-1],[b1,1]])put(m,[[s,b,y-.06],[t,b,z-.06],[t,b,z+.16],[s,b,y+.16]],0,d,0,FRAME)}
  for(let b=b0+.4;b<b1;b+=.45)for(let i=0;i<N+2;i++){const s=a0+(a1-a0)*i/(N+2),t=a0+(a1-a0)*(i+1)/(N+2);put(B.d,[[s,b,Y(curve(s))+.17],[t,b,Y(curve(t))+.17],[t,b+.07,Y(curve(t))+.17],[s,b+.07,Y(curve(s))+.17]],0,0,1,METAL)}
  for(const[s,a]of[[a0,-1],[a1,1]])across(s,a,curve(s)-.06,curve(s)+.16,FRAME,b0,b1);
  // GO in white on the glass: a G and an O made of parts of a disc
  const part=(c,y,u,v,r=.52)=>{const n=6;for(let i=0;i<n;i+=2){const p=k=>{const a=u+(v-u)*k/n;return[c+r*Math.cos(a),.2,Y(y+r*Math.sin(a))]};put(B.lamps,[[c,.2,Y(y)],p(i),p(i+1),p(i+2)],0,1,0,[.86,.88,.86])}},gx=W*.62,gy=foot+.98,q=Math.PI/2;   // seen from the tracks, along runs to the right
  part(gx-.60,gy,q,3*q);part(gx-.54,gy,3*q,4*q);part(gx+.54,gy+.03,0,2*q);part(gx+.54,gy-.03,2*q,4*q);
  // glass over the stairs, leaning out from the tower's foot
  const g0=.15,g1=W-.15,out=.7;put(m,[[g0,.1,Y(foot)],[g1,.1,Y(foot)],[g1,out,Y(.6)],[g0,out,Y(.6)]],0,1,1,[.20,.24,.235]);for(const[s,a]of[[g0,-1],[g1,1]])put(m,[[s,.08,Y(foot)],[s,out,Y(.6)],[s,(out+.08)/2,Y(.6)],[s,.08,Y(.6)]],a,0,0,GLASS);
  F.box(m,W/2,out/2+.03,Y(.05),W-.1,1.14,out+.06,CONC);for(const s of[g0,W/2,g1])for(const o of[0])put(B.d,[[s-.05,.14,Y(foot)],[s+.05,.14,Y(foot)],[s+.05,out+.04,Y(.6)],[s-.05,out+.04,Y(.6)]],0,1,1,FRAME)}
 if(h.over){ // a hipped roof over the main part, `over`; what sticks out of it is flat
  const O=h.over.map(([e,n])=>[e-ox,-n-oz]);let l=0,F=null;O.forEach((a,i)=>{const b=O[(i+1)%O.length],q=Math.hypot(b[0]-a[0],b[1]-a[1]);if(q>l){l=q;F=new Frame(b[0]-a[0],b[1]-a[1])}});
  let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const[x,z]of O){const a=x*F.ax+z*F.az,b=-x*F.az+z*F.ax;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}
  if(b1-b0>a1-a0){F=new Frame(-F.az,F.ax);[a0,a1,b0,b1]=[b0,b1,-a1,-a0]}
  const w=h.out??.6;a0-=w;a1+=w;b0-=h.gable?.8:w;b1+=h.gable?.8:w;const y=h.y+eave+.1,r=h.y+h.h,c=(b0+b1)/2,e=(b1-b0)/2,up=(...q)=>{const[A,Z,C]=q,nx=(Z[2]-A[2])*(C[0]-A[0])-(Z[0]-A[0])*(C[2]-A[2]);m.quad(...(nx>0?q:q.reverse()),K.roof)};
  const V=(a,b,Y)=>F.P(a,b,Y)
  if(h.stop==='Mimico'){
    // The 2008 street view shows a pale gable inset into the white-edged
    // flat roof. Estimate the setbacks, retaining the mapped footprint.
    const l=a0+2.1,u=a1-2.1,d=e*.59
    for(const side of [-1,1]){
      up(V(l,c+side*d,y),V(u,c+side*d,y),V(u,c,r),V(l,c,r))
      const a=side<0?l:u
      m.quad(V(a,c+side*d,y),V(a,c-side*d,y),V(a,c-side*.012,r),V(a,c+side*.012,r),K.roof)
    }
  }else{
  up(V(a0,b0,y),V(a1,b0,y),V(a1-e,c,r),V(a0+e,c,r));up(V(a1,b1,y),V(a0,b1,y),V(a0+e,c,r),V(a1-e,c,r));up(V(a0,b0,y),V(a0,b1,y),V(a0+e,c,r-.001),V(a0+e,c,r));up(V(a1,b1,y),V(a1,b0,y),V(a1-e,c,r),V(a1-e,c,r-.001));
  }
  F.box(m,(a0+a1)/2,(b0+b1)/2,y-.07,a1-a0,.12,b1-b0,K.band)
  // gables on the long sides: a brick front with an arched window, and a small roof that runs back into the big one
  for(const[p,q]of h.gable??[]){const G0=[p[0]-ox,-p[1]-oz],G1=[q[0]-ox,-q[1]-oz],W=Math.hypot(G1[0]-G0[0],G1[1]-G0[1]),cx=(a0+a1)/2,cb=(b0+b1)/2,M=F.W(cx,cb),X=(G0[0]+G1[0])/2,Z=(G0[1]+G1[1])/2;
   let g=new Frame(G1[0]-G0[0],G1[1]-G0[1],X,Z);const inn=(M[0]-X)*-g.az+(M[1]-Z)*g.ax;if(inn>0)g=new Frame(G0[0]-G1[0],G0[1]-G1[1],X,Z);   // +b looks out
   const Y=h.y+eave,k=h.h-eave-.25,H=W/2,P=(s,o,y)=>g.P(s,o,y),D=-Math.abs(inn),o=.12;
   m.quad(P(-H,o,h.y+1),P(H,o,h.y+1),P(H,o,Y),P(-H,o,Y),K.wall);m.quad(P(-H,o,Y),P(H,o,Y),P(0,o,Y+k),P(0,o,Y+k),K.wall);m.quad(P(-H,o,h.y-1.5),P(H,o,h.y-1.5),P(H,o,h.y+1),P(-H,o,h.y+1),K.foot);
   for(const s of[-1,1]){const e=H+.5,ey=Y-k*.5/H,R=[P(s*e,.9,ey),P(0,.9,Y+k+.12),P(0,D,Y+k+.12),P(s*e,D,ey)];m.quad(...(s<0?R:R.slice().reverse()),K.roof);m.quad(...(s<0?R.slice().reverse():R),K.band);
    const T=[P(s*e,.92,ey-.22),P(0,.92,Y+k-.1),P(0,.92,Y+k+.14),P(s*e,.92,ey+.02)];m.quad(...(s<0?T:T.slice().reverse()),K.band);m.quad(P(s*H-.2,o+.03,h.y+1),P(s*H+.2,o+.03,h.y+1),P(s*H+.2,o+.03,Y),P(s*H-.2,o+.03,Y),K.band)}
   const arch=(r,y0,yc,d,c)=>{m.quad(P(-r,d,y0),P(r,d,y0),P(r,d,yc),P(-r,d,yc),c);for(let i=0;i<8;i++){const a=Math.PI*i/8,b=Math.PI*(i+1)/8;m.quad(P(0,d,yc),P(r*Math.cos(a),d,yc+r*Math.sin(a)),P(r*Math.cos(b),d,yc+r*Math.sin(b)),P(r*Math.cos(b)/2,d,yc+r*Math.sin(b)/2),c)}};
   arch(1.55,h.y+1,h.y+3,o+.02,K.band);arch(1.2,h.y+1.1,h.y+3,o+.04,GLASS);
   for(const s of[-.4,.4])g.box(B.d,s,o+.05,h.y+2.6,.06,3,.05,DARK);for(const y of[1.9,3])g.box(B.d,0,o+.05,h.y+y,2.4,.06,.05,DARK)}}
 const o=P.map((q,i)=>m.v(q[0],top[i]+.08,q[1],0,1,0,K.roof));for(const[a,b,c]of THREE.ShapeUtils.triangulateShape(P.map(q=>new THREE.Vector2(q[0],-q[1])),[]))m.i.push(o[a],o[b],o[c]);
 // Long Branch. The high entrance wing steps up from a separate low
 // roof. Its pitch and clerestory spacing are estimated from the street.
 if(h.stop==='Long Branch'){
   const y=h.y+h.eave+.08
   const wing=[10,11,0,1].map((i,k)=>[h.p[i][0]-ox,k===0||k===3?h.y+h.h:y+.23,-h.p[i][1]-oz])
   let badge=false
   const Q=wing.slice()
   if((Q[1][0]-Q[0][0])*(Q[2][2]-Q[0][2])>(Q[2][0]-Q[0][0])*(Q[1][2]-Q[0][2]))Q.reverse()
   m.quad(...Q,K.roof)
   for(let i=0;i<4;i++){
     const a=Q[i],b=Q[(i+1)%4],L=Math.hypot(b[0]-a[0],b[2]-a[2])
     const F=new Frame(b[0]-a[0],b[2]-a[2],a[0],a[2])
     const t=u=>a[1]+(b[1]-a[1])*u/L
     const strip=(l,r,base,lip,c,v)=>m.quad(F.P(l,v,base??t(l)-.21),F.P(r,v,base??t(r)-.21),F.P(r,v,t(r)-lip),F.P(l,v,t(l)-lip),c)
     strip(0,L,y,.15,K.wall,0)
     strip(-.04,L+.04,null,0,K.band,.06)
     if(Math.abs(a[1]-b[1])>1)for(let l=.42;l<L-1.27;l+=1.24){
       if(Math.min(t(l),t(l+1.15))<y+.67)continue
       const entry=a===wing[0]||b===wing[0]
       if(entry&&Math.max(t(l),t(l+1.15))>h.y+5.65){
         if(!badge&&Math.min(t(l),t(l+1.15))>h.y+5.65){badge=true;F.sign(B.signs,l+.575,.05,y+1.03,.88,.88,UV.badge,1)}
       }else strip(l,l+1.15,y+.12,.26,GLASS,.025)
     }
   }
 }
 eastFront(B,h,ox,oz,Frame);northWestFront(B,h,ox,oz,Frame);elmFront(B,h,ox,oz,Frame);kitFront(B,h,ox,oz,Frame);milFront(B,h,ox,oz,Frame);westFront(B,h,ox,oz,Frame);niagaraFront(B,h,ox,oz,Frame);
}
