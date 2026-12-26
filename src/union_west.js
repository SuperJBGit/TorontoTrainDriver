// West of Union, north of the tracks: the SkyWalk's glass hall over its brick base, and the Convention Centre's north building.
// Outlines and heights are the city's, cut clear of tracks and platforms; looks from photos on Commons ("Union Station Toronto 2013
// northerly platform changes-a84", "Union Station Toronto 14", "CN Tower Roundhouse Park Toronto"). Windows, roof plant and posts are estimates.
import{ShapeUtils,Vector2}from'three';import{CON,GALV,beam,column}from'./bridge_kit.js';
const BASE=[[-266.0,-44.0],[-190.3,-21.0],[-151.2,-5.8],[-150.3,-6.1],[-149.4,-8.3],[-148.9,-8.5],[-129.7,-2.7],[-129.4,-2.1],[-130.3,1.1],[-128.8,2.6],[-132.2,13.9],[-132.8,14.2],[-271.0,-27.7],[-271.3,-28.3],[-266.6,-43.6]];
const OVER=[[-182.9,-18.8],[-149.4,-8.4],[-150.3,-6.2],[-151.2,-5.8],[-183.1,-18.2]];   // above the end of a platform
const LOW=[[-600.7,-86.5],[-602.4,-87.2],[-601.5,-90.4],[-599.1,-91.8],[-583.3,-143.0],[-579.1,-145.3],[-574.4,-143.9],[-572.2,-139.8],[-577.1,-123.2],[-573.2,-126.5],[-561.0,-122.9],[-554.9,-142.6],[-488.3,-121.9],[-342.5,-78.2],[-334.0,-62.4],[-350.7,-53.2],[-357.8,-29.2],[-379.1,-17.6],[-380.1,-15.0],[-396.2,-19.7],[-400.6,-5.7],[-419.3,-11.1],[-418.7,-14.0],[-432.1,-17.9],[-433.3,-15.1],[-513.4,-38.3],[-509.6,-52.5],[-523.0,-56.4],[-527.3,-42.4],[-546.0,-47.8],[-545.2,-51.7],[-563.8,-57.2],[-563.8,-57.6],[-560.3,-60.3],[-558.4,-66.6],[-560.4,-67.2],[-562.8,-59.0],[-567.5,-56.4],[-605.8,-67.9]];
const HIGH=[[-346.2,-85.2],[-342.9,-78.4],[-387.9,-91.5],[-488.4,-121.9],[-555.1,-143.0],[-554.1,-145.4]];   // above a track
const BRICK=[.40,.33,.27],WHITE=[.78,.79,.78],WALL=[.54,.52,.48],ROOF=[.47,.47,.45],SEAM=[.42,.40,.37],DARK=[.10,.13,.15],SKY=[.50,.60,.64],PANE=[.30,.38,.41];
/** outlines that trackside things keep out of */
export const WEST=[BASE,LOW,HIGH];
/** the hall: from A along U, its far side to the left of it; radius and springing height as the SkyWalk's */
const A=[-266.5,-44.1],U=[.9571,.2897],LEN=145,R=5.1,MID=9.6,FLOOR=10.3,SPRING=14;
/** the map draws the hall as a block of 34 m */
const GONE=[[-205.8,-16.9],[-154.3,12.1]];
export const hallGone=(e,n)=>GONE.some(g=>Math.hypot(e-g[0],n-g[1])<1.5);
export function unionWest(O,[ox,oz]){
  if(ox!==-500||oz!==500)return;
  const at=(e,n,y)=>[e-ox,y,-n-oz],P=(a,b,y)=>at(A[0]+U[0]*a-U[1]*b,A[1]+U[1]*a+U[0]*b,y);
  const face=(a,b,c,d,v,col,M=O.S)=>{const g=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],h=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];(g[1]*h[2]-g[2]*h[1])*v[0]+(g[2]*h[0]-g[0]*h[2])*v[1]+(g[0]*h[1]-g[1]*h[0])*v[2]<0?M.quad(d,c,b,a,col):M.quad(a,b,c,d,col)};
  /** an outline (anticlockwise) pulled up from y0 to y1 */
  const block=(p,y0,y1,wall,roof,under)=>{p.forEach((a,i)=>{const b=p[(i+1)%p.length];O.S.quad(at(...a,y0),at(...b,y0),at(...b,y1),at(...a,y1),wall)});
    const v=p.map(q=>new Vector2(...q));for(const[i,j,k]of ShapeUtils.triangulateShape(v,[])){const[a,b,c]=[p[i],p[j],p[k]];O.S.quad(at(...a,y1),at(...b,y1),at(...c,y1),at(...c,y1),roof);if(under)O.S.quad(at(...c,y0),at(...b,y0),at(...a,y0),at(...a,y0),under)}};
  /** along the walls of an outline: f(point on the wall at t metres and height y, out metres off it; length) */
  const walls=(p,min,f)=>p.forEach((a,i)=>{const b=p[(i+1)%p.length],e=b[0]-a[0],n=b[1]-a[1],l=Math.hypot(e,n);if(l>=min)f((t,y,o=0)=>at(a[0]+e/l*t+n/l*o,a[1]+n/l*t-e/l*o,y),l)});
  // the brick base, the gallery with its white posts above the tracks, the wall behind it
  block(BASE,2,FLOOR,BRICK,ROOF);block(OVER,8.9,FLOOR,BRICK,ROOF,CON);
  walls(BASE,30,(q,l)=>{beam(O.S,q(0,FLOOR,.1),q(l,FLOOR,.1),.3,.35,WHITE);for(let t=4;t<l;t+=8)O.D.quad(q(t-.12,3,.03),q(t+.12,3,.03),q(t+.12,FLOOR-.2,.03),q(t-.12,FLOOR-.2,.03),SEAM)});
  const n=Math.round((LEN-5)/5);for(let i=0;i<=n;i++){const a=1+i*(LEN-5)/n;beam(O.S,P(a,1,FLOOR),P(a,1,FLOOR+2.6),.3,.3,WHITE);beam(O.D,P(a,1,FLOOR+2.6),P(a,MID-R,FLOOR+2.6),.2,.25,WHITE)}
  beam(O.S,P(.8,1,FLOOR+2.7),P(LEN-3.8,1,FLOOR+2.7),.4,.4,WHITE);beam(O.D,P(1,1,FLOOR+1.1),P(LEN-4,1,FLOOR+1.1),.06,.06,GALV);
  // the vault, on past the base's west end to meet the SkyWalk
  const a0=-11.2,a1=LEN-3,N=10,ring=(a,i,k=1)=>P(a,MID-Math.cos(Math.PI*i/N)*R*k,SPRING+Math.sin(Math.PI*i/N)*R*k*.95),S=(q,w)=>[q[0]-w[0],q[1]-w[1],q[2]-w[2]];
  for(const s of[1,-1]){const b=MID+s*R;face(P(a0,b,FLOOR),P(a1,b,FLOOR),P(a1,b,SPRING),P(a0,b,SPRING),S(P(0,s,0),P(0,0,0)),WALL);beam(O.S,P(a0,b,SPRING),P(a1,b,SPRING),.22,.22,WHITE);
    face(P(a0+1,b+s*.03,FLOOR+1.2),P(a1-1,b+s*.03,FLOOR+1.2),P(a1-1,b+s*.03,SPRING-.6),P(a0+1,b+s*.03,SPRING-.6),S(P(0,s,0),P(0,0,0)),PANE)}
  for(let i=0;i<N;i++){const m=ring(a0,i+.5),c=P(a0,MID,SPRING);face(ring(a0,i),ring(a1,i),ring(a1,i+1),ring(a0,i+1),S(m,c),i%3===1?[.42,.52,.57]:SKY)}
  const k=Math.round((a1-a0)/3.2);for(let j=0;j<=k;j++)for(let i=0;i<N;i++)beam(O.S,ring(a0+(a1-a0)*j/k,i,1.02),ring(a0+(a1-a0)*j/k,i+1,1.02),.16,.16,WHITE);for(const i of[2,5,8])beam(O.D,ring(a0,i,1.02),ring(a1,i,1.02),.1,.1,WHITE);
  for(const[a,s]of[[a0,-1],[a1,1]]){const v=S(P(s,0,0),P(0,0,0));for(let i=0;i<N/2;i++)face(ring(a,i),ring(a,i+1),ring(a,N-i-1),ring(a,N-i),v,PANE);face(P(a,MID-R,FLOOR),P(a,MID+R,FLOOR),P(a,MID+R,SPRING),P(a,MID-R,SPRING),v,WALL)}
  face(P(a0,MID-R,FLOOR),P(0,MID-R,FLOOR),P(0,MID+R,FLOOR),P(a0,MID+R,FLOOR),[0,-1,0],CON);for(const b of[MID-R+.6,MID+R-.6]){const x=P(a0+.8,b,0);column(O.S,x[0],x[2],2,FLOOR,.35,.35,CON,8)}
  // the Convention Centre: ribbed concrete, a strip of windows high up, plant on a flat roof
  const Y0=3,Y1=17.9,CUT=12.9;block(LOW,Y0,Y1,WALL,ROOF);block(HIGH,CUT,Y1,WALL,ROOF,CON);
  for(const p of[LOW,HIGH])walls(p,12,(q,l)=>{const h=p===HIGH?CUT:6;beam(O.S,q(0,Y1,.05),q(l,Y1,.05),.4,.5,SEAM);for(let t=4.5;t<l-1;t+=9)beam(O.D,q(t,h,.15),q(t,Y1-.3,.15),.5,.35,SEAM);O.S.quad(q(1,14.2,.04),q(l-1,14.2,.04),q(l-1,15.9,.04),q(1,15.9,.04),DARK)});
  for(const[e,m,w,d,h]of[[-570,-95,14,9,3],[-530,-90,22,8,2.6],[-495,-75,10,10,3.4],[-470,-95,26,7,2.4],[-440,-60,12,12,3],[-415,-75,20,8,2.6],[-385,-55,9,9,3.6],[-450,-35,30,5,2]]){const x=at(e,m,0);O.S.box(x[0],Y1+h/2,x[2],w,h,d,[.56,.57,.56],.294)}}
