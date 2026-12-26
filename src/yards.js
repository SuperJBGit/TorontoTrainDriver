// Back gardens beside the track: wooden fences and sheds. Places come from tools/bake_yards.py
import * as THREE from 'three';import{MB}from'./util.js';import{snowy}from'./materials.js';
const CELL=100,FAR=270,SHED=360,NF=1700,NS=110;   // metres from the camera, and how many of each
const WOOD=[[.44,.36,.27],[.36,.32,.28],[.50,.38,.25],[.30,.24,.19],[.42,.40,.37]].map(c=>new THREE.Color(...c)),PAINT=[[.42,.35,.27],[.52,.54,.52],[.36,.42,.38],[.60,.56,.47],[.40,.27,.22]].map(c=>new THREE.Color(...c));
/** one panel, 1 long: stretched to its place. Boards of slightly different shades, a rail on top and a post */
const panel=()=>{const m=new MB(),n=6;for(let i=0;i<n;i++){const a=i/n-.5+.004,b=(i+1)/n-.5-.004,s=[1,.86,.95,.8,1.04,.9][i],c=[s,s,s],y=[1.72,1.75,1.7,1.74,1.71,1.75][i];m.quad([a,-.15,.02],[b,-.15,.02],[b,y,.02],[a,y,.02],c);m.quad([b,-.15,-.02],[a,-.15,-.02],[a,y,-.02],[b,y,-.02],c)}
  m.box(0,1.5,0,1,.09,.09,[.82,.82,.82]);m.box(-.5,.85,0,.04,2,.1,[.75,.75,.75]);return m.geo()};
const shed=()=>{const m=new MB(),W=[1,1,1],R=[.2,.19,.19],w=1.2,d=1.4,h=2,t=2.65;m.box(0,h/2-.1,0,2*w,h+.2,2*d,W);for(const s of[1,-1]){const x=s*w;m.quad(...(s>0?[[x,h,d],[x,h,-d],[x,h,-d],[x,t,0]]:[[x,h,-d],[x,h,d],[x,h,d],[x,t,0]]),W);
    const e=s*(d+.14),y=h-.08,X=w+.14,q=[[-X,y,e],[X,y,e],[X,t+.04,0],[-X,t+.04,0]];m.quad(...(s>0?q:[q[1],q[0],q[3],q[2]]),R)}
  m.quad([w+.02,0,.45],[w+.02,0,-.45],[w+.02,1.85,-.45],[w+.02,1.85,.45],[.62,.62,.62]);return m.geo()};
/** every panel of a run: its two feet, and which run and panel it is */
export function panels(r,f){const n=r[4];let z=r[5];for(let k=0;k<n;k++){const w=z+r[6+k];f((r[0]+r[2]*k/n)/10,z/10,-(r[1]+r[3]*k/n)/10,(r[0]+r[2]*(k+1)/n)/10,w/10,-(r[1]+r[3]*(k+1)/n)/10,k);z=w}}
export class Yards{
  constructor(root,{fences,sheds}){this.hidden=false;this.at=null;this.F=new Map();this.S=new Map();const put=(m,x,z,v)=>{const c=Math.floor(x/CELL)+','+Math.floor(z/CELL);(m.get(c)??m.set(c,[]).get(c)).push(v)};
    fences.forEach((r,k)=>put(this.F,(r[0]+r[2]/2)/10,-(r[1]+r[3]/2)/10,[(r[0]+r[2]/2)/10,-(r[1]+r[3]/2)/10,r,k]));sheds.forEach((s,k)=>put(this.S,s[0]/10,-s[1]/10,[s[0]/10,-s[1]/10,s,k]));
    const mk=(g,n,key)=>{const o=new THREE.InstancedMesh(g,snowy(new THREE.MeshLambertMaterial({vertexColors:true}),.8,key),n);o.frustumCulled=false;o.count=0;o.receiveShadow=true;o.setColorAt(0,WOOD[0]);root.add(o);return o};
    this.fence=mk(panel(),NF,'yard');this.shed=mk(shed(),NS,'yard');this.M=new THREE.Matrix4()}
  near(m,c,far){const A=[],R=Math.ceil(far/CELL),i0=Math.floor(c.x/CELL),j0=Math.floor(c.z/CELL);for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)for(const q of m.get((i0+i)+','+(j0+j))??[]){const d=(q[0]-c.x)**2+(q[1]-c.z)**2;if(d<far*far)A.push([d,q])}return A.sort((a,b)=>a[0]-b[0])}
  fill(c){const{M}=this;let n=0;for(const[,[,,r,k]]of this.near(this.F,c,FAR)){if(n+r[4]>NF)break;panels(r,(x,y,z,X,Y,Z)=>{const a=X-x,b=Y-y,e=Z-z,l=Math.hypot(a,e)||1;M.set(a,0,-e/l,(x+X)/2, b,1,0,(y+Y)/2, e,0,a/l,(z+Z)/2, 0,0,0,1);this.fence.setMatrixAt(n,M);this.fence.setColorAt(n++,WOOD[k*7%WOOD.length])})}
    let s=0;for(const[,[x,z,q,k]]of this.near(this.S,c,SHED)){if(s>=NS)break;const t=q[3]/256*Math.PI*2,a=Math.cos(t),e=-Math.sin(t);M.set(a,0,-e,x, 0,1,0,q[2]/10, e,0,a,z, 0,0,0,1);this.shed.setMatrixAt(s,M);this.shed.setColorAt(s++,PAINT[k*3%PAINT.length])}
    this.fence.count=n;this.shed.count=s;for(const o of[this.fence,this.shed]){o.visible=o.count>0;o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}}
  update(cam){if(this.hidden){this.fence.visible=this.shed.visible=false;this.at=null;return}const c=cam.position;if(this.at&&(c.x-this.at.x)**2+(c.z-this.at.z)**2<625)return;this.at={x:c.x,z:c.z};this.fill(c)}
}
