// Shared kit for the train models: mesh builder, lofted bodies with real openings, running gear, interiors, materials and distance levels
import * as THREE from 'three';import{canvasTex,hex,rnd}from'./util.js';import{U,MIRROR}from'./materials.js';
export const AW=2048,AH=1088,SH=384,VT=4.9,FW=3.4; // atlas: left side, right side (SH px each, 0..VT m), then the end face (FW m wide) and a white swatch
const SWU=2000/AW,SWV=1-900/AH,SW=[SWU,SWV];
export const C=h=>hex(h),INK=C('#1b1d1f'),DARK=C('#26292b'),GREY=C('#55595c'),STEEL=C('#8b8f91'),RUBBER=C('#0d0e0f'),RUST=C('#4a3a30'),ROOF=C('#9da1a3');
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
/** growable mesh: position, normal, uv, colour (rgba for glass) */
export class Kit{
  constructor(alpha){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];this.alpha=alpha}
  v(p,n,c,u=SW){this.p.push(p[0],p[1],p[2]);this.n.push(n[0],n[1],n[2]);this.u.push(u[0],u[1]);this.c.push(c[0],c[1],c[2]);if(this.alpha!==undefined)this.c.push(c[3]??this.alpha);return this.p.length/3-1}
  /** polygon (3 or 4 corners) wound so it faces along `out`; ns/us optional per corner */
  poly(P,out,col,us,ns){let n=cross(sub(P[1],P[0]),sub(P[2],P[0]));if(dot(n,n)<1e-12&&P[3])n=cross(sub(P[2],P[0]),sub(P[3],P[0]));const flip=dot(n,out)<0;n=norm(flip?[-n[0],-n[1],-n[2]]:n);
    const o=P.map((q,k)=>this.v(q,ns?ns[k]:n,col,us?us[k]:SW));for(let k=1;k<o.length-1;k++)flip?this.i.push(o[0],o[k+1],o[k]):this.i.push(o[0],o[k],o[k+1])}
  /** box; skip = faces left out as a string of x X y Y z Z (lower case the low side) */
  box(cx,cy,cz,sx,sy,sz,col,skip=''){const a=sx/2,b=sy/2,d=sz/2,x0=cx-a,x1=cx+a,y0=cy-b,y1=cy+b,z0=cz-d,z1=cz+d;
    if(!skip.includes('X'))this.poly([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],[1,0,0],col);if(!skip.includes('x'))this.poly([[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]],[-1,0,0],col);
    if(!skip.includes('Y'))this.poly([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],[0,1,0],col);if(!skip.includes('y'))this.poly([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],col);
    if(!skip.includes('Z'))this.poly([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],col);if(!skip.includes('z'))this.poly([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],[0,0,-1],col)}
  /** cylinder from a to b with round sides; caps: 0 none, 1 far end, 2 both */
  rod(a,b,r,col,seg=6,caps=0){const d=norm(sub(b,a)),e=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),f=cross(d,e),ring=[];for(let i=0;i<=seg;i++){const t=i/seg*6.2832,c=Math.cos(t),s=Math.sin(t);ring.push([e[0]*c+f[0]*s,e[1]*c+f[1]*s,e[2]*c+f[2]*s])}
    const at=(q,n)=>[q[0]+n[0]*r,q[1]+n[1]*r,q[2]+n[2]*r];for(let i=0;i<seg;i++){const m=ring[i],n=ring[i+1];this.poly([at(a,m),at(a,n),at(b,n),at(b,m)],m,col,null,[m,n,n,m])}
    for(let k=0;k<caps;k++){const q=k?a:b,out=k?[-d[0],-d[1],-d[2]]:d;for(let i=0;i<seg;i++)this.poly([q,at(q,ring[i]),at(q,ring[i+1])],out,col)}}
  path(pts,r,col,seg=4){for(let i=1;i<pts.length;i++)this.rod(pts[i-1],pts[i],r,col,seg)}
  /** side-view outline [z,y] (fan from the first point) given thickness from x0 to x1 */
  plate(pts,x0,x1,col){const P=(x,q)=>[x,q[1],q[0]],cz=pts.reduce((a,q)=>a+q[0],0)/pts.length,cy=pts.reduce((a,q)=>a+q[1],0)/pts.length;
    for(const[x,d]of[[x1,1],[x0,-1]])for(let i=1;i<pts.length-1;i++)this.poly([P(x,pts[0]),P(x,pts[i]),P(x,pts[i+1])],[d*Math.sign(x1-x0),0,0],col);
    pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length];this.poly([P(x0,a),P(x1,a),P(x1,b),P(x0,b)],[0,(a[1]+b[1])/2-cy,(a[0]+b[0])/2-cz],col)})}
  geo(){const g=new THREE.BufferGeometry(),k=this.alpha!==undefined?4:3;g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(this.n.map(v=>Math.round(v*127))),3,true));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(this.c.map(v=>Math.min(1,Math.max(0,v))*255)),k,true));g.setIndex(this.p.length/3>65535?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));g.computeBoundingSphere();g.shared=true;return g}
  get tris(){return this.i.length/3}
}
/** piecewise linear table [[t,value],...] */
export const tab=(T,t)=>{if(t<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(t<=T[i][0]){const a=T[i-1],b=T[i];return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])}return T.at(-1)[1]};
export const sideUV=(len,z,y,s)=>{const a=z/len+.5,v=Math.min(1,Math.max(0,y/VT));return[s>0?1-a:a,1-(s>0?2*SH-v*SH:SH-v*SH)/AH]};
export const faceUV=(x,y)=>[(x/FW+.5)*384/AW,1-(2*SH+320*(1-(y-.4)/4.6))/AH];
export const WHITE=[1,1,1];
/** A car body lofted along z. o: half [[height,halfwidth]] bottom to roof centre; wx(z,t) width factor, hy(z,t) real height, dz(z,t) fore-aft shift, stations (z where those change),
 *  holes [{z0,z1,y0,y1,door}] ; openings are cut into the skin (with reveals and glass) - leave holes empty and the paint shows them instead */
