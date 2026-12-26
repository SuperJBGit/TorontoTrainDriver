// The Innes Avenue footbridge over the Barrie line (Metrolinx bridge table, Newmarket Subdivision mile 5.65): a straight span
// with a spiral ramp at each end. Place, width, the open middle of both ramps and the height of its top are the city's outlines;
// how the ramps turn and where they start is OpenStreetMap's (ways 67806400, 1222875774 to 1222875777). Slab, columns and mesh are
// estimates, no photo was found.
import{CON,CON2,GALV,STEEL,panel,column}from'./bridge_kit.js';
/** metres east and north. A ramp runs round the line a-b (a point for the round one) at r from it, 2*w wide. dir: way down seen from above, 1 anticlockwise */
const EAST={a:[-6318.2,4004.4],b:[-6318.2,4004.4],r:4.35,w:1.25,dir:-1,turns:1.5,posts:6},WEST={a:[-6345.7,3990.4],b:[-6337.3,3992.9],r:2.7,w:1.3,dir:1,turns:1.43,posts:8};
const SPAN=[[-6319.8,4003.7],[-6336.7,3995.8]],HALF=1.4;
/** top of the deck, its thickness, height of the mesh: 70.0 at the top as the city has it */
const DECK=67.7,SLAB=.22,MESH=2.3,FLAT=1.4;
/** paths from the foot of the ramps: the end of Innes Avenue, Prescott Avenue between two buildings */
const PATHS=[[[-6314.6,4006.1],[-6309.6,4008.1]],[[-6348.0,3989.7],[-6368.5,3983.7]]];
/** the map draws the ramps as blocks: two outlines for the west one, one for the east */
const GONE=[[-6341.4,3992.3],[-6341.3,3991.6],[-6318.4,4004.3]];
export const innesGone=(e,n)=>GONE.some(c=>Math.hypot(c[0]-e,c[1]-n)<2.5);
/** the ramp's middle line: place and outward direction at s metres from the end b, anticlockwise from its right-hand side */
const line=R=>{const dx=R.b[0]-R.a[0],dn=R.b[1]-R.a[1],L=Math.hypot(dx,dn),u=L?[dx/L,dn/L]:[1,0],arc=Math.PI*R.r,all=2*(L+arc);
  return{all,at(s){s=(s%all+all)%all;let c=R.b,t;const spin=q=>[u[0]*Math.cos(q)-u[1]*Math.sin(q),u[1]*Math.cos(q)+u[0]*Math.sin(q)];
    if(s<arc){t=spin(s/R.r-Math.PI/2)}else if(s<arc+L){t=spin(Math.PI/2);const k=(s-arc);c=[R.b[0]-u[0]*k,R.b[1]-u[1]*k]}
    else if(s<2*arc+L){c=R.a;t=spin((s-arc-L)/R.r+Math.PI/2)}else{t=spin(-Math.PI/2);const k=s-2*arc-L;c=[R.a[0]+u[0]*k,R.a[1]+u[1]*k]}
    return{c,o:t}},
    near(p){let b=0,m=1e9;for(let s=0;s<all;s+=.1){const q=this.at(s),d=Math.hypot(q.c[0]+q.o[0]*R.r-p[0],q.c[1]+q.o[1]*R.r-p[1]);if(d<m){m=d;b=s}}return b}}};
