// retaining walls: panels with joints, a coping, a plinth and a fence on top
import{CON,CON2,OLD,GALV,shade,two,beam,panel,hash}from'./bridge_kit.js';import{point}from'./corridor_tile.js';
export function walls(w,T,O,origin){const{S,D,F}=O,C=[.6,.57,.5];
  for(const q of w){const tone=[C,CON,OLD][hash(q[0]/300+origin[0],q[1]/300+origin[1])%3];let n=0;
    for(let i=0;i+5<q.length;i+=3){const a=point(q,i,10),b=point(q,i+3,10),L=Math.hypot(b[0]-a[0],b[2]-a[2]);if(L<.05)continue;
      const nx=-(b[2]-a[2])/L,nz=(b[0]-a[0])/L,m=Math.max(1,Math.round(L/3.2)),at=(u,y,o=0)=>[a[0]+(b[0]-a[0])*u+nx*o,a[1]+(b[1]-a[1])*u+y,a[2]+(b[2]-a[2])*u+nz*o];
      // thinner where a track runs close: the bake only keeps the wall line itself 1.6 m away
      let c=9;for(let j=0;j<=m;j++){const p=at(j/m,0);c=Math.min(c,T.dist(p[0],p[2],p[1]+6,4))}const t=c>2.4?.2:.03;
      for(let j=0;j<m;j++,n++){const u=j/m,v=(j+1)/m,g=.035/L,col=shade(tone,.9+.16*((n*37)%7)/6);
        S.quad(at(u,-1,t),at(v,-1,t),at(v,3.6,t),at(u,3.6,t),col);S.quad(at(v,-1,-t),at(u,-1,-t),at(u,3.6,-t),at(v,3.6,-t),col);
        for(const s of[-t-.006,t+.006]){const q=[at(u-g,-1,s),at(u+g,-1,s),at(u+g,3.6,s),at(u-g,3.6,s)];s>0?D.quad(...q,shade(tone,.5)):D.quad(q[1],q[0],q[3],q[2],shade(tone,.5))}
        const c0=at(u,4.72),c1=at(u,3.7);beam(D,c1,c0,.07,.07,GALV)}
      beam(S,at(0,3.68),at(1,3.68),c>2.4?.62:.14,.18,CON2,true);if(c>2.4)beam(D,at(0,.15),at(1,.15),.62,.5,shade(tone,.75),true);
      panel(F,at(0,0),at(1,0),3.77,4.7);beam(D,at(0,4.72),at(1,4.72),.06,.06,GALV)}}}
/** the wall that holds up a track beside a lower one, with the fill behind it (tools/stepwalls.py) */
const FILL=[.42,.4,.355];
export function stepWall(q,{S,D}){const P=[];for(let i=0;i+6<q.length;i+=7){const x=q[i]/100,z=-q[i+1]/100,y=q[i+2]/100;P.push({t:[x,y,z],b:[x,Math.min(q[i+3]/100,y-.3),z],e:[q[i+4]/100,q[i+6]/100,-q[i+5]/100]})}
  const tone=[CON,CON2,OLD][hash(q[0]/300,q[1]/300)%3],up=(p,y)=>[p[0],p[1]+y,p[2]];
  for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],ax=a.e[0]-a.t[0],az=a.e[2]-a.t[2],l=Math.hypot(ax,az)||1,o=p=>[p[0]-ax/l*.02,p[1],p[2]-az/l*.02];
    two(S,a.b,b.b,b.t,a.t,shade(tone,.9+.16*((i*37)%7)/6));two(D,o(a.b),o(a.b).map((v,k)=>v+(b.b[k]-a.b[k])*.02),o(a.t).map((v,k)=>v+(b.t[k]-a.t[k])*.02),o(a.t),shade(tone,.5));
    beam(S,up(a.t,.05),up(b.t,.05),.5,.24,shade(CON2,.95),true);
    const f=[up(a.t,-.05),up(b.t,-.05),b.e,a.e],n=(f[1][2]-f[0][2])*(f[3][0]-f[0][0])-(f[1][0]-f[0][0])*(f[3][2]-f[0][2]);n>0?S.quad(...f,FILL):S.quad(f[1],f[0],f[3],f[2],FILL);
    if(Math.min(a.t[1]-a.b[1],b.t[1]-b.b[1])>2.2){beam(D,up(a.t,.1),up(a.t,1.15),.06,.06,GALV);for(const y of[.62,1.15])beam(D,up(a.t,y),up(b.t,y),.05,.05,GALV)}}
  for(const p of[P[0],P[P.length-1]])two(S,p.b,[p.e[0],p.b[1],p.e[2]],p.e,p.t,shade(tone,.92))}
