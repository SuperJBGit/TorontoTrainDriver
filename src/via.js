// VIA Rail's Siemens trains for the corridor: a cab car, coaches and a Charger locomotive, light enough to park by the dozen.
// Sizes from VIA's fact sheet (coach 25.908 x 3.201 x 4.268 m) and Siemens' Charger sheet (21.793 m); paint from photos. The front is at -z
import*as THREE from 'three';import{canvasTex}from'./util.js';import{snowy}from'./materials.js';
export const LEN={vcab:25.9,vcoach:25.9,vloco:21.8};
const W=1536,PX=58,ROW=214,PY=48,SILVER='#c3c8cb',YELLOW='#f2b71b',BLACK='#191b1e',GREY='#45494f',DARK='#24272a',RED='#d8322c',GLASS='#26343d',ROWS=['vcoach','vcab','vloco'];
// ---------- paint: two rows for each kind (one per side, so the lettering reads right), the fronts below
const leaf=[[0,1],[.16,.7],[.34,.78],[.27,.36],[.52,.6],[.58,.46],[.9,.5],[.78,.24],[.9,.12],[.46,-.2],[.52,-.38],[.06,-.32],[.06,-.75]];
function side(g,kind,top,flip){const L=LEN[kind],X=z=>W/2+(flip?-z:z)*PX,Y=y=>top+ROW-4-(y-.1)*PY;
  const q=(a,b,c,d,k)=>{g.fillStyle=k;g.fillRect(Math.min(X(a),X(b)),Y(d),Math.abs(X(b)-X(a)),(d-c)*PY)},p=(P,k)=>{g.fillStyle=k;g.beginPath();P.forEach(([z,y],i)=>g[i?'lineTo':'moveTo'](X(z),Y(y)));g.fill()},
    text=(s,z,y,h,k,w=1)=>{g.save();g.translate(X(z),Y(y));g.scale(PX/PY*w,1);g.font=`900 ${h*PY*1.38}px Arial,sans-serif`;g.textAlign='center';g.fillStyle=k;g.fillText(s,0,0);g.restore()},
    maple=(z,y,s)=>p([...leaf.map(([a,b])=>[z+a*s,y+b*s]),...leaf.slice(1).reverse().map(([a,b])=>[z-a*s,y+b*s])],RED),l=L/2;
  if(kind==='vloco'){q(-l,l,0,4.5,GREY);p([[l,3.75],[4.6,3.75],[7.6,2.1],[l,2.1]],YELLOW);p([[l,2.1],[7.6,2.1],[9.4,1.0],[l,1.0]],SILVER);maple(7.5,2.0,.92);
    p([[-l,1.0],[-l,3.2],[-8.3,2.9],[-6.4,1.0]],SILVER);p([[-l,4.2],[-l,3.2],[-9.3,3.2],[-7.2,3.85],[-7.2,4.2]],YELLOW);
    q(-7.9,-7.1,1.05,3.3,'#383c41');q(-7.8,-7.2,2.35,3.15,GLASS);p([[-9.2,2.45],[-8.3,2.45],[-8.3,3.3],[-8.75,3.3]],GLASS);text('VIA',-.9,1.72,1.35,YELLOW,.92);
    for(const z of[2.2,3.9]){q(z-.72,z+.72,1.6,3.1,'#2c2f33');g.strokeStyle='#5d6268';g.lineWidth=5;for(const s of[1,-1]){g.beginPath();g.moveTo(X(z-.68),Y(2.35-s*.7));g.lineTo(X(z+.68),Y(2.35+s*.7));g.stroke()}}
    q(-5.4,-3,3.2,3.7,'#303338');q(9.0,9.8,2.5,3.2,'#303338');q(-6.9,l,3.72,4.5,'#a9aeb0')}
  else{const a=kind==='vcab'?-7.4:-l;q(-l,l,0,4.5,SILVER);q(-l,l,1.98,3.2,BLACK);q(-l,l,1.9,1.98,YELLOW);q(a,l,3.2,3.74,YELLOW);q(-l,l,3.74,3.8,'#8b9093');
    if(a>-l){p([[-l,1.0],[-l,3.74],[a,3.74],[a+2.2,1.9],[a+.9,1.0]],GREY);p([[-l,1.0],[-l,2.7],[-10.6,2.3],[-9.2,1.0]],SILVER);p([[-l,4.2],[-l,3.3],[-11.3,3.3],[-10.1,3.8],[-10.1,4.2]],YELLOW);q(-10.6,-9.8,1.1,3.3,'#383c41');q(-10.5,-9.9,2.35,3.15,GLASS)}
    for(let z=a>-l?-4.4:-8.7;z<9.4;z+=2.02)q(z-.74,z+.74,2.18,3.0,GLASS);
    for(const z of a>-l?[11.3]:[-11.3,11.3]){q(z-.62,z+.62,1.15,3.5,YELLOW);q(z-.57,z+.57,1.2,3.45,BLACK);q(z-.3,z+.3,2.2,3.1,GLASS)}
    const n=a>-l?-6.1:-9.85;text('VIA',n,2.62,.34,YELLOW);maple(n+.75,2.78,.17);if(a>-l)maple(9.9,1.75,.62)}
  q(-l,l,0,1.02,DARK);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;for(const z of[-l+.06,l-.06]){g.beginPath();g.moveTo(X(z),Y(1));g.lineTo(X(z),Y(4.2));g.stroke()}}
