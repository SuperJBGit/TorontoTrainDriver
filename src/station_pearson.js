// Pearson: the airport's end of the UP Express. Both platforms are indoors, behind glass with sliding doors to the trains.
// After Wikipedia ("Pearson Airport station") and photos on Wikimedia Commons: black-framed doors, grey metal above them, white columns shaped like a Y,
// a ceiling of timber slats with strips of light, wooden benches. Heights, spacing and the slope of the roof are estimates.
import{UV,DARK,STEEL,WHITE,board,ticket}from'./station_kit.js';
const METAL=[.33,.35,.37],ROOF=[.42,.43,.44],GL=[1,1,1],TIMBER=[.30,.19,.095],GAP=[.075,.05,.03],FLOOR=[.33,.305,.28],SEAT=[.46,.27,.11],PANEL=[.36,.35,.33],LIGHT=[1,.95,.84];
/** the airport's ramp passes over the platform's far end from here on, 4.7 m above it (east, north): the hall is low there */
export const RAMP=[-18749.5,4285.1],LOW=3.9,EAVE=4.6,HIGH=6.6,DOOR=2.5;
/** the bays of the hall over a platform: [from, to, the platform's edges at both ends, low?] */
export function bays(pf){const out=[],{F}=pf,cut=(RAMP[0]-pf.ox)*F.ax+(-RAMP[1]-pf.oz)*F.az,cutB=-(RAMP[0]-pf.ox)*F.az+(-RAMP[1]-pf.oz)*F.ax,over=cut>pf.a0&&cut<pf.a1&&cutB>pf.b0-6&&cutB<pf.b1+6;
  const ok=a=>{const s=pf.span(a);return s&&s[1]-s[0]>4.5?s:null};let a=pf.a0;while(a<pf.a1&&!ok(a))a+=.25;a+=.3;
  const stops=over?[cut,pf.a1]:[pf.a1];for(const end of stops){const n=Math.max(1,Math.round((end-a)/4)),w=(end-a)/n;for(let k=0;k<n;k++,a+=w){const s=ok(a+.05),e=ok(a+w-.05);if(s&&e)out.push([a,a+w,s,e,over&&end===pf.a1])}}
  return out}
