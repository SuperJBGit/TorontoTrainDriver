import * as THREE from 'three';
export const rnd=s=>{let a=s*2654435761>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export const clamp=(x,a,b)=>x<a?a:x>b?b:x;export const lerp=(a,b,t)=>a+(b-a)*t;
/** growable mesh builder: position, normal, colour, aux */
export class MB{
  constructor(aux=0){this.p=[];this.n=[];this.c=[];this.i=[];this.a=[];this.u=[];this.k=aux}
  v(x,y,z,nx,ny,nz,c,a){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.c.push(c[0],c[1],c[2]);if(this.k)this.a.push(a[0],a[1],a[2],a[3]);return this.p.length/3-1}
  quad(a,b,c,d,col,aux){ // ccw corners, flat normal; aux optional per-corner
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
    const o=[a,b,c,d].map((q,j)=>this.v(q[0],q[1],q[2],x,y,z,col,aux?aux[j]:[0,0,0,0]));this.i.push(o[0],o[1],o[2],o[0],o[2],o[3])}
  box(cx,cy,cz,sx,sy,sz,col,ang=0,noBottom=false){const c=Math.cos(ang),s=Math.sin(ang),P=(x,y,z)=>[cx+x*c+z*s,cy+y,cz-x*s+z*c],a=sx/2,b=sy/2,d=sz/2;
    this.quad(P(-a,-b,d),P(a,-b,d),P(a,b,d),P(-a,b,d),col);this.quad(P(a,-b,-d),P(-a,-b,-d),P(-a,b,-d),P(a,b,-d),col);
    this.quad(P(a,-b,d),P(a,-b,-d),P(a,b,-d),P(a,b,d),col);this.quad(P(-a,-b,-d),P(-a,-b,d),P(-a,b,d),P(-a,b,-d),col);
    this.quad(P(-a,b,d),P(a,b,d),P(a,b,-d),P(-a,b,-d),col);if(!noBottom)this.quad(P(-a,-b,-d),P(a,-b,-d),P(a,-b,d),P(-a,-b,d),col)}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(this.n.map(v=>Math.round(v*127))),3,true));
    g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(this.c.map(v=>clamp(v,0,1)*255)),3,true));if(this.k)g.setAttribute('aux',new THREE.Float32BufferAttribute(this.a,4));if(this.u.length)g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));
    g.setIndex(this.p.length/3>65535?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));return g}
  get empty(){return!this.i.length}
}
export const hex=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};
export function canvasTex(w,h,f,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=o.aniso??8;if(o.repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
/** arc-length curve through baked samples (east,north,up)->three coords */
export class Path{
  constructor(f){const n=f.length/3;this.n=n;this.x=new Float64Array(n);this.y=new Float64Array(n);this.z=new Float64Array(n);this.s=new Float64Array(n);
    for(let i=0;i<n;i++){this.x[i]=f[i*3];this.z[i]=-f[i*3+1];this.y[i]=f[i*3+2];if(i)this.s[i]=this.s[i-1]+Math.hypot(this.x[i]-this.x[i-1],this.z[i]-this.z[i-1])}this.len=this.s[n-1]}
  idx(s){let a=0,b=this.n-1;while(b-a>1){const m=a+b>>1;this.s[m]<=s?a=m:b=m}return a}
  at(s,o=new THREE.Vector3()){const i=this.idx(clamp(s,0,this.len)),h=this.s[i+1]-this.s[i],t=(s-this.s[i])/h,A=Math.max(0,i-1),D=Math.min(this.n-1,i+2);if(t<0||t>1){o.set(lerp(this.x[i],this.x[i+1],t),lerp(this.y[i],this.y[i+1],t),lerp(this.z[i],this.z[i+1],t));return o}
    const f=(v)=>{const a=v[A],b=v[i],c=v[i+1],d=v[D];return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)};return o.set(f(this.x),f(this.y),f(this.z))}
  dir(s,o=new THREE.Vector3()){const a=this.at(s-.7),b=this.at(s+.7);return o.subVectors(b,a).normalize()}
  grade(s){return(this.at(s+12).y-this.at(s-12).y)/24}
}
