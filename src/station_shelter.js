// Roofs of the platform shelters, by stop. From photos on Wikimedia Commons ("<name> GO Station"); measures are estimates.
import{DARK,GREEN,UV}from'./station_kit.js';
const both=(M,p,c,under=c)=>{M.quad(...p,c);M.quad(...p.slice().reverse(),under)};
const ARCH={arch:[.30,.34,.35],pale:[.74,.77,.77]};
/** a roof over a shelter L long and D deep, its middle at (a,b). kind: 'arch' or 'pale', a half barrel; 'hip', dark metal with a green gable at each end */
export function shelterRoof(B,F,a,b,top,L,D,kind,y0=2.42){const m=B.m,P=(l,c,y)=>F.P(a+l,b+c,top+y),box=(l,c,y,sa,sy,sb,col,M=m)=>F.box(M,a+l,b+c,top+y,sa,sy,sb,col);
  if(kind==='hip'){const A=L/2+.5,E=D/2+.5,y1=y0+.95,A1=A-.55,E1=E*.45,ym=y0+(y1-y0)*.55,R=[.10,.105,.11],U=[.05,.052,.055];
    for(const s of[-1,1]){const q=p=>both(m,s>0?p:p.reverse(),R,U);
      q([P(-A,s*E,y0),P(A,s*E,y0),P(A1,s*E1,ym),P(-A1,s*E1,ym)]);q([P(-A1,s*E1,ym),P(A1,s*E1,ym),P(A1,0,y1),P(-A1,0,y1)]);
      q([P(s*A,s*E,y0),P(s*A,-s*E,y0),P(s*A1,-s*E1,ym),P(s*A1,s*E1,ym)].reverse());
      both(m,[P(s*A1,-E1,ym),P(s*A1,E1,ym),P(s*A1,.03,y1),P(s*A1,-.03,y1)],GREEN);   // (four corners: three would leave one side without a normal)
      box(0,s*E,y0-.05,2*A,.16,.05,R);box(s*A,0,y0-.05,.05,.16,2*E,R)}
    box(0,0,y1+.02,2*A1+.1,.06,.12,R);return}
  const c=ARCH[kind],r=D/2+.12,h=Math.min(.75,r*.62),A=L/2+.1,N=8,at=i=>{const t=Math.PI*i/N;return[-r*Math.cos(t),y0+h*Math.sin(t)]};
  for(let i=0;i<N;i++){const[p,y]=at(i),[q,z]=at(i+1);both(m,[P(-A,p,y),P(-A,q,z),P(A,q,z),P(A,p,y)],c,c.map(v=>v*.6));
    for(const l of[-A,-L/6,L/6,A])both(B.d,[P(l-.04,p,y+.03),P(l-.04,q,z+.03),P(l+.04,q,z+.03),P(l+.04,p,y+.03)],DARK);
    for(const s of[-1,1])both(B.glass,[P(s*(A-.05),p,y0),P(s*(A-.05),q,y0),P(s*(A-.05),q,Math.max(z,y0+.02)),P(s*(A-.05),p,Math.max(y,y0+.02))],[1,1,1])}
  for(const s of[-1,1])box(0,s*r,y0,2*A,.12,.07,DARK)}
/** the round sign in the gable of a hipped shelter */
export const gableSign=(B,F,a,b,top,L,y=3.1)=>{for(const s of[-1,1])F.cross(B.signs,a+s*(L/2+.01),b,top+y,.34,.34,UV.badge,-s)};
