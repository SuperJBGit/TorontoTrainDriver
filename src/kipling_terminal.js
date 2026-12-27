// Kipling: the bus terminal beside the Milton line and the footbridge from it to the GO platform. On the map they are three outlines
// with a height each, which world.js would draw as a factory and two blocks of flats. Where they stand is from the map; the heights
// of floor, roofs and stairs are estimates from photos on Commons ("Etobicoke ON -GO-Transit-Station 2022-06-13", 3, 12 and 17).
import{Frame,DARK,CONC,PALE,WHITE,LAMP,STEEL}from'./station_kit.js';
const MESH=[.25,.27,.285],SEE=[.13,.16,.175],RIB=[.40,.415,.42],UNDER=[.21,.22,.225],PANE=[.06,.16,.17],LIT=[.045,.041,.03],BLUE=[.03,.12,.42];
/** metres east and north. O: a point of the bridge's middle line, D: its way to the platform; along it: the terminal hall's wall, the tower */
const O=[-12681.3,-1010.3],D=[.755,-.656],HALL=-16.5,TOWER=30.8,ALONG=[.654,.7565];
const on=t=>[O[0]+D[0]*t,O[1]+D[1]*t],C=on(TOWER);
/** heights: road of the terminal, its roof, underside and top of the bridge, top of the halls on the roof */
const Y={road:47.6,roof:55.7,under:55.4,bridge:59.9,hall:61.9};
/** middles of the map's outlines that are drawn here instead */
const GONE=[[-12672,-1019],[-12702,-1003],[-12697,-997],[-12715,-978]];
export const kiplingGone=(e,n)=>GONE.some(c=>Math.hypot(c[0]-e,c[1]-n)<3);
/** the tower and its stairs on the platform, metres along it (to the north-east) and across: the city's outline, 37.5 m by 3.4 */
const FOOT={a0:-6.6,a1:30.9,b:1.65};
export const kiplingFoot=(e,n)=>Math.hypot(C[0]-e,C[1]-n)>250?[]:[{p:[[FOOT.a0,-FOOT.b],[FOOT.a1,-FOOT.b],[FOOT.a1,FOOT.b],[FOOT.a0,FOOT.b]].map(([a,b])=>[C[0]+a*ALONG[0]+b*ALONG[1],C[1]+a*ALONG[1]-b*ALONG[0]])}];
const frame=(ctx,p,d)=>new Frame(d[0],-d[1],p[0]-ctx.ox,-p[1]-ctx.oz);

export function kipling(B,ctx){terminal(B,ctx);bridge(B,ctx);tower(B,ctx)}