export function loft(o,paint,glass,lining){const{len,half,stations,wx=()=>1,hy=(z,t)=>t,dz=()=>0}=o,holes=o.holes||[],z0=stations[0],z1=stations.at(-1);
  const ts=half.map(q=>q[0]),N=half.map((q,i)=>{const a=half[Math.max(0,i-1)],b=half[Math.min(half.length-1,i+1)];const s=(p,q)=>norm([q[0]-p[0],p[1]-q[1],0]);const m=s(a,q),n=s(q,b);return i===0?n:i===half.length-1?[0,1,0]:norm([m[0]+n[0],m[1]+n[1],0])});
  const nAt=t=>{let i=1;while(i<ts.length-1&&ts[i]<t)i++;const k=(t-ts[i-1])/(ts[i]-ts[i-1]);return norm([N[i-1][0]+(N[i][0]-N[i-1][0])*k,N[i-1][1]+(N[i][1]-N[i-1][1])*k,0])};
  const X=(z,t,d=0)=>Math.max(0,tab(half,t)*wx(z,t)-d),P=(s,z,t,d=0)=>[s*X(z,t,d),hy(z,t),z+dz(z,t)];
  const Nm=(s,z,t)=>{const n=nAt(t),e=.04,a=P(s,Math.max(z0,z-e),t),b=P(s,Math.min(z1,z+e),t),T=sub(b,a),U_=[-s*n[1],n[0],0];let q=norm(cross(T,U_));if(dot(q,[s*n[0],n[1],0])<0)q=[-q[0],-q[1],-q[2]];return q};
  const uniq=a=>[...a].sort((p,q)=>p-q).filter((v,i,b)=>!i||v-b[i-1]>1e-3);
  const T=uniq([...ts,...holes.flatMap(h=>[h.y0,h.y1])].filter(t=>t>=ts[0]&&t<=ts.at(-1))),Z=uniq([...stations,...holes.flatMap(h=>[h.z0,h.z1])].filter(z=>z>=z0&&z<=z1)),fix=new Set(stations);
  const at=(z,t,s)=>{let d=0,win=false;for(const h of holes)if(z>h.z0&&z<h.z1&&t>h.y0&&t<h.y1&&(!h.s||h.s===s)){if(h.door&&!h.open)d=Math.max(d,.09);else win=true}return win?-1:d};
  for(const s of[1,-1])for(let j=0;j<T.length-1;j++){const a=T[j],b=T[j+1],tm=(a+b)/2;let start=0,cur=at((Z[0]+Z[1])/2,tm,s);
    for(let i=1;i<Z.length;i++){const next=i<Z.length-1?at((Z[i]+Z[i+1])/2,tm,s):null;if(next===cur&&!fix.has(Z[i]))continue;const p=Z[start],q=Z[i];
      if(cur>=0){const C4=[[p,a],[q,a],[q,b],[p,b]];paint.poly(C4.map(([z,t])=>P(s,z,t,cur)),[s*nAt(tm)[0],nAt(tm)[1],0],WHITE,C4.map(([z,t])=>sideUV(len,z+dz(z,t),hy(z,t),s)),null)}
      if(lining&&cur>=0&&tm<o.ceil)lining.poly([P(s,p,a,.1),P(s,q,a,.1),P(s,q,b,.1),P(s,p,b,.1)],[-s,0,0],o.lining);
      start=i;cur=next}}
  // reveals, glass and rounded corners of every opening
  for(const h of holes)for(const s of[1,-1]){if((h.s&&h.s!==s)||(h.open&&!lining))continue;const base=!h.door&&holes.some(k=>k.door&&h.z0>=k.z0&&h.z1<=k.z1&&h.y0>=k.y0&&h.y1<=k.y1)?.09:0,d1=base+(h.door?.09:.05),rc=h.door?DARK:RUBBER;
    const zz=[h.z0,...Z.filter(z=>z>h.z0+1e-3&&z<h.z1-1e-3&&fix.has(z)),h.z1],tt=[h.y0,...ts.filter(t=>t>h.y0+1e-3&&t<h.y1-1e-3),h.y1],cz=(h.z0+h.z1)/2,cy=(h.y0+h.y1)/2;
    for(const t of[h.y0,h.y1])for(let i=1;i<zz.length;i++)paint.poly([P(s,zz[i-1],t,base),P(s,zz[i],t,base),P(s,zz[i],t,d1),P(s,zz[i-1],t,d1)],[0,cy-t,0],rc);
    for(const z of[h.z0,h.z1])for(let j=1;j<tt.length;j++)paint.poly([P(s,z,tt[j-1],base),P(s,z,tt[j],base),P(s,z,tt[j],d1),P(s,z,tt[j-1],d1)],[0,0,cz-z],rc);
    if(h.door)continue;
    for(let i=1;i<zz.length;i++)for(let j=1;j<tt.length;j++)glass.poly([P(s,zz[i-1],tt[j-1],d1),P(s,zz[i],tt[j-1],d1),P(s,zz[i],tt[j],d1),P(s,zz[i-1],tt[j],d1)],[s,0,0],o.glassCol);
    const r=h.r??.11;if(r>0&&tt.length<4)for(const[z,dzr]of[[h.z0,1],[h.z1,-1]])for(const[t,dt]of[[h.y0,1],[h.y1,-1]]){const k=d1-.006;paint.poly([P(s,z,t,k),P(s,z+dzr*r,t,k),P(s,z+dzr*r*.3,t+dt*r*.3,k)],[s,0,0],RUBBER);paint.poly([P(s,z,t,k),P(s,z+dzr*r*.3,t+dt*r*.3,k),P(s,z,t+dt*r,k)],[s,0,0],RUBBER)}}
  // underside
  for(let i=1;i<stations.length;i++){const a=stations[i-1],b=stations[i],t=ts[0];paint.poly([P(-1,a,t),P(1,a,t),P(1,b,t),P(-1,b,t)],[0,-1,0],DARK)}}
