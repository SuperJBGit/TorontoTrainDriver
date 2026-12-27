// shared by the bridge builders: the weathered concrete/steel material, fence mesh, beams, and a lookup of nearby tracks
import * as THREE from 'three';import{MB,clamp,canvasTex}from'./util.js';import{U,snowy}from'./materials.js';import{east,south}from'./corridor_tile.js';
export const CON=[.56,.55,.51],CON2=[.63,.62,.58],OLD=[.48,.46,.42],DARK=[.14,.14,.14],STEEL=[.24,.28,.28],ASPH=[.2,.2,.2],GALV=[.45,.47,.48];
export const shade=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
export const hash=(a,b)=>((Math.round(a)*73856093)^(Math.round(b)*19349663))>>>0;
/** vertex colours, plus rain streaks down upright faces, blotches, grime on undersides and snow on top */
export const bridgeMat=new THREE.MeshLambertMaterial({vertexColors:true});
bridgeMat.onBeforeCompile=s=>{s.uniforms.uSn=U.snow;s.vertexShader='varying vec3 vWp;varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;vUp=normal.y;');
  s.fragmentShader=`varying vec3 vWp;varying float vUp;uniform float uSn;
float bh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+vec2(1,1)),f.x),f.y);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{float far=clamp(length(fwidth(vWp))*1.6,0.,1.),h=vWp.x+vWp.z*1.13;
float blot=bn(vec2(h*.45,vWp.y*.6+vWp.z*.21)),grain=bn(vWp.xz*5.+vWp.y*4.3);
float st=abs(vUp)<.5?smoothstep(.45,.95,bn(vec2(h*2.3,vWp.y*.22)))*(1.-far):0.;
diffuseColor.rgb*=(.86+.26*blot)*mix(.94+.12*grain,1.,far)*(1.-.24*st)*(vUp<-.5?.8:1.);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.79,.84),uSn*.75*smoothstep(.45,.85,vUp));}`)};bridgeMat.customProgramCacheKey=()=>'bridge';
/** chain-link panels: one repeat is 0.5 m */
const link=canvasTex(64,64,(g,w,h)=>{g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();for(let k=-1;k<3;k++){g.moveTo(k*32,0);g.lineTo(k*32+64,64);g.moveTo(k*32+64,0);g.lineTo(k*32,64)}g.stroke()},{repeat:true,aniso:4});
export const fenceMat=snowy(new THREE.MeshLambertMaterial({vertexColors:true,map:link,alphaTest:.28,side:THREE.DoubleSide}),.3,'fence');
/** upright mesh panel on the line a-b (ground level y each end), from y0 to y1 above it */
export function panel(F,a,b,y0,y1,col=GALV){const L=Math.hypot(b[0]-a[0],b[2]-a[2])*2,v=(y1-y0)*2;F.quad([a[0],a[1]+y0,a[2]],[b[0],b[1]+y0,b[2]],[b[0],b[1]+y1,b[2]],[a[0],a[1]+y1,a[2]],col);F.u.push(0,0,L,0,L,v,0,v)}
/** seen from both sides */
export function two(m,a,b,c,d,col){m.quad(a,b,c,d,col);m.quad(b,a,d,c,col)}
/** square bar from a to b, w across and h deep */
export function beam(m,a,b,w,h,col,caps=false){let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const l=Math.hypot(dx,dy,dz);if(l<.01)return;dx/=l;dy/=l;dz/=l;
  let sx=-dz,sz=dx,sl=Math.hypot(sx,sz);if(sl<1e-4){sx=dz>0?-1:1;sz=0;sl=1}sx*=w/2/sl;sz*=w/2/sl;
  let ux=-sz*dy,uy=sz*dx-sx*dz,uz=sx*dy;const ul=Math.hypot(ux,uy,uz);ux*=h/2/ul;uy*=h/2/ul;uz*=h/2/ul;if(uy<0){ux=-ux;uy=-uy;uz=-uz}
  // Side cross up points back along the beam. Walk the section so the
  // outside survives front-face culling, including both caps.
  const P=(p,i,j)=>[p[0]+sx*i+ux*j,p[1]+uy*j,p[2]+sz*i+uz*j],c=[[-1,-1],[-1,1],[1,1],[1,-1]];
  for(let k=0;k<4;k++){const[i,j]=c[k],[I,J]=c[(k+1)%4];m.quad(P(a,i,j),P(a,I,J),P(b,I,J),P(b,i,j),col)}
  if(caps){m.quad(P(a,-1,-1),P(a,1,-1),P(a,1,1),P(a,-1,1),col);m.quad(P(b,1,-1),P(b,-1,-1),P(b,-1,1),P(b,1,1),col)}}