/** a long roof with round ends on columns, open all round; glazed waiting hall in the middle, buses at the kerb */
function terminal(B,ctx){
  const A=[-12661.2,-954.9],Z=[-12743,-1050.7],l=Math.hypot(Z[0]-A[0],Z[1]-A[1]),R=18.1;
  const F=frame(ctx,[(A[0]+Z[0])/2,(A[1]+Z[1])/2],[(Z[0]-A[0])/l,(Z[1]-A[1])/l]),h=l/2,N=10,m=B.m;
  // the outline at a distance r from the middle line, one way round
  const ring=r=>{const q=[];for(const s of[1,-1])for(let i=0;i<=N;i++){const t=Math.PI*(i/N-.5);q.push([s*(h+r*Math.cos(t)),s*r*Math.sin(t)])}return q};
  const band=(r0,y0,r1,y1,c)=>{const p=ring(r0),q=ring(r1);p.forEach((a,i)=>{const j=(i+1)%p.length;m.quad(F.P(...p[j],y0),F.P(...a,y0),F.P(...q[i],y1),F.P(...q[j],y1),c)})};
  const flat=(r,y,c,up)=>{const p=ring(r),n=p.length;for(let i=0;i<n/2-1;i++){const q=[p[i],p[i+1],p[n-2-i],p[n-1-i]];if(up)q.reverse();const g=q.map(v=>F.P(...v,y));m.quad(...g,c)}};
  // ring() goes round so that bands rising from r0 to r1 face outwards; checked by tools/test_kipbridge.mjs
  band(R+2,Y.road-2.6,R+2,Y.road,CONC);
  // The long fluorescent strips cover the whole bus loop. Keep the
  // fascia and top surface outside this range, even near the fixtures.
  const road=m.p.length/3
  flat(R+2,Y.road,[.19,.19,.185],true);
  const roadEnd=m.p.length/3
  flat(R,Y.roof,[.47,.48,.48],true);band(R,Y.roof-.42,R,Y.roof,PALE);
  const ceiling=m.p.length/3,details=B.d.p.length/3
  band(R-6,Y.roof-1.5,R,Y.roof-.42,[.36,.375,.385]);flat(R-6,Y.roof-1.5,[.27,.28,.285],false);
  const high=Y.roof-1.5-Y.road,mid=Y.road+high/2;
  for(let a=-h+4;a<=h-3;a+=11.6)for(const s of[-1,1]){F.box(m,a,s*10,mid,.42,high,.42,PALE);F.box(B.lamps,a+5.8,s*11,Y.roof-1.54,5,.04,.2,LAMP)}
  // the hall
  const w=4.4,g=44;F.box(m,0,0,mid,2*g,high,2*w,SEE);for(const s of[-1,1]){F.box(m,0,s*(w+.03),Y.road+.3,2*g,.6,.1,CONC);F.box(m,0,s*(w+.03),Y.road+3.3,2*g,.35,.12,PALE);
    for(let a=-g;a<=g+.1;a+=4)F.box(B.d,a,s*(w+.04),mid,.12,high,.1,PALE);for(let a=-g+2,i=0;a<g;a+=4,i++)if(i%3!==1)F.box(B.lamps,a,s*(w+.045),Y.road+1.85,3.7,2.3,.03,LIT);F.box(m,0,s*7.6,Y.road+.09,2*g+6,.18,5.6,CONC)}
  // buses: red and white, and blue and white
  const at=[[-46,1],[-29,1],[2,1],[20,1],[41,1],[-38,-1],[-8,-1],[12,-1],[33,-1]];at.forEach(([a,s],i)=>bus(B,F,a,s*13.2,Y.road,s,i%3===1?BLUE:[.55,.03,.03]))
  ;(m.covered??=[]).push([road,roadEnd],[ceiling,m.p.length/3])
  ;(B.d.covered??=[]).push([details,B.d.p.length/3])
}
function bus(B,F,a,b,y,s,c){const m=B.m,L=12.2,W=2.55;F.box(m,a,b,y+.85,L,1,W,c);F.box(m,a,b,y+1.95,L-.04,1.2,W-.04,[.03,.04,.045]);F.box(m,a,b,y+2.8,L,.5,W,WHITE);F.box(m,a-1,b,y+3.15,L*.6,.25,W*.7,WHITE);
  for(const t of[-1,1]){F.box(B.d,a+s*L/2+s*.01,b+t*.95,y+.8,.05,.18,.3,LAMP);for(const u of[-3.6,3])F.box(B.d,a+u,b+t*(W/2-.12),y+.48,.95,.95,.3,[.02,.02,.02]);for(let u=-L/2+1.5;u<L/2-1;u+=1.7)F.box(B.d,a+u,b+t*W/2,y+1.95,.1,1.2,.03,[.09,.09,.09])}}

/** walls of grey mesh with the glass showing through as a darker band */
function clad(B,F,a0,a1,w,y0,y1,ends){const m=B.m,L=a1-a0,c=(a0+a1)/2,H=y1-y0;F.box(m,c,0,(y0+y1)/2,L,H,w,MESH);F.box(m,c,0,y1+.08,L+.2,.22,w+.24,RIB);
  const k=Math.max(1,Math.round(L/1.3));for(const s of[-1,1]){F.box(m,c,s*w/2,y0+H*.54,L-.3,H*.5,.05,SEE);F.box(m,c,s*w/2,y0+.12,L,.24,.1,STEEL);for(let i=0;i<=k;i++)F.box(B.d,a0+L*i/k,s*(w/2+.03),(y0+y1)/2,.07,H,.07,RIB)}
  if(ends)for(const s of[-1,1]){const n=Math.round(w/1.3);F.box(m,c+s*L/2,0,y0+H*.54,.05,H*.5,w-.4,SEE);for(let i=0;i<=n;i++)F.box(B.d,c+s*(L/2+.03),-w/2+w*i/n,(y0+y1)/2,.07,H,.07,RIB)}}
function bridge(B,ctx){const F=frame(ctx,O,D);
  clad(B,F,HALL-1,TOWER-1.45,5.4,Y.under,Y.bridge,false);clad(B,F,TOWER-6.4,TOWER-1.5,6.1,Y.under-.35,Y.bridge+.6,true);
  F.down(B.m,HALL,TOWER-1.5,-2.7,2.7,Y.under-.02,UNDER);F.down(B.m,TOWER-6.4,TOWER-1.5,-3.05,3.05,Y.under-.37,UNDER);
  // the two halls that stand up through the terminal's roof; the second reaches past its edge and so goes down to the road
  for(const[e,n,L,W,y]of[[-12695,-993.2,19.4,11.6,Y.roof-.3],[-12714.9,-977.5,19.8,6.4,Y.road-.3]])clad(B,frame(ctx,[e,n],[.65,.76]),-L/2,L/2,W,y,Y.hall,true)}