/** end wall at station z (dir -1 front, +1 back). cols: fractions of half width; wins [{u0,u1,y0,y1}] become glass when glass is given */
export function face(o,z,dir,paint,glass,{bow=0,wins=[],cols=[-1,-.5,0,.5,1],col=WHITE,tex=true,ys=[]}={}){const{half,wx=()=>1,hy=(z,t)=>t,dz=()=>0}=o;
  const T=[...new Set([...half.map(q=>q[0]),...ys,...wins.flatMap(w=>[w.y0,w.y1])])].filter(t=>t>=half[0][0]&&t<=half.at(-1)[0]).sort((a,b)=>a-b),U_=[...new Set([...cols,...wins.flatMap(w=>[w.u0,w.u1])])].sort((a,b)=>a-b);
  const P=(u,t,d=0)=>[u*tab(half,t)*wx(z,t),hy(z,t),z+dz(z,t)+bow*(Math.max(0,(Math.abs(u)-.8)*5)-1)-dir*d];
  for(let j=0;j<T.length-1;j++)for(let i=0;i<U_.length-1;i++){const um=(U_[i]+U_[i+1])/2,tm=(T[j]+T[j+1])/2,win=glass&&wins.some(w=>um>w.u0&&um<w.u1&&tm>w.y0&&tm<w.y1),Q=[[U_[i],T[j]],[U_[i+1],T[j]],[U_[i+1],T[j+1]],[U_[i],T[j+1]]],pts=Q.map(([u,t])=>P(u,t,win?.04:0));
    if(win)glass.poly(pts,[0,.3,dir],[.012,.022,.03,.96]);else paint.poly(pts,[0,.3,dir],col,tex?pts.map(p=>faceUV(dir<0?-p[0]:p[0],p[1])):null)}
  if(glass)for(const w of wins){for(const t of[w.y0,w.y1])paint.poly([P(w.u0,t),P(w.u1,t),P(w.u1,t,.04),P(w.u0,t,.04)],[0,(w.y0+w.y1)/2-t,dir*.2],RUBBER);for(const u of[w.u0,w.u1])paint.poly([P(u,w.y0),P(u,w.y1),P(u,w.y1,.04),P(u,w.y0,.04)],[(w.u0+w.u1)/2-u,0,dir*.2],RUBBER)}}
// ---------- running gear
/** one axle: two wheels with flanges, hubs and a mark so the turning shows. Centred on the axle, x across */
function wheelset(r,seg=12){const k=new Kit(),tread=C('#8d8780'),web=C('#4a423c');for(const s of[-1,1]){k.rod([s*.68,0,0],[s*.82,0,0],r,tread,seg);
  for(let i=0;i<seg;i++){const a=i/seg*6.2832,b=(i+1)/seg*6.2832,p=(t,q,x=.82)=>[s*x,Math.cos(t)*q,Math.sin(t)*q];k.poly([p(a,r),p(b,r),p(b,r*.64),p(a,r*.64)],[s,0,0],web);k.poly([[s*.79,0,0],p(a,r*.64),p(b,r*.64)],[s,0,0],i%6<2?C('#8a7a68'):web);
    // Close the inboard face down to the hub. Across the track this is
    // the visible side of the far wheel.
    k.poly([[s*.66,0,0],p(a,r+.035,.69),p(b,r+.035,.69)],[-s,0,0],web);k.poly([p(a,r,.69),p(b,r,.69),p(b,r+.035,.69),p(a,r+.035,.69)],[s,0,0],tread)}
  k.rod([s*.79,0,0],[s*.9,0,0],.1,GREY,6,1)}k.rod([-.7,0,0],[.7,0,0],.08,RUST,5);return k.geo()}
