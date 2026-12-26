// Street lamps along the roads near the track: posts by day, and at night their glow and a pool of light on the road. Places come from tools/bake_lamps.py;
// those in the parking lots (kind 3, two heads) from tools/bake_lot_lamps.py
import * as THREE from 'three';import{MB,canvasTex}from'./util.js';import{U,snowy}from'./materials.js';
const CELL=200,POST=340,POOL=430,GLOW=850,NP=420,NL=520,NG=1700,NT=260;   // metres from the camera, and how many of each
const COL=new THREE.Color(1,.64,.30),TALL=[.76,1,1,1],HEAD=[2.3,9.86],TWIN=[1.75,8.4];   // a side street's lamp is lower. The lit head: metres out along the arm, and up
const post=()=>{const m=new MB(),G=[.34,.35,.36],D=[.2,.21,.22];m.box(0,4.8,0,.17,10.4,.17,G);m.box(0,.3,0,.34,.6,.34,D);m.box(1.2,9.95,0,2.4,.09,.09,G);m.box(2.25,9.93,0,.75,.13,.3,D);return m.geo()};
const twin=()=>{const m=new MB(),G=[.34,.35,.36],D=[.2,.21,.22];m.box(0,.05,0,.56,1.1,.56,[.5,.49,.47]);m.box(0,4.6,0,.18,8.1,.18,G);m.box(0,8.6,0,3,.1,.1,G);for(const s of[-1,1])m.box(s*1.75,8.55,0,.7,.16,.4,D);return m.geo()};
const flat=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,1,1,0,1,1,0,-1,-1,0,-1],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);return g};
const round=(a,b,c=.35)=>canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,`rgba(255,255,255,${a})`);r.addColorStop(c,`rgba(255,255,255,${b})`);r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
/** the flat list as lamps {x,y,z, X,Z: the way the arm points, k: kind, e,n: rise of the ground} */
export function unpack(a){const o=[];let x=0,y=0,z=0;for(let i=0;i<a.length;i+=7){x+=a[i];y+=a[i+1];z+=a[i+2];const t=a[i+3]/256*Math.PI*2;o.push({x:x/10,y:z/10,z:-y/10,X:Math.cos(t),Z:-Math.sin(t),k:a[i+4],e:a[i+5]/100,n:a[i+6]/100})}return o}
export class StreetLamps{
  constructor(root,list){this.grid=new Map();this.hidden=false;this.at=null;this.lit=false;this.add(list);
    const mk=(g,m,n)=>{const o=new THREE.InstancedMesh(g,m,n);o.frustumCulled=false;o.count=0;o.visible=false;root.add(o);return o};
    this.post=mk(post(),snowy(new THREE.MeshLambertMaterial({vertexColors:true}),.6,'lamppost'),NP);this.twin=mk(twin(),this.post.material,NT);
    this.pool=mk(flat(),new THREE.MeshBasicMaterial({map:round(1,.5),color:COL.clone().multiplyScalar(.72),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-30}),NL);this.pool.setColorAt(0,new THREE.Color(1,1,1));this.pool.renderOrder=1;
    const g=new THREE.BufferGeometry();this.p=new THREE.BufferAttribute(new Float32Array(NG*3),3);g.setAttribute('position',this.p);g.setDrawRange(0,0);
    this.glow=new THREE.Points(g,new THREE.PointsMaterial({map:round(1,.3,.16),color:COL.clone().multiplyScalar(3.2),size:4.6,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));this.glow.frustumCulled=false;this.glow.visible=false;root.add(this.glow);this.M=new THREE.Matrix4();this.c=new THREE.Color()}
  /** more lamps, packed the same way */
  add(list){for(const l of unpack(list)){const c=Math.floor(l.x/CELL)+','+Math.floor(l.z/CELL);(this.grid.get(c)??this.grid.set(c,[]).get(c)).push(l)}this.at=null}
  fill(cam){const A=[],R=Math.ceil(GLOW/CELL),ci=Math.floor(cam.x/CELL),cj=Math.floor(cam.z/CELL),{M,c}=this;
    for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)for(const l of this.grid.get((ci+i)+','+(cj+j))??[]){const d=Math.hypot(l.x-cam.x,l.z-cam.z);if(d<GLOW)A.push([d,l])}
    A.sort((a,b)=>a[0]-b[0]);let a=0,b=0,n=0,t=0;
    for(const[d,l]of A){const s=TALL[l.k],{X,Z}=l;
      if(d<POST&&(l.k===3?t<NT:a<NP)){M.set(X*s,0,-Z*s,l.x, 0,s,0,l.y, Z*s,0,X*s,l.z, 0,0,0,1);l.k===3?this.twin.setMatrixAt(t++,M):this.post.setMatrixAt(a++,M)}
      if(!this.lit){if(d>POST)break;continue}
      if(d<POOL&&b<NL){const o=[4,5.4,4.2,0][l.k],w=[5.4,7,4,13][l.k],h=[10.5,14,14,13][l.k],r=(x,z)=>l.e*x-l.n*z;   // across the road, and along it
        M.set(X*w,0,-Z*h,l.x+X*o, r(X,Z)*w,1,r(-Z,X)*h,l.y+r(X,Z)*o+.1, Z*w,0,X*h,l.z+Z*o, 0,0,0,1);this.pool.setMatrixAt(b,M);this.pool.setColorAt(b++,c.setScalar(Math.min(1,(POOL-d)/140)))}
      if(l.k===3){if(n<NG-1)for(const s of[-1,1])this.p.setXYZ(n++,l.x+X*TWIN[0]*s,l.y+TWIN[1],l.z+Z*TWIN[0]*s)}else if(n<NG)this.p.setXYZ(n++,l.x+X*HEAD[0]*s,l.y+HEAD[1]*s-.1,l.z+Z*HEAD[0]*s)}
    this.post.count=a;this.post.visible=a>0;this.twin.count=t;this.twin.visible=t>0;this.twin.instanceMatrix.needsUpdate=true;this.pool.count=b;this.pool.visible=b>0;this.glow.visible=n>0;this.glow.geometry.setDrawRange(0,n);
    this.post.instanceMatrix.needsUpdate=true;if(b){this.pool.instanceMatrix.needsUpdate=true;this.pool.instanceColor.needsUpdate=true}this.p.needsUpdate=true}
  update(cam){if(this.hidden){this.post.visible=this.twin.visible=this.pool.visible=this.glow.visible=false;this.at=null;return}
    const lit=U.night.value>.3,c=cam.position;this.pool.material.opacity=U.night.value;if(this.at&&lit===this.lit&&(c.x-this.at.x)**2+(c.z-this.at.z)**2<900)return;this.lit=lit;this.at={x:c.x,z:c.z};this.fill(c)}
}