const F0=ROWS.length*2*ROW,FW=256,FX=x=>FW/2-x*70,FY=y=>F0+246-(y-.4)*62;
function front(g){const p=(P,k)=>{g.fillStyle=k;g.beginPath();P.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](FX(x),FY(y)));g.fill()},m=(P,k)=>{p(P,k);p(P.map(([x,y])=>[-x,y]),k)};
  g.fillStyle=SILVER;g.fillRect(0,F0,FW,W-F0);p([[-1.12,1.35],[-1.3,2.3],[-1.0,4.3],[1.0,4.3],[1.3,2.3],[1.12,1.35]],BLACK);m([[1.28,2.55],[1.02,4.3],[1.7,4.3],[1.7,2.55]],YELLOW);
  p([[-.95,2.75],[-.8,3.85],[.8,3.85],[.95,2.75]],'#33434d');m([[1.12,1.85],[1.62,1.95],[1.6,2.6],[1.16,2.48]],DARK);m([[1.22,1.98],[1.5,2.05],[1.48,2.45],[1.26,2.38]],'#fbfdfd');for(const x of[-.17,.17])p([[x-.09,2.42],[x+.09,2.42],[x+.09,2.6],[x-.09,2.6]],'#eef2f2');
  g.font='900 30px Arial,sans-serif';g.textAlign='center';g.fillStyle=YELLOW;g.fillText('VIA',FX(.08),FY(1.72));g.fillStyle=RED;g.fillRect(FX(-.38),FY(1.98),9,10);p([[-1.7,.4],[1.7,.4],[1.7,1.12],[-1.7,1.12]],DARK);
  g.fillStyle='#17191b';g.fillRect(FW+8,F0+8,60,60);g.fillStyle='#4a4d50';g.fillRect(FW+88,F0+8,60,60);g.fillStyle='#8d9396';g.fillRect(FW+168,F0+8,60,60)} // plain patches: ends, running gear, the plate below the nose
