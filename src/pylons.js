// Transmission towers and their wires. Places come from tools/bake_power.py
import * as THREE from 'three';
const FAR=2600,WIRE=1500,STEP=80,SEG=9000,STEEL=[.40,.42,.43],WOOD=[.20,.15,.11],GLASS=[.30,.22,.18];   // metres from the camera; the most pieces of wire at once
/** where the wires hang, [across, share of the height], the earth wire last. The same slots on every kind, so any two can be joined: left low, middle, top, then right */
const six=(a,b,c,l,m,t)=>[[-a,l],[-b,m],[-c,t],[a,l],[b,m],[c,t],[0,1]];
export const SLOTS=[six(4.6,6.4,4.4,.56,.71,.86),six(4.2,4.4,3.4,.6,.72,.85),six(2.6,3.2,2.5,.6,.73,.86),six(1.5,1.5,1.5,.8,.8,.93),[[-12,.62],[-12,.79],[-12,.96],[12,.62],[12,.79],[12,.96],[0,1],[-5,.62],[-5,.79],[-5,.96],[5,.62],[5,.79],[5,.96]]];
/** a lone circuit takes one side low, the other side middle, the first side top */
export const wires=(a,b,c)=>c===1?[0,4,2,6]:a===4&&b===4&&c>2?[0,1,2,3,4,5,6,7,8,9,10,11,12]:[0,1,2,3,4,5,6];
export const sag=L=>Math.min(11,4*(L/200)**2);
/** struts: each a thin four-sided bar. Heights run 0 to 1 and are stretched per tower; `aS` keeps the bar's own thickness, so a far one can be held wide enough to draw */
class Bars{constructor(){this.p=[];this.s=[];this.n=[];this.c=[];this.i=[]}
  bar(a,b,r,H,col=STEEL,r1=r){const A=new THREE.Vector3(a[0],a[1]*H,a[2]),B=new THREE.Vector3(b[0],b[1]*H,b[2]),d=B.clone().sub(A).normalize(),u=new THREE.Vector3(0,1,0);if(Math.abs(d.y)>.9)u.set(1,0,0);u.cross(d).normalize();const w=d.clone().cross(u),o=this.p.length/3;
    for(const[P,k]of[[a,r],[b,r1]])for(let q=0;q<4;q++){const t=q*Math.PI/2+.785,x=Math.cos(t),y=Math.sin(t),n=u.clone().multiplyScalar(x).addScaledVector(w,y);this.p.push(...P);this.s.push(n.x*k,n.y*k,n.z*k);this.n.push(n.x,n.y,n.z);this.c.push(...col)}
    for(let q=0;q<4;q++){const e=(q+1)%4;this.i.push(o+q,o+e,o+4+e,o+q,o+4+e,o+4+q)}}
  geo(){const g=new THREE.BufferGeometry(),f=(n,a)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,3));f('position',this.p);f('aS',this.s);f('normal',this.n);f('color',this.c);g.setIndex(this.i);return g}}
/** a tapering lattice shaft between two heights, braced on its four faces. Across is x, along the line is z */
function shaft(m,H,x0,lv,r){const C=[[1,1],[-1,1],[-1,-1],[1,-1]],at=(k,c)=>[x0+c[0]*lv[k][1],lv[k][0],c[1]*lv[k][1]];
  for(let k=0;k+1<lv.length;k++)for(let q=0;q<4;q++){const a=C[q],b=C[(q+1)%4];m.bar(at(k,a),at(k+1,a),r,H);m.bar(at(k,a),at(k+1,b),r*.55,H);m.bar(at(k,b),at(k+1,a),r*.55,H);if(k)m.bar(at(k,a),at(k,b),r*.5,H)}}