const WS={};export const wheelGeo=r=>WS[r]??=wheelset(r);
/** bogie at z: frames, springs, axle boxes, brakes (the wheels are separate so they can turn) */
export function bogie(k,z,{r=.46,wb=1.28}={},lv=0){
  if(lv===2){for(const s of[-1,1])k.box(s*.95,r+.1,z,.3,.45,wb*2+1,INK,'y');k.box(0,r*.6,z,1.5,r*1.1,wb*2,DARK,'yxX');return}
  if(lv===1){for(const d of[-wb,wb])for(const s of[-1,1])k.rod([s*.68,r,z+d],[s*.82,r,z+d],r,GREY,8,1);for(const s of[-1,1]){k.box(s*1.0,r+.16,z,.16,.24,wb*2+.8,INK,'y');for(const d of[-wb,wb])k.box(s*1.02,r,z+d,.2,.3,.34,DARK);k.box(s*1.02,r+.28,z,.26,.36,.6,GREY)}k.box(0,r+.1,z,1.9,.24,.6,INK);return}
  // Both detailed trucks use a single frame geometry centred on its pivot.
  if(k.truck)return;
  k=k.truck=new Kit();z=0;
  for(const s of[-1,1]){const x0=s*.93,x1=s*1.07;
    // dropped side frame: end arms over the axle boxes, sunk middle carrying the bolster springs
    k.plate([[z-wb-.34,r+.2],[z-wb+.3,r+.2],[z-wb+.3,r+.36],[z-wb-.34,r+.3]],x0,x1,INK);k.plate([[z+wb-.3,r+.2],[z+wb+.34,r+.2],[z+wb+.34,r+.3],[z+wb-.3,r+.36]],x0,x1,INK);
    k.plate([[z-wb+.3,r+.2],[z-.55,r-.14],[z-.5,r+.04],[z-wb+.3,r+.36]],x0,x1,INK);k.plate([[z+wb-.3,r+.36],[z+.5,r+.04],[z+.55,r-.14],[z+wb-.3,r+.2]],x0,x1,INK);k.box((x0+x1)/2,r-.05,z,.14,.18,1.1,INK);
    for(const d of[-wb,wb]){k.box(s*1.0,r,z+d,.2,.3,.36,DARK,s>0?'x':'X');k.rod([s*1.09,r,z+d],[s*1.17,r,z+d],.12,GREY,7,1);
      for(const e of[-.25,.25])k.rod([s*1.0,r+.06,z+d+e],[s*1.0,r+.2,z+d+e],.075,STEEL,5);
      k.box(s*.75,r,z+d-Math.sign(d)*(r+.07),.14,.4,.09,RUST)}
    // bolster springs, air bag, damper and brake cylinder
    for(const e of[-.24,.24]){for(let i=0;i<3;i++)k.rod([s*1.02,r+.05+i*.09,z+e],[s*1.02,r+.11+i*.09,z+e],.13,STEEL,7);k.rod([s*1.02,r+.05,z+e],[s*1.02,r+.33,z+e],.085,DARK,5)}
    k.box(s*1.02,r+.38,z,.34,.08,.86,DARK);k.rod([s*1.15,r-.02,z-.52],[s*1.15,r+.4,z-.3],.04,GREY,4);k.rod([s*.98,r+.22,z+.62],[s*.98,r+.22,z+.95],.11,DARK,7,2);k.path([[s*.98,r+.22,z+.95],[s*.9,r-.08,z+wb-r-.08],[s*.76,r-.1,z+wb-r-.08]],.022,GREY,3)}
  k.box(0,r+.1,z,1.9,.2,.55,INK);for(const e of[-.55,.55])k.box(0,r+.05,z+e,1.86,.08,.1,DARK)}
/** coupler, air hoses and (between cars) the gangway bellows on an end wall at z facing dir */
export function ends(k,z,dir,{y=.95,w=1.3,y0=1.4,y1=3.5,gang=true,depth=.3}={},lv=0){
  k.box(0,y,z+dir*(depth-.14),.22,.18,depth+.2,DARK);k.box(.06,y,z+dir*depth,.26,.26,.16,RUST);k.box(0,y+.02,z,.7,.34,.2,INK);
  if(gang){const n=lv?1:4;for(let i=0;i<n;i++){const d=z+dir*(lv?.14:.035+i*.07),g=i%2?.05:0,c=i%2?C('#2c2e30'):RUBBER,t=lv?.28:.07,W=w-g,Y0=y0+g,Y1=y1-g;for(const s of[-1,1])k.box(s*(W/2-.08),(Y0+Y1)/2,d,.16,Y1-Y0,t,c);k.box(0,Y1-.07,d,W-.32,.14,t,c,'xX');k.box(0,Y0+.07,d,W-.32,.14,t,c,'xX')}
    k.box(0,(y0+y1)/2,z+dir*.02,w-.32,y1-y0-.28,.04,C('#34383a'))}
  if(!lv)for(const x of[-.55,.55])k.path([[x,y+.06,z],[x,y-.22,z+dir*.18],[x*.8,y-.3,z+dir*depth]],.028,RUBBER,3)}