export function innes(O,[ox,oz],G){
  if(ox!==-6500||oz!==-3500)return;
  const at=(p,y)=>[p[0]-ox,y,-p[1]-oz],ground=p=>G(p[0]-ox,-p[1]-oz);
  // a face that looks along (e, up, n), whichever way round its corners are given
  const face=(M,a,b,c,d,[e,h,n],col)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    (u[1]*v[2]-u[2]*v[1])*e+(u[2]*v[0]-u[0]*v[2])*h-(u[0]*v[1]-u[1]*v[0])*n<0?M.quad(d,c,b,a,col):M.quad(a,b,c,d,col)};
  /** a stretch of slab from one cross-section to the next: [left, right, height] */
  const slab=(p,q,col=CON2,deep=SLAB)=>{const[a,b,y]=p,[c,d,z]=q,out=[a[0]-b[0],0,a[1]-b[1]],inn=[-out[0],0,-out[2]];
    face(O.S,at(a,y),at(b,y),at(d,z),at(c,z),[0,1,0],col);face(O.S,at(a,y-deep),at(b,y-deep),at(d,z-deep),at(c,z-deep),[0,-1,0],CON);
    face(O.S,at(a,y-deep),at(c,z-deep),at(c,z+.12),at(a,y+.12),out,CON);face(O.S,at(b,y-deep),at(d,z-deep),at(d,z+.12),at(b,y+.12),inn,CON)};
  const mesh=(p,q,y,z)=>{panel(O.F,at(p,y),at(q,z),.12,MESH,GALV);for(const h of[1.05,MESH]){const a=at(p,y+h),b=at(q,z+h);O.D.quad(a,b,[b[0],b[1]+.05,b[2]],[a[0],a[1]+.05,a[2]],STEEL);O.D.quad(b,a,[a[0],a[1]+.05,a[2]],[b[0],b[1]+.05,b[2]],STEEL)}};
  const post=(p,y)=>{const[x,,z]=at(p,0);column(O.D,x,z,y-.1,y+MESH+.05,.035,.035,STEEL,4)};
  for(const[R,top]of[[EAST,SPAN[0]],[WEST,SPAN[1]]]){
    const K=line(R),s0=K.near(top),len=K.all*R.turns,edge=(s,r)=>{const q=K.at(s0+R.dir*s);return[q.c[0]+q.o[0]*r,q.c[1]+q.o[1]*r]};
    const foot=ground(edge(len,R.r))+.06,h=s=>s<FLAT?DECK:s>len-FLAT?foot:DECK+(foot-DECK)*(s-FLAT)/(len-2*FLAT);
    const cut=s=>[edge(s,R.r+R.w),edge(s,R.r-R.w),h(s)],n=Math.round(len/1.3);
    for(let i=0;i<n;i++){const s=len*i/n,e=len*(i+1)/n,p=cut(s),q=cut(e);slab(p,q);
      const near=s<1.4||e>len-2.6;   // open to the span at the top and to the path at the foot
      if(!near)mesh(p[0],q[0],p[2],q[2]);mesh(p[1],q[1],p[2],q[2]);if(i%2===0){if(!near)post(p[0],p[2]);post(p[1],p[2])}}
    // the ends: the slab's cross-section, and mesh across the top one
    for(const[s,k]of[[0,-1],[len,1]]){const[a,b,y]=cut(s),c=cut(s-k*.5),v=[a[0]-c[0][0]+b[0]-c[1][0],0,a[1]-c[0][1]+b[1]-c[1][1]];face(O.S,at(a,y-SLAB),at(b,y-SLAB),at(b,y),at(a,y),v,CON);if(k<0)mesh(a,b,y,y)}
    // columns stand in the open middle, against the ramp's inner edge, up to the highest turn over them
    for(let i=0;i<R.posts;i++){const s=K.all*(i+.5)/R.posts,p=edge(s,R.r-R.w-.2),[x,,z]=at(p,0);column(O.S,x,z,ground(p)-.6,h(s)-SLAB+.02,.2,.2,CON,8)}}
  // the span: slab, a girder under each side, mesh, and a column at each end
  const[A,B]=SPAN,l=Math.hypot(B[0]-A[0],B[1]-A[1]),d=[(B[0]-A[0])/l,(B[1]-A[1])/l],P=(t,b)=>[A[0]+d[0]*t-d[1]*b,A[1]+d[1]*t+d[0]*b];
  const i0=EAST.w+.1,i1=l-WEST.w-.1;
  slab([P(i0,HALF),P(i0,-HALF),DECK],[P(i1,HALF),P(i1,-HALF),DECK]);
  for(const s of[-1,1]){const g=[[P(i0,s*1.3),P(i0,s*1)],[P(i1,s*1.3),P(i1,s*1)]],y=DECK-SLAB,z=y-.4,o=[-d[1]*s,0,d[0]*s];
    face(O.S,at(g[0][0],y),at(g[1][0],y),at(g[1][0],z),at(g[0][0],z),o,STEEL);face(O.S,at(g[0][1],y),at(g[1][1],y),at(g[1][1],z),at(g[0][1],z),o.map(v=>-v),STEEL);face(O.S,at(g[0][0],z),at(g[1][0],z),at(g[1][1],z),at(g[0][1],z),[0,-1,0],STEEL);
    const m=8;for(let i=0;i<m;i++){const a=i0+(i1-i0)*i/m,b=i0+(i1-i0)*(i+1)/m;mesh(P(a,s*HALF),P(b,s*HALF),DECK,DECK);post(P(a,s*HALF),DECK)}post(P(i1,s*HALF),DECK)}
  for(const t of[i0+1.2,i1-.4]){const p=P(t,0),[x,,z]=at(p,0),y=DECK-SLAB-.4;column(O.S,x,z,ground(p)-.6,y-.35,.32,.32,CON,10);O.S.box(x,y-.18,z,.7,.36,2.8,CON,Math.atan2(d[1],d[0]))}
  for(const[a,b]of PATHS){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),e=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=Math.ceil(l/2),c=t=>{const p=[a[0]+e[0]*t,a[1]+e[1]*t],w=1.3;return[[p[0]-e[1]*w,p[1]+e[0]*w],[p[0]+e[1]*w,p[1]-e[0]*w],Math.max(ground(p),ground([p[0]-e[1]*w,p[1]+e[0]*w]),ground([p[0]+e[1]*w,p[1]-e[0]*w]))+.05]};
    for(let i=0;i<n;i++){const p=c(l*i/n),q=c(l*(i+1)/n);face(O.S,at(p[0],p[2]),at(p[1],p[2]),at(q[1],q[2]),at(q[0],q[2]),[0,1,0],[.44,.44,.42])}}
}