const hang=(m,H,x,y,l)=>m.bar([x,y,0],[x,y+l/H,0],.09,H,GLASS);
export function tower(kind){const m=new Bars(),H=[40,30,30,18,29][kind],S=SLOTS[kind],INS=[1.9,1.5,1.3,.3,1.9][kind];
  if(kind<2){const f=[3.2,2.4][kind],t=[.75,.6][kind],w=S[0][1],lv=[[-.03,f*1.04],[.16,f*.74],[.29,f*.53],[.4,f*.38],[.5,t*1.15],[w+.05,t],[S[1][1]+.05,t*.95],[S[2][1]+.05,t*.85],[1,.06]];shaft(m,H,0,lv,.11);
    for(const n of kind?[0,4,2]:[0,1,2,3,4,5]){const[x,y]=S[n],q=y+INS/H,s=Math.sign(x);for(const z of[t,-t]){m.bar([s*t*.9,q,z],[x,q,0],.07,H);m.bar([s*t*.8,q+1.7/H,z*.9],[x,q,0],.06,H)}hang(m,H,x,y,INS)}}
  else if(kind<4){m.bar([0,-.04,0],[0,1,0],[.55,.16][kind-2],H,kind===3?WOOD:STEEL,[.2,.11][kind-2]);
    if(kind===2)for(const[x,y]of S.slice(0,6)){m.bar([0,y+(INS-.5)/H,0],[x,y+INS/H,0],.12,H,STEEL,.06);hang(m,H,x,y,INS)}
    else{m.bar([-1.6,.8-.1/H,0],[1.6,.8-.1/H,0],.09,H,WOOD);m.bar([-1.6,.93-.1/H,0],[1.6,.93-.1/H,0],.09,H,WOOD);for(const[x,y]of S.slice(0,6))m.bar([x,y-.1/H,0],[x,y,0],.07,H,GLASS)}}
  else{for(const s of[1,-1])shaft(m,H,s*8.5,[[-.03,1.4],[.2,1.15],[.42,.95],[.62,.8],[.85,.7],[1.03,.5]],.1);
    for(const y of[S[0][1],S[1][1],S[2][1]]){const q=y+INS/H,z=.6,u=q+1.3/H;for(const e of[z,-z]){m.bar([-13,q,e],[13,q,e],.08,H);m.bar([-13,q,e],[-9,u,e],.06,H);m.bar([-9,u,e],[9,u,e],.07,H);m.bar([9,u,e],[13,q,e],.06,H);for(let k=-8;k<8;k+=2)m.bar([k,k%4?q:u,e],[k+2,k%4?u:q,e],.05,H)}}
    for(const n of[0,1,2,3,4,5,7,8,9,10,11,12])hang(m,H,S[n][0],S[n][1],INS)}
  return m.geo()}
const steel=()=>{const M=new THREE.MeshLambertMaterial({vertexColors:true});M.onBeforeCompile=s=>{s.vertexShader='attribute vec3 aS;\n'+s.vertexShader
    .replace('#include <beginnormal_vertex>','vec3 objectNormal=normal*vec3(1.,length(instanceMatrix[1].xyz),1.);')   // the stretch in height is not one for the bars
    .replace('#include <begin_vertex>',`vec3 transformed=position;float tall=length(instanceMatrix[1].xyz);
     {vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);float wide=max(1.,min(.00042*-q.z/max(length(aS),.01),5.));transformed+=aS*vec3(1.,1./tall,1.)*wide;}`)};M.customProgramCacheKey=()=>'pylon';return M};
/** the points of one wire, from foot data of two towers; f(x,y,z) for each. World axes: x east, y up, z south */
export function wire(A,B,slot,n,f){const x=A[0]/10,z=-A[1]/10,X=B[0]/10,Z=-B[1]/10,L=Math.hypot(X-x,Z-z),lx=(Z-z)/L,lz=-(X-x)/L,d=sag(L)*(slot===6?.7:1);
  const face=T=>{const t=T[4]/256*Math.PI*2;return[Math.sin(t),Math.cos(t)]},side=T=>{const[ax,az]=face(T);return ax*lx+az*lz<0?-1:1},turn=side(A)*side(B),end=(T,px,pz,s)=>{const[ax,az]=face(T),[c,h]=SLOTS[T[5]][slot];return[px+ax*c*s,(T[2]+h*T[3])/10,pz+az*c*s]},a=end(A,x,z,1),b=end(B,X,Z,turn);   // towers in a row face the same way, so a lone circuit meets its own arms
  for(let k=0;k<=n;k++){const u=k/n;f(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-4*d*u*(1-u),a[2]+(b[2]-a[2])*u)}}