// ---------- inside
const COATS=['#2e3a52','#7a2e2e','#3b3f42','#8a7a5c','#2f5d52','#c4c0b4','#4b3358','#b4562c'].map(C),SKIN=['#c89b7b','#8d5f45','#e0bda0','#6a4530'].map(C);
function person(k,x,y,z,r){const c=COATS[r()*COATS.length|0],h=SKIN[r()*SKIN.length|0];k.box(x,y+.3,z,.4,.54,.24,c,'y');k.box(x,y+.72,z,.2,.23,.2,h,'y')}
/** a saloon floor from z0 to z1 at height y: ceiling light strips, facing seats with riders, a few poles */
export function saloon(k,{z0,z1,y,h=1.9,w=1.3,seat=C('#2d4f7c'),seed=1,pitch=.95,poles=true}){const r=rnd(seed);
  k.poly([[-w,y,z0],[w,y,z0],[w,y,z1],[-w,y,z1]],[0,1,0],C('#4c4a46'));k.poly([[-w,y+h,z0],[w,y+h,z0],[w,y+h,z1],[-w,y+h,z1]],[0,-1,0],C('#cfc8b4'));
  for(const x of[-.55,.55])k.poly([[x-.09,y+h-.01,z0],[x+.09,y+h-.01,z0],[x+.09,y+h-.01,z1],[x-.09,y+h-.01,z1]],[0,-1,0],[1,.97,.85]);
  for(const z of[z0,z1])k.poly([[-w,y,z],[w,y,z],[w,y+h,z],[-w,y+h,z]],[0,0,z===z0?1:-1],C('#b9ab8c'));
  let i=0;for(let z=z0+.55;z<z1-.4;z+=pitch,i++){const f=i%2?1:-1;for(const s of[-1,1]){const x=s*(w-.45);k.box(x,y+.4,z,.82,.1,.42,seat,'yxX');k.box(x,y+.72,z+f*.19,.82,.58,.09,seat,'y');for(const e of[-.2,.2])if(r()<.22)person(k,x+e,y+.42,z,r)}}
  if(poles){for(let z=z0+1.4;z<z1-.6;z+=2.9)for(const s of[-1,1]){k.box(s*.36,y+h/2,z,.04,h,.04,C('#d9c23c'),'yY');if(r()<.2){const c=COATS[r()*8|0];k.box(s*.12,y+.85,z+.3,.38,1.1,.22,c,'y');k.box(s*.12,y+1.54,z+.3,.2,.23,.2,SKIN[r()*4|0],'y')}}}}
// ---------- materials
const PATCH=(m,key,glass,box)=>{m.onBeforeCompile=s=>{s.uniforms.uSn=U.snow;s.uniforms.uW=U.wet;s.uniforms.uSky=U.sky;s.uniforms.uN=U.night;s.uniforms.uRich=U.rich;
  s.vertexShader='varying vec3 vTp;varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTp=position;vUp=normal.y;');
  s.fragmentShader='varying vec3 vTp;varying float vUp;uniform float uSn,uW,uN,uRich;uniform vec3 uSky;\n'+MIRROR+'float th(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float tn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(th(i),th(i+vec2(1,0)),f.x),mix(th(i+vec2(0,1)),th(i+vec2(1,1)),f.x),f.y);}\n'+s.fragmentShader
   .replace('#include <color_fragment>',glass?'#include <color_fragment>':`#include <color_fragment>
{float n=tn(vTp.zy*vec2(2.3,1.7)),run=tn(vec2(vTp.z*9.,vTp.y*.7));float g=smoothstep(2.0,.3,vTp.y)*(.35+.65*n)+.1*run*smoothstep(3.6,1.2,vTp.y);
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.10,.082,.062),vec3(.45,.47,.50),uSn),g*.5);diffuseColor.rgb*=1.-uW*(.12+.1*run);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.81,.86),uSn*smoothstep(.42,.8,vUp+n*.18)*.93);}`)
   .replace('#include <roughnessmap_fragment>',glass?'#include <roughnessmap_fragment>':'#include <roughnessmap_fragment>\nif(uRich>1.5)roughnessFactor*=.62;roughnessFactor=mix(roughnessFactor*(1.-uW*.6),.9,uSn*smoothstep(.42,.8,vUp));')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n{float fr=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);vec3 sk=uSky*(1.-uN*.7);
 ${glass?'float up=clamp(.5+inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix).y*1.6,0.,1.);if(diffuseColor.a>=.6)totalEmissiveRadiance=vec3(0.);totalEmissiveRadiance+=sk*(.03+.5*fr)*(.25+.75*up);if(diffuseColor.a<.6)totalEmissiveRadiance+=vec3(.20,.13,.055)*uN;diffuseColor.a=clamp(diffuseColor.a+fr*.5,0.,1.);':`totalEmissiveRadiance+=sk*fr*(.05+uW*.3);
 if(uRich>1.5){vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);r.y+=(tn(vTp.zy*vec2(.8,1.1))-.5)*.05;   // High: the sky above the mirrored horizon, along the side
  totalEmissiveRadiance+=skyAt(r,sk)*smoothstep(-.01,.045,r.y)*smoothstep(1.1,.15,r.y)*(.045+.4*fr)*(1.-.6*uW)*(1.-uSn*smoothstep(.42,.8,vUp));}`}}`)};m.customProgramCacheKey=()=>key;return m};
export const paintMat=(map,em)=>PATCH(new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.4,metalness:.22,emissiveMap:em,emissive:0xffffff,emissiveIntensity:0}),'tpaint');
// ---------- destination signs: one small picture per destination, laid into the car's paint by the shader, so all destinations share the big pictures
const signPic=new Map(),signTex=t=>{let x=signPic.get(t);if(!x)signPic.set(t,x=canvasTex(256,64,g=>{g.fillStyle='#0b0e10';g.fillRect(0,0,256,64);g.fillStyle='#ffc24a';g.font='bold 46px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(t,128,35,236)}));return x};
/** paint with signs at boxes [u,v,width,height]: returns to(text), the material for that destination. to.night(v) lights them all */
export function signPaint(map,em,boxes){const set=new Map();let lit=0;const n=boxes.length,to=t=>{let m=set.get(t);if(m)return m;
  m=new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.4,metalness:.22,emissiveMap:em,emissive:0xffffff,emissiveIntensity:lit});PATCH(m,'tpaint'+n);const paint=m.onBeforeCompile;
  m.onBeforeCompile=s=>{paint(s);s.uniforms.uSign={value:signTex(t)};s.uniforms.uBox={value:boxes.map(b=>new THREE.Vector4(...b))};
    s.fragmentShader='uniform sampler2D uSign;uniform vec4 uBox['+n+'];\n'+s.fragmentShader
     .replace('#include <roughnessmap_fragment>',`vec4 sg=vec4(0.);{vec2 dx=dFdx(vMapUv),dy=dFdy(vMapUv);for(int i=0;i<${n};i++){vec2 z=uBox[i].zw,q=(vMapUv-uBox[i].xy)/z;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)sg=vec4(textureGrad(uSign,q,dx/z,dy/z).rgb,1.);}}