/** round or tapered upright column */
export function column(m,x,z,y0,y1,r0,r1,col,n=8){for(let k=0;k<n;k++){const a=k/n*6.2832,b=(k+1)/n*6.2832,p=(t,r,y)=>[x+Math.cos(t)*r,y,z+Math.sin(t)*r];m.quad(p(b,r0,y0),p(a,r0,y0),p(a,r1,y1),p(b,r1,y1),col)}}
/** track segments of this tile and its eight neighbours, in this tile's coordinates */
export class Tracks{
  constructor(list){this.g=new Map();for(const[d,ox,oz]of list)for(const k of d.k){const q=k[1],f=k[2];let ax,ay,az;for(let i=0;i<q.length;i+=3){const x=east(q[i],100,ox),z=south(q[i+1],100,oz),y=q[i+2]/100;
        if(i&&x>-90&&x<590&&z<90&&z>-590)this.add({ax,ay,az,bx:x,by:y,bz:z,br:f[i/3]&f[i/3-1]&1,cv:f[i/3]&f[i/3-1]&2});ax=x;ay=y;az=z}}}
  add(s){for(let i=Math.floor(Math.min(s.ax,s.bx)/12);i<=Math.floor(Math.max(s.ax,s.bx)/12);i++)for(let j=Math.floor(Math.min(s.az,s.bz)/12);j<=Math.floor(Math.max(s.az,s.bz)/12);j++){const k=i*4096+j,c=this.g.get(k);c?c.push(s):this.g.set(k,[s])}}
  /** calls f(segment, distance, height of track, u) for every track within r of (x,z); a segment may be given twice */
  near(x,z,r,f){for(let i=Math.floor((x-r)/12);i<=Math.floor((x+r)/12);i++)for(let j=Math.floor((z-r)/12);j<=Math.floor((z+r)/12);j++){const c=this.g.get(i*4096+j);if(c)for(const s of c){const dx=s.bx-s.ax,dz=s.bz-s.az,u=clamp(((x-s.ax)*dx+(z-s.az)*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(s.ax+dx*u-x,s.az+dz*u-z);if(d<r)f(s,d,s.ay+(s.by-s.ay)*u,u)}}}
  /** closest track below height top (or whose space the height would be in) */
  dist(x,z,top=1e9,r=12){let m=r;this.near(x,z,r,(s,d,y)=>{if(y<top&&d<m)m=d});return m}
}
/** MB without the per-quad garbage: a bridge tile is tens of thousands of them */
class Fast extends MB{
  quad(a,b,c,d,col){const{p,n,c:C,i}=this,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=127/(Math.sqrt(x*x+y*y+z*z)||1);x=Math.round(x*l);y=Math.round(y*l);z=Math.round(z*l);
    const o=p.length/3,r=col[0]<1?col[0]*255:255,g=col[1]<1?col[1]*255:255,u=col[2]<1?col[2]*255:255;
    p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],d[0],d[1],d[2]);n.push(x,y,z,x,y,z,x,y,z,x,y,z);C.push(r,g,u,r,g,u,r,g,u,r,g,u);i.push(o,o+1,o+2,o,o+2,o+3)}
  geo(){const g=new THREE.BufferGeometry(),set=(k,v,s,norm)=>g.setAttribute(k,new THREE.BufferAttribute(v,s,norm));set('position',new Float32Array(this.p),3);set('normal',new Int8Array(this.n),3,true);set('color',new Uint8Array(this.c),3,true);
    if(this.u.length)set('uv',new Float32Array(this.u),2);g.setIndex(new THREE.BufferAttribute(this.p.length/3>65535?new Uint32Array(this.i):new Uint16Array(this.i),1));return g}
}
export const newSet=()=>({S:new Fast(),D:new Fast(),F:new Fast(),W:new Fast()});   // solid, close-up detail, fence mesh, walls
export{MB,clamp};