export function hall(B,pf,people,r){const{F,top,F:{ax,az}}=pf,Q=bays(pf),m=B.m,d=B.d,P=(a,b,y)=>F.P(a,b,top+y);if(!Q.length)return;
  const up=(-az)*-.7+ax*.7>0?1:-1;                                      // the higher side looks away from the garage
  const flat=(M,a0,a1,l0,l1,h0,h1,yl,yh,c,dir)=>{const q=[P(a0,l0,yl),P(a0,h0,yh),P(a1,h1,yh),P(a1,l1,yl)];M.quad(...(dir>0?q:q.reverse()),c)};
  const beam=(a,b0,y0,b1,y1,s0,s1,w)=>{const L=Math.hypot(b1-b0,y1-y0),nb=(y1-y0)/L,ny=-(b1-b0)/L,c=(k,s,t,j)=>P(a+j*w/2,(k?b1:b0)+nb*s*t,(k?y1:y0)+ny*s*t);   // a slanting arm across the hall
    for(const s of[-1,1]){const q=[c(0,s,s0/2,-1),c(0,s,s0/2,1),c(1,s,s1/2,1),c(1,s,s1/2,-1)];m.quad(...(s>0?q:q.reverse()),WHITE);const e=[c(0,-1,s0/2,s),c(0,1,s0/2,s),c(1,1,s1/2,s),c(1,-1,s1/2,s)];m.quad(...(s>0?e.reverse():e),WHITE)}};
  const Y=(low,side)=>low?LOW:side===up?HIGH:EAVE,I=.3;
  Q.forEach(([a0,a1,s,e,low],n)=>{const w=a1-a0,ac=(a0+a1)/2,yl=Y(low,-1),yh=Y(low,1),l0=s[0]+I,l1=e[0]+I,h0=s[1]-I,h1=e[1]-I,mid=(l0+l1+h0+h1)/4;
    flat(B.lamps,a0,a1,s[0]+.02,e[0]+.02,s[1]-.02,e[1]-.02,.03,.03,FLOOR,1);
    // the walls: two panes to a bay, every other bay a pair of doors
    for(const side of[-1,1]){const y1=Y(low,side),b=side<0?(l0+l1)/2:(h0+h1)/2,door=n%2===1;
      for(let k=0;k<2;k++){const a=a0+w*(k+.5)/2;F.box(B.glass,a,b,top+DOOR/2,w/2-.08,DOOR,.03,GL)}
      for(const a of[a0,ac])F.box(m,a,b,top+y1/2,.12,y1,.16,DARK);
      F.box(m,ac,b,top+.07,w,.14,.14,DARK);F.box(m,ac,b,top+DOOR+.06,w,.14,.18,DARK);
      F.box(m,ac,b,top+(DOOR+.12+3.5)/2,w,3.5-DOOR-.12,.12,METAL);
      F.box(B.lamps,ac,b-side*.075,top+3.07,w-.14,.72,.02,PANEL);F.box(B.lamps,ac,b-side*.3,top+3.5,w,.05,.1,LIGHT);   // lit from inside
      const g=y1-.25-3.5;if(g>.4){F.box(B.glass,ac,b,top+3.5+g/2,w-.1,g,.03,GL);F.box(d,ac,b,top+3.5+g/2,w,.05,.08,DARK)}else F.box(m,ac,b,top+(3.5+y1)/2,w,y1-3.5,.12,METAL);
      if(door){for(const x of[-.05,.05])F.box(d,ac+x,b,top+DOOR/2,.05,DOOR-.1,.09,DARK);for(const f of[-1,1])F.box(B.lamps,ac,b+f*.1,top+DOOR+.06,.5,.06,.02,[.25,.85,.4])}
      else F.box(d,ac,b,top+1.05,w,.06,.07,STEEL);
      if(n%4===1)for(const f of[-1,1])F.sign(B.signs,ac,b+f*(f===side?.075:.1),top+3.07,2.6,.49,UV.name,f)}
    // roof, and the ceiling under it
    const R=.22,o0=s[0]+.04,o1=e[0]+.04,q0=s[1]-.04,q1=e[1]-.04;flat(m,a0,a1,o0,o1,q0,q1,yl+R,yh+R,ROOF,1);
    for(const[b0,b1,y,f]of[[o0,o1,yl,-1],[q0,q1,yh,1]]){const q=[P(a0,b0,y-.05),P(a1,b1,y-.05),P(a1,b1,y+R),P(a0,b0,y+R)];m.quad(...(f>0?q:q.reverse()),METAL)}
    flat(B.lamps,a0,a1,o0,o1,q0,q1,yl-.05,yh-.05,GAP,-1);
    const N=Math.round((h0-l0)/.42),at=(t,i)=>i?l1+(h1-l1)*t:l0+(h0-l0)*t,yy=t=>yl+(yh-yl)*t-.12;
    for(let i=0;i<N;i++){const t0=(i+.14)/N,t1=(i+.86)/N,lit=i===Math.round(N*.27)||i===N-1-Math.round(N*.27);flat(B.lamps,a0,a1,at(t0,0),at(t0,1),at(t1,0),at(t1,1),yy(t0),yy(t1),lit&&n%2===0?LIGHT:TIMBER,-1)}
    // columns down the middle, and what stands between them
    const f=(mid-(l0+l1)/2)/((h0+h1)/2-(l0+l1)/2),c=yl+(yh-yl)*f;
    if(n%3===1){F.box(m,a0,mid,top+.95,.5,1.9,.42,WHITE);for(const s of[-1,1]){const t=s*Math.min(1.9,(h0-l0)*.27);beam(a0,mid+s*.02,1.75,mid+t,c+(yh-yl)*t/(h0-l0)-.14,.4,.24,.42)}F.box(d,a0,mid,top+.08,.62,.16,.54,DARK);pf.claim(a0,mid,.45,.4)}
    if(n%3===2){F.box(d,a0+.6,mid,top+.42,2.4,.09,.62,SEAT);for(const x of[-.95,.95])F.box(d,a0+.6+x,mid,top+.19,.09,.38,.56,SEAT);pf.claim(a0+.6,mid,1.3,.45)}
    if(n%6===0&&n)board(B,F,ac,mid,top,2.75);
    if(n%6===3){ticket(B,F,ac,mid,top,false);pf.claim(ac,mid,.6,.5)}
  });
  // the two ends, and the step down where the ramp comes over
  const end=(a,s,yl,yh,face)=>{const l=s[0]+I,h=s[1]-I,w=h-l,k=Math.round(w/2),y=b=>yl+(yh-yl)*(b-l)/w;const q=[P(a,l,0),P(a,h,0),P(a,h,yh),P(a,l,yl)];B.glass.quad(...q,GL);
    for(let i=0;i<=k;i++){const b=l+w*i/k;F.box(m,a,b,top+y(b)/2,.14,y(b),.12,DARK)}for(const v of[.07,DOOR+.06])F.box(m,a,(l+h)/2,top+v,.16,.14,w,DARK);
    F.box(m,a,(l+h)/2,top+3.06,.12,.75,w,METAL);F.cross(B.signs,a+face*.08,(l+h)/2,top+3.06,3.2,.6,UV.name,-face)};
  const A=Q[0],Z=Q.at(-1);end(A[0]+.08,A[2],Y(A[4],-1),Y(A[4],1),-1);end(Z[1]-.08,Z[3],Y(Z[4],-1),Y(Z[4],1),1);
  Q.forEach((q,i)=>{if(i&&q[4]&&!Q[i-1][4]){const l=q[2][0]+.04,h=q[2][1]-.04,g=[P(q[0],l,LOW-.1),P(q[0],h,LOW-.1),P(q[0],h,Y(0,1)+.1),P(q[0],l,Y(0,-1)+.1)];m.quad(...g,METAL);m.quad(...g.reverse(),METAL)}});
  // people: in twos and threes at the doors, some down the middle
  const across=Math.atan2(-az,ax),along=Math.atan2(ax,az),want=Math.min(46,Math.round((Z[1]-A[0])/2));let got=0;
  for(let i=0;i<90&&got<want;i++){const q=Q[r()*Q.length|0],a=q[0]+.4+r()*(q[1]-q[0]-.8),side=r()<.5?-1:1,m=1+(r()*3|0);
    for(let j=0;j<m&&got<want;j++){const x=a+(r()-.5)*2,s=pf.span(x),b=s&&(r()<.72?(side>0?s[1]-1-r()*1.1:s[0]+1+r()*1.1):(s[0]+s[1])/2+(r()-.5)*2);if(!s||x<A[0]+.6||x>Z[1]-.6||!pf.free(x,b,.25,.25,.6))continue;pf.claim(x,b,.25,.25);
      const p=F.W(x,b);people.push([p[0],top+.03+(p[0]-pf.cx)*pf.gr[0]-(p[1]-pf.cz)*pf.gr[1],p[1],r()<.7?across+(side>0?0:Math.PI)+(r()-.5):along+(r()<.5?0:Math.PI)+(r()-.5),true]);got++}}
}