if(sg.a>.5)diffuseColor.rgb=sg.rgb;
#include <roughnessmap_fragment>`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emissive*sg.rgb*sg.a;')};
  m.userData.to=to;set.set(t,m);return m};to.night=v=>{lit=v;for(const m of set.values())m.emissiveIntensity=v};return to}
export const glassMat=PATCH(new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.08,metalness:.3}),'tglass',true);
// Keep cab windscreens and UP windows on their original lighting.
const saloonGlass=PATCH(glassMat.clone(),'go-saloon',true);
saloonGlass.emissive.setRGB(1,.65,.30);
const yardEnds=new WeakMap();
export const insideMat=new THREE.MeshBasicMaterial({vertexColors:true});
const lampW=new THREE.MeshBasicMaterial({vertexColors:true,fog:false}),lampR=new THREE.MeshBasicMaterial({vertexColors:true}),lampOff=new THREE.MeshLambertMaterial({vertexColors:true,color:0x777777});
const glowTex=()=>canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,250,230,1)');r.addColorStop(.18,'rgba(255,240,200,.55)');r.addColorStop(1,'rgba(255,230,180,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
let glowM=null,night=0;const glow=()=>glowM??=new THREE.PointsMaterial({size:1.05,map:glowTex(),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false,opacity:Math.min(.85,night*1.1)});
export function partsNight(v){night=v;saloonGlass.emissiveIntensity=v*1.42;insideMat.color.setRGB(1,.86+(1-v)*.14,.66+(1-v)*.34).multiplyScalar(.2+v*.8);if(glowM)glowM.opacity=Math.min(.85,v*1.1)}
partsNight(0);
// ---------- numbers
let digits=null;const digitMat=()=>digits??=new THREE.MeshLambertMaterial({map:canvasTex(320,48,g=>{g.font='bold 44px Arial';g.textAlign='center';g.fillStyle='#fff';for(let i=0;i<10;i++)g.fillText(i,i*32+16,40)}),alphaTest:.5,vertexColors:true});
/** the car number on both sides and on the end: spots [{x,y,z,col,h}] with x = half width there, or {face:true,...} */
function numberGeo(str,spots){const k=new Kit();for(const q of spots){const h=q.h??.26,w=h*.62,n=str.length;
  for(const s of q.face?[0]:[1,-1])for(let i=0;i<n;i++){const d=+str[i],u0=(d*32+4)/320,u1=(d*32+28)/320,a=(i-n/2)*w,uv=[[u0,0],[u1,0],[u1,1],[u0,1]];
    const P=s?[[s*q.x,q.y,q.z-s*a],[s*q.x,q.y,q.z-s*(a+w)],[s*q.x,q.y+h,q.z-s*(a+w)],[s*q.x,q.y+h,q.z-s*a]]:[[q.x-a,q.y,q.z],[q.x-a-w,q.y,q.z],[q.x-a-w,q.y+h,q.z],[q.x-a,q.y+h,q.z]];k.poly(P,s?[s,0,0]:[0,0,-1],q.col??WHITE,uv)}}
  const g=k.geo();g.shared=false;return g}
// ---------- a car at three distances
export const FAR=[0,68,200];const cache=new Map(),M4=new THREE.Matrix4();
/** build(lv) -> {body:Kit, glass, inside, gear:Kit, wheels:{r,z:[axle z]}}; made once per key and shared by every car of that kind */
export function carGroup(key,mat,build,{number,spots,lamps,type,cab}={}){
  let c=cache.get(key);if(!c){c=[0,1,2].map(lv=>{const b=build(lv),o={wheels:b.wheels,tris:0};for(const k of['body','glass','inside','gear'])if(b[k]?.i.length){o[k]=b[k].geo();o.tris+=b[k].tris}if(b.gear?.truck){o.truck=b.gear.truck.geo();o.tris+=2*b.gear.truck.tris}if(o.wheels)o.tris+=wheelGeo(o.wheels.r).index.count/3*o.wheels.z.length;return o});cache.set(key,c)}
  const G=new THREE.Group(),lod=new THREE.LOD(),lv=[],num=number&&numberGeo(number,spots);let wheels=null,wz,wr,trucks;
  c.forEach((o,i)=>{const L=new THREE.Group(),b=new THREE.Group(),run=new THREE.Group(),add=(p,g,m,sh)=>{const x=new THREE.Mesh(g,m);x.castShadow=!!sh;p.add(x);return x};
    add(b,o.body,mat,true);if(o.glass)add(b,o.glass,key.startsWith("go-")&&type!=="loco"?saloonGlass:glassMat);if(o.inside)add(b,o.inside,insideMat);if(num&&i<2)add(b,num,digitMat());
    if(o.gear)add(run,o.gear,mat,true);
    if(o.truck){
      trucks=new THREE.InstancedMesh(o.truck,mat,2);trucks.castShadow=true;
      const z=o.wheels.z;
      for(let j=0;j<2;j++)trucks.setMatrixAt(j,M4.makeTranslation(0,0,(z[2*j]+z[2*j+1])*.5));
      trucks.computeBoundingSphere();trucks.boundingSphere.radius+=.5;run.add(trucks);
    }
    if(o.wheels){const{r,z}=o.wheels;wheels=new THREE.InstancedMesh(wheelGeo(r),mat,z.length);wz=z;wr=r;z.forEach((q,j)=>wheels.setMatrixAt(j,M4.makeTranslation(0,r,q)));wheels.computeBoundingSphere();wheels.boundingSphere.radius+=.5;run.add(wheels)}
    L.add(b,run);lv[i]={b,run};lod.addLevel(L,FAR[i],i?.05:0)});
  G.add(lod);let lamp=null;
  if(lamps){lamp=new THREE.Group();const mesh=a=>{const k=new Kit();for(const q of a){const[x,y,z]=q.p,d=q.d??-1,r=q.r??.09;for(let i=0;i<8;i++){const t=i/8*6.2832,u=(i+1)/8*6.2832,P=(a,e,f)=>[x+Math.cos(a)*e,y+Math.sin(a)*e,z+d*f];k.poly([[x,y,z+d*.05],P(t,r,.035),P(u,r,.035)],[0,0,d],q.c);k.poly([P(t,r,.035),P(u,r,.035),P(u,r*1.3,-.06),P(t,r*1.3,-.06)],[Math.cos(t),Math.sin(t),d],[.08,.08,.08])}}return k.geo()};
    const w=new THREE.Mesh(mesh(lamps.white),lampOff),rd=new THREE.Mesh(mesh(lamps.red),lampOff),gl=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(lamps.white.flatMap(q=>[q.p[0],q.p[1],q.p[2]+(q.d??-1)*.16]),3)),glow());gl.visible=false;lamp.add(w,rd,gl);G.add(lamp);lamp.userData={w,rd,gl};
    if(key.startsWith('go-')){lamp.userData.go=lamps;yardEnds.set(c[2].body,lamps)}}
  G.userData={type,cab,shell:[...G.children],lod,lv,lamp:lamp?.userData,wheels,wz,wr,trucks,tris:c.map(o=>o.tris)};
  if(wheels){
    // The renderer picks the LOD after Consist.place. On a return from
    // a hidden cab or distant shot, use this frame's curve immediately.
    const u=G.userData,pose=new THREE.Matrix4(),origin=new THREE.Vector3(),update=lod.update;
    let pending=null,distance,flip,station;
    u.placeGear=(s,f,path,mid,basis)=>{
      if(lod.visible&&lod.getCurrentLevel()===0){
        pending=null;runningGear(G.position,u,s,f,path,mid,basis);
      }else{
        pending=path;distance=s;flip=f;station=mid;pose.copy(basis);origin.copy(G.position);
      }
    };
    lod.update=function(camera){
      update.call(this,camera);
      if(pending&&this.visible&&this.getCurrentLevel()===0){
        runningGear(origin,u,distance,flip,pending,station,pose);pending=null;
      }
    };
  }
  return G}