let M=null;export const paint=()=>M??=snowy(new THREE.MeshLambertMaterial({map:canvasTex(W,W,g=>{g.fillStyle=SILVER;g.fillRect(0,0,W,W);ROWS.forEach((k,i)=>{side(g,k,i*2*ROW,false);side(g,k,(i*2+1)*ROW,true)});front(g)})}),.8,'via');
// ---------- body
/** half of the section: height, half width */
const SEC=[[.95,1.42],[1.25,1.58],[2.0,1.6],[3.0,1.55],[3.6,1.36],[4.0,1.02],[4.2,.55],[4.268,0]];
export function car(kind){const P=[],N=[],T=[],I=[],l=LEN[kind]/2,row=ROWS.indexOf(kind)*2,nose=kind!=='vcoach',v=(p,n,u)=>{P.push(...p);N.push(...n);T.push(u[0]/W,1-u[1]/W);return P.length/3-1};
  const quad=(a,b,c,d,u)=>{const A=new THREE.Vector3(...a),n=new THREE.Vector3(...b).sub(A).cross(new THREE.Vector3(...d).sub(A)).normalize().toArray(),k=[a,b,c,d].map((p,i)=>v(p,n,Array.isArray(u[0])?u[i]:u));I.push(k[0],k[1],k[2],k[0],k[2],k[3])};
  const uv=(s,y,z)=>[W/2+(s>0?-z:z)*PX,(row+(s>0?1:0)+1)*ROW-4-(y-.1)*PY];
  // rings from front to back: [distance from the tip, share of the width], the rake added by height
  const rake=y=>nose?.12*(1.9-Math.min(y,1.9))+.62*Math.max(0,y-1.9)**1.25:0,R=nose?[[0,.74],[.55,.92],[1.7,1]]:[[0,1]],at=([d,w],[y,x])=>[x*w,y,-l+d+rake(y)*(d>1?.9:1)];
  const nrm=SEC.map((_,i)=>{const a=SEC[Math.max(0,i-1)],b=SEC[Math.min(SEC.length-1,i+1)],e=Math.hypot(b[0]-a[0],b[1]-a[1]);return i===SEC.length-1?[0,1]:[(b[0]-a[0])/e,-(b[1]-a[1])/e]}),rings=[...R.map(r=>SEC.map(s=>at(r,s))),SEC.map(([y,x])=>[x,y,l])];
  for(const s of[1,-1]){const id=rings.map((r,j)=>r.map(([x,y,z],i)=>{const t=nose&&j<2?-.5+j*.25:0,m=Math.hypot(1,t);return v([s*x,y,z],[s*nrm[i][0]/m,nrm[i][1]/m,t/m],uv(s,y,z))}));
    for(let j=0;j+1<id.length;j++)for(let i=0;i+1<SEC.length;i++){const a=id[j][i],b=id[j+1][i],c=id[j+1][i+1],d=id[j][i+1];s>0?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)}}
  // ends: strips from side to side, the front with its own paint
  const cap=(r,s,u)=>{for(let i=0;i+1<SEC.length;i++){const a=r[i],b=r[i+1],q=[[s*a[0],a[1],a[2]],[-s*a[0],a[1],a[2]],[-s*b[0],b[1],b[2]],[s*b[0],b[1],b[2]]];if(b[0]<.01){const n=v(q[0],[0,.3,-s],u(q[0]));v(q[1],[0,.3,-s],u(q[1]));v(q[2],[0,.3,-s],u(q[2]));I.push(n,n+1,n+2)}else quad(...q,q.map(u))}};
  const black=[FW+38,F0+38],steel=[FW+118,F0+38],plate=[FW+198,F0+38];cap(rings[0],1,nose?p=>[FX(p[0]/.74*.98),FY(p[1])]:()=>black);cap(rings.at(-1),-1,()=>black);
  const box=(x0,x1,y0,y1,z0,z1,u)=>{quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],u);quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],u);quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],u);quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],u);quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],u)};
  quad([-1.42,.95,-l+.6],[1.42,.95,-l+.6],[1.42,.95,l],[-1.42,.95,l],black);if(nose)box(-1.12,1.12,.26,.78,-l+.35,-l+.8,plate);
  const bz=kind==='vloco'?6.6:9.07;box(-1.2,1.2,.38,.95,-bz+2.6,bz-2.6,black);
  for(const b of[-bz,bz]){for(const s of[1,-1]){const x=s*1.08;box(Math.min(x,x-s*.16),Math.max(x,x-s*.16),.42,.82,b-1.75,b+1.75,steel);
    for(const w of[-1.3,1.3]){const c=[];for(let i=0;i<10;i++){const t=i/10*Math.PI*2;c.push(v([s*.8,.46+Math.sin(t)*.46,b+w+Math.cos(t)*.46],[s,0,0],black))}for(let i=1;i<9;i++)s>0?I.push(c[0],c[i+1],c[i]):I.push(c[0],c[i],c[i+1])}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);return g}