export class Pylons{
  constructor(root,{towers,spans}){this.hidden=false;this.at=null;this.T=towers;this.S=spans;this.mesh=[];const M=new THREE.Matrix4(),mat=steel();
    for(let k=0;k<5;k++){const L=towers.filter(t=>t[5]===k);if(!L.length)continue;const o=new THREE.InstancedMesh(tower(k),mat,L.length);o.frustumCulled=false;o.userData.L=L;o.count=0;root.add(o);this.mesh.push(o)}
    this.g=new THREE.BufferGeometry();this.p=new THREE.BufferAttribute(new Float32Array(SEG*6),3);this.p.setUsage(THREE.DynamicDrawUsage);this.g.setAttribute('position',this.p);this.g.setDrawRange(0,0);
    const w=new THREE.LineBasicMaterial({color:0x1b1e20,transparent:true,depthWrite:false});w.onBeforeCompile=s=>{s.vertexShader='varying float vD;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvD=length(mvPosition.xyz);');s.fragmentShader='varying float vD;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\ndiffuseColor.a*=clamp(46./vD,.14,.85)*(1.-smoothstep(${WIRE*.7|0}.,${WIRE}.,vD));`)};   // a wire is far thinner than the thinnest line there is, so it fades instead
    this.line=new THREE.LineSegments(this.g,w);this.line.frustumCulled=false;this.line.renderOrder=2;root.add(this.line);this.M=M}
  fill(c){for(const o of this.mesh){let n=0;for(const t of o.userData.L){const x=t[0]/10,z=-t[1]/10;if((x-c.x)**2+(z-c.z)**2>FAR*FAR)continue;const a=t[4]/256*Math.PI*2,s=Math.sin(a),e=Math.cos(a);this.M.set(s,0,-e,x, 0,t[3]/10,0,t[2]/10, e,0,s,z, 0,0,0,1);o.setMatrixAt(n++,this.M)}o.count=n;o.visible=n>0;o.instanceMatrix.needsUpdate=true}
    const near=[];for(const s of this.S){const A=this.T[s[0]],B=this.T[s[1]],d=Math.hypot((A[0]+B[0])/20-c.x,-(A[1]+B[1])/20-c.z);if(d<WIRE)near.push([d,A,B,s[2]])}near.sort((a,b)=>a[0]-b[0]);const P=this.p.array;let n=0;
    for(const[d,A,B,q]of near){const k=d<350?16:d<800?10:6,W=wires(A[5],B[5],q);if(n+W.length*k>SEG)break;for(const w of W){let x,y,z,first=true;wire(A,B,w,k,(X,Y,Z)=>{if(!first){const o=n++*6;P[o]=x;P[o+1]=y;P[o+2]=z;P[o+3]=X;P[o+4]=Y;P[o+5]=Z}first=false;x=X;y=Y;z=Z})}}
    this.g.setDrawRange(0,n*2);this.line.visible=n>0;this.p.clearUpdateRanges();this.p.addUpdateRange(0,n*6);this.p.needsUpdate=true;this.used=n}
  update(cam){if(this.hidden){for(const o of this.mesh)o.visible=false;this.line.visible=false;this.at=null;return}const c=cam.position;if(this.at&&(c.x-this.at.x)**2+(c.z-this.at.z)**2<STEP*STEP)return;this.at={x:c.x,z:c.z};this.fill(c)}
}