// The run group cancels body roll. Work in that unrolled frame, even
// when the train has reversed and local +Z points along the route.
const axleA=new THREE.Vector3(),axleB=new THREE.Vector3(),truckPose=new THREE.Matrix4();
const inverse=new THREE.Matrix4(),reverse=new THREE.Matrix4().makeRotationY(Math.PI);
function runningGear(origin,u,s,f,path,mid,basis){
  inverse.copy(basis).transpose();
  if(f<0)inverse.premultiply(reverse);
  const angle=-f*(s/u.wr)%6.2832;
  for(let i=0;i<2;i++){
    const j=i*2,a=u.wz[j],b=u.wz[j+1],half=(b-a)*.5;
    path.at(mid-f*a,axleA);path.at(mid-f*b,axleB);
    truckPose.lookAt(axleB,axleA,THREE.Object3D.DEFAULT_UP);
    truckPose.setPosition(axleA.add(axleB).multiplyScalar(.5).sub(origin)).premultiply(inverse);
    u.trucks.setMatrixAt(i,truckPose);
    for(let k=0;k<2;k++){
      M4.makeRotationX(angle).setPosition(0,u.wr,k?half:-half).premultiply(truckPose);
      u.wheels.setMatrixAt(j+k,M4);
    }
  }
  u.wheels.instanceMatrix.needsUpdate=u.trucks.instanceMatrix.needsUpdate=true;
}
/** per frame: turn the wheels, keep the bogies flat while the body leans and bounces, light the right lamps. roll is what the car group was rolled by, s the distance run */
export function carMotion(c,s,i,roll,sway,lead,path,mid,basis){const u=c.userData;if(!u.lv)return;const k=Math.min(1,Math.abs(sway)),f=u.flip?-1:1,dy=(Math.sin(s*.83+i*1.7)*.004+Math.sin(s*2.1+i*3.1)*.002)*k,pitch=Math.sin(s*.47+i*2.3)*.0006*k;
  for(let j=0;j<3;j++){const l=u.lv[j];l.b.position.y=dy;l.b.rotation.x=pitch;l.run.rotation.z=-roll}
  u.placeGear?.(s,f,path,mid,basis);
  if(u.lamp){const{w,rd,gl}=u.lamp;w.material=lead?lampW:lampOff;rd.material=lead?lampOff:lampR;if(u.lamp.go){u.lamp.path=path;u.lamp.s=s}else gl.visible=lead&&night>0}}