/** white stair tower: windows up its south-west end, and a slanting tube down along the platform to the door */
function tower(B,ctx){const F=frame(ctx,C,ALONG),m=B.m,pf=ctx.pfs.find(p=>Math.hypot(p.cx+ctx.ox-C[0],-(p.cz+ctx.oz)-C[1])<200)??ctx.pfs[0],w=FOOT.b;
  const ground=(a,b)=>{const[x,z]=F.W(a,b);return pf.top+(x-pf.cx)*pf.gr[0]-(z-pf.cz)*pf.gr[1]},y0=ground(0,0),top=Y.bridge+1.5,a0=FOOT.a0,a1=7.5,ac=(a0+a1)/2;
  F.box(m,ac,0,(y0-.6+top)/2,a1-a0,top-y0+.6,2*w,WHITE);F.box(m,ac,0,top+.06,a1-a0+.24,.18,2*w+.24,PALE);
  const n=5,step=(top-y0-1.6)/n;for(let i=0;i<n;i++){const y=y0+1.1+step*(i+.5);F.box(m,a0,.1,y,.06,step-.45,1.7,PANE);F.box(B.d,a0-.03,.1,y,.04,.06,1.7,PALE);if(i%2)F.box(B.lamps,a0-.035,.1,y-.5,.02,step-1.6,1.5,LIT)}
  for(let y=y0+2.4;y<top-.5;y+=2.4)for(const s of[-1,1])F.box(B.d,ac,s*w,y,a1-a0,.04,.03,[.62,.63,.63]);
  // the tube: floor from the bridge's down to the platform, 3.6 m of headroom and walls
  const e=23.5,yb=ground(e,0),lo=[Y.under+.4,yb-.3],hi=[top-.9,yb+3.3],c=w-.05;
  for(const s of[-1,1]){const q=[F.P(a1,s*c,lo[0]),F.P(e,s*c,lo[1]),F.P(e,s*c,hi[1]),F.P(a1,s*c,hi[0])];m.quad(...(s>0?q:q.reverse()),WHITE);
    for(let i=1;i<7;i++){const t=i/7,a=a1+(e-a1)*t,y=lo[0]+(lo[1]-lo[0])*t,z=hi[0]+(hi[1]-hi[0])*t;F.box(B.d,a,s*c,(y+z)/2,.05,z-y,.03,[.62,.63,.63])}}
  m.quad(F.P(a1,-c,hi[0]),F.P(a1,c,hi[0]),F.P(e,c,hi[1]),F.P(e,-c,hi[1]),PALE);m.quad(F.P(a1,-c,lo[0]),F.P(e,-c,lo[1]),F.P(e,c,lo[1]),F.P(a1,c,lo[0]),UNDER);
  // the wall under the stairs, and the porch with its doors and the number of the track
  for(const s of[-1,1]){const q=[F.P(a1,s*c*.98,y0-.6),F.P(e,s*c*.98,yb-.4),F.P(e,s*c*.98,lo[1]),F.P(a1,s*c*.98,lo[0])];m.quad(...(s>0?q:q.reverse()),[.70,.71,.71])}
  const p=(e+FOOT.a1)/2,L=FOOT.a1-e;F.box(m,p,0,yb+1.5,L,4.1,2*w,WHITE);for(const s of[-1,1])for(const a of[-2,0,2])F.box(m,p+a-.3,s*w,yb+1.9,1.5,1.5,.05,PANE);F.box(m,p,0,yb+3.6,L+.3,.16,2*w+.2,PALE);F.box(m,FOOT.a1,0,yb+1.15,.06,2.3,2.1,PANE);for(const b of[-1.05,0,1.05])F.box(B.d,FOOT.a1+.03,b,yb+1.15,.05,2.3,.07,STEEL);F.box(B.d,FOOT.a1+.03,0,yb+2.3,.05,.08,2.1,STEEL);F.box(B.lamps,FOOT.a1+.1,0,yb+2.75,.1,.05,1.6,LAMP);
  for(const s of[-1,1]){F.box(m,p+3,s*(w+.02),yb+2.5,.7,.7,.05,BLUE);F.box(B.d,p+3,s*(w+.05),yb+2.5,.12,.42,.03,WHITE)}}