// One depth-tested halo batch for every GO consist, including parked yard
// vehicles, and a single strip batch following the opposing rails at night.
const trainBatches=new WeakMap();
function trainBatch(root){
  const batch=(size,points)=>{
    const g=new THREE.BufferGeometry(),buf=(name,n)=>g.setAttribute(name,new THREE.BufferAttribute(new Float32Array(size*n),n).setUsage(THREE.DynamicDrawUsage));
    buf('position',3);buf(points?'color':'uv',points?3:2);
    const props={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false};
    const obj=points?new THREE.Points(g,new THREE.PointsMaterial({...props,blending:THREE.NormalBlending,size:1,map:glow().map,vertexColors:true})):
      new THREE.Mesh(g,new THREE.MeshBasicMaterial({...props,map:glow().map,side:THREE.DoubleSide}));
    obj.material.forceSinglePass=true;obj.frustumCulled=false;obj.renderOrder=2;root.add(obj);return obj;
  };
  const lights=batch(512,true),pool=batch(16*6*6,false);
  // Convert halo diameter in metres to pixels at the actual field of view.
  // Both the soft skirt and the hot centre use the existing point texture.
  const width=new THREE.BufferAttribute(new Float32Array(512),1).setUsage(THREE.DynamicDrawUsage);
  lights.geometry.setAttribute('haloWidth',width);
  lights.material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float haloWidth;\n'+shader.vertexShader.replace('#include <logdepthbuf_vertex>',
      'gl_PointSize *= haloWidth * projectionMatrix[1][1];\n#include <logdepthbuf_vertex>');
  };
  const P=new THREE.Vector3(),D=new THREE.Vector3(),V=new THREE.Vector3(),M=new THREE.Matrix4();
  const finish=(o,n,a)=>{o.visible=n>0;o.geometry.setDrawRange(0,n);o.material.opacity=a;
    if(n)for(const att of Object.values(o.geometry.attributes))att.needsUpdate=true};
  const h=lights.geometry.attributes,r=pool.geometry.attributes;
  let n,m;
  function end(matrix,lamps,head,cam){
    P.setFromMatrixPosition(matrix);D.setFromMatrixColumn(matrix,2);
    V.subVectors(P,cam.position);
    const d=V.length(),face=V.dot(D)+lamps.white[0].p[2];
    if(face<=0||d>950)return;
    const a=Math.min(1,face*3/d,(950-d)/240);
    const diameter=1.1+2*Math.max(0,Math.min(1,(face-45)/255));
    for(const q of head?lamps.white:lamps.red){
      if(n+2>h.position.count)return;
      P.fromArray(q.p);
      // The paired central lenses read as one headlight flanked by ditch lights.
      if(head&&Math.abs(P.x)<.3){if(P.x<0)continue;P.x=0}
      P.z-=.2;P.applyMatrix4(matrix);
      h.position.setXYZ(n,P.x,P.y,P.z);
      width.setX(n,head?diameter:1.43);
      h.color.setXYZ(n++,a*(head?2.2:2.5),a*(head?1.35:.012),a*(head?.85:.003));
      if(head){
        h.position.setXYZ(n,P.x,P.y,P.z);
        width.setX(n,diameter*.43);
        h.color.setXYZ(n++,a*6,a*4.6,a*3.6);
      }
    }
  }
  function yard(o,cam){
    const lamps=yardEnds.get(o.geometry);
    if(lamps&&o.visible)for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);end(M,lamps,false,cam)}
  }
  // Truncate at the end of the line. The player already has a spotlight.
  function beam(path,s){
    if(m+36>r.position.count||s+1>=path.len)return;
    const at=(i,k)=>{
      const d=.65+i*4,x=Math.min(path.len,s+d),width=1.18+.083*d;
      path.at(x,P);path.dir(x,D);
      r.position.setXYZ(m,P.x-k*D.z*width,P.y+.055,P.z+k*D.x*width);
      r.uv.setXY(m++,(k+1)*.5,i/6);
    };
    for(let j=0;j<6;j++){at(j,-1);at(j,1);at(j+1,1);at(j,-1);at(j+1,1);at(j+1,-1)}
  }
  return (cam,q,me)=>{
    n=m=0;
    if(night>0)for(const c of root.children){
      if(!c.visible)continue;
      const l=c.userData.lamp;
      if(l?.go&&l.w.parent.visible&&l.path){
        const head=l.w.material===lampW;
        M.compose(c.position,c.quaternion,c.scale);end(M,l.go,head,cam);
        if(q&&head&&c!==me?.cars[0]&&cam.position.distanceToSquared(c.position)<450**2)beam(l.path,l.s);
      }else if(c.isInstancedMesh)yard(c,cam);
      else if(c.userData.approach?.trains)for(const o of c.userData.approach.trains)yard(o,cam);
    }
    finish(lights,n,Math.min(1,night*1.25));finish(pool,m,night*.68);
  };
}
export function trainLights(root,cam,q,me){
  let update=trainBatches.get(root);
  if(!update){if(!night)return;trainBatches.set(root,update=trainBatch(root))}
  update(cam,q,me);
}
